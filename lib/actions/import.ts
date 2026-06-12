"use server"

import { revalidatePath } from "next/cache"

import { prisma } from "@/lib/prisma"
import { requireUserId } from "@/lib/auth-helpers"
import { parseBankFile, ImportError } from "@/lib/banking/import-parsers"
import type { ActionResult } from "@/lib/actions/types"

/** Taille max d'un fichier importé (2 Mo : largement suffisant pour un relevé). */
const MAX_SIZE = 2 * 1024 * 1024

/**
 * Décode le fichier en gérant l'encodage : les relevés bancaires FR sont souvent
 * en Windows-1252 (accents « Débit »/« Crédit »). On tente l'UTF-8 ; si des
 * caractères de remplacement apparaissent (signe d'un mauvais décodage), on
 * retombe sur windows-1252, qui mappe tous les octets sans perte.
 */
function decodeBankFile(buffer: ArrayBuffer): string {
  const utf8 = new TextDecoder("utf-8").decode(buffer)
  if (!utf8.includes("�")) return utf8
  return new TextDecoder("windows-1252").decode(buffer)
}

export type ImportResult = ActionResult & {
  imported?: number
  skipped?: number
}

/**
 * Importe un relevé bancaire (CSV ou OFX) et crée les transactions manquantes.
 * Le dédoublonnage repose sur `externalId` (unique par utilisateur) : ré-importer
 * le même fichier n'ajoute rien.
 */
export async function importBankFile(formData: FormData): Promise<ImportResult> {
  const userId = await requireUserId()

  const file = formData.get("file")
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Aucun fichier fourni" }
  }
  if (file.size > MAX_SIZE) {
    return { error: "Fichier trop volumineux (max 2 Mo)" }
  }

  let parsed
  try {
    const content = decodeBankFile(await file.arrayBuffer())
    parsed = parseBankFile(file.name, content)
  } catch (error) {
    if (error instanceof ImportError) return { error: error.message }
    console.error("import parse error", error)
    return { error: "Impossible de lire ce fichier" }
  }

  if (parsed.length === 0) {
    return { error: "Aucune transaction trouvée dans le fichier" }
  }

  // On écarte les transactions déjà présentes (même externalId pour cet utilisateur).
  const ids = parsed.map((t) => t.externalId)
  const existing = await prisma.transaction.findMany({
    where: { userId, externalId: { in: ids } },
    select: { externalId: true },
  })
  const known = new Set(existing.map((e) => e.externalId))

  // Dédoublonnage aussi au sein du fichier (deux lignes -> même hash).
  const seen = new Set<string>()
  const toCreate = parsed.filter((t) => {
    if (known.has(t.externalId) || seen.has(t.externalId)) return false
    seen.add(t.externalId)
    return true
  })

  if (toCreate.length > 0) {
    await prisma.transaction.createMany({
      data: toCreate.map((t) => ({
        userId,
        source: "IMPORTED",
        amount: Math.abs(t.amount),
        type: t.amount >= 0 ? "INCOME" : "EXPENSE",
        date: t.date,
        note: t.description.slice(0, 280),
        externalId: t.externalId,
      })),
    })
  }

  revalidatePath("/transactions")
  revalidatePath("/")
  return {
    success: true,
    imported: toCreate.length,
    skipped: parsed.length - toCreate.length,
  }
}
