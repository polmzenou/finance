"use server"

import { revalidatePath } from "next/cache"

import { prisma } from "@/lib/prisma"
import { requireUserId } from "@/lib/auth-helpers"
import { transactionSchema } from "@/lib/validations/transaction"
import type { ActionResult } from "@/lib/actions/types"

/**
 * Valide une catégorie comme appartenant à l'utilisateur (ou nulle).
 * Évite qu'un utilisateur rattache une transaction à la catégorie d'autrui.
 */
async function assertCategoryOwnership(
  userId: string,
  categoryId: string | null | undefined
): Promise<boolean> {
  if (!categoryId) return true
  const count = await prisma.category.count({ where: { id: categoryId, userId } })
  return count > 0
}

/** Crée une transaction pour l'utilisateur connecté. */
export async function createTransaction(raw: unknown): Promise<ActionResult> {
  const userId = await requireUserId()
  const parsed = transactionSchema.safeParse(raw)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Données invalides" }
  }

  const data = parsed.data
  if (!(await assertCategoryOwnership(userId, data.categoryId))) {
    return { error: "Catégorie invalide" }
  }

  await prisma.transaction.create({
    data: {
      userId,
      amount: data.amount,
      type: data.type,
      categoryId: data.categoryId ?? null,
      date: data.date,
      note: data.note ?? null,
      isRecurring: data.isRecurring,
      recurrenceRule: data.isRecurring ? data.recurrenceRule ?? null : null,
    },
  })

  revalidatePath("/transactions")
  revalidatePath("/")
  return { success: true }
}

/** Met à jour une transaction possédée par l'utilisateur. */
export async function updateTransaction(
  id: string,
  raw: unknown
): Promise<ActionResult> {
  const userId = await requireUserId()
  const parsed = transactionSchema.safeParse(raw)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Données invalides" }
  }

  const data = parsed.data
  if (!(await assertCategoryOwnership(userId, data.categoryId))) {
    return { error: "Catégorie invalide" }
  }

  const result = await prisma.transaction.updateMany({
    where: { id, userId },
    data: {
      amount: data.amount,
      type: data.type,
      categoryId: data.categoryId ?? null,
      date: data.date,
      note: data.note ?? null,
      isRecurring: data.isRecurring,
      recurrenceRule: data.isRecurring ? data.recurrenceRule ?? null : null,
    },
  })
  if (result.count === 0) return { error: "Transaction introuvable" }

  revalidatePath("/transactions")
  revalidatePath(`/transactions/${id}`)
  revalidatePath("/")
  return { success: true }
}

/** Supprime une transaction possédée par l'utilisateur. */
export async function deleteTransaction(id: string): Promise<ActionResult> {
  const userId = await requireUserId()
  const result = await prisma.transaction.deleteMany({ where: { id, userId } })
  if (result.count === 0) return { error: "Transaction introuvable" }

  revalidatePath("/transactions")
  revalidatePath("/")
  return { success: true }
}
