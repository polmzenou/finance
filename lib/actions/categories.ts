"use server"

import { revalidatePath } from "next/cache"
import { Prisma } from "@prisma/client"

import { prisma } from "@/lib/prisma"
import { requireUserId } from "@/lib/auth-helpers"
import { categorySchema } from "@/lib/validations/category"
import type { ActionResult } from "@/lib/actions/types"

/** Crée une catégorie pour l'utilisateur connecté. */
export async function createCategory(raw: unknown): Promise<ActionResult> {
  const userId = await requireUserId()
  const parsed = categorySchema.safeParse(raw)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Données invalides" }
  }

  try {
    await prisma.category.create({
      data: { ...parsed.data, budgetLimit: parsed.data.budgetLimit ?? null, userId },
    })
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { error: "Une catégorie porte déjà ce nom" }
    }
    throw e
  }

  revalidatePath("/settings")
  revalidatePath("/transactions")
  return { success: true }
}

/** Met à jour une catégorie possédée par l'utilisateur. */
export async function updateCategory(
  id: string,
  raw: unknown
): Promise<ActionResult> {
  const userId = await requireUserId()
  const parsed = categorySchema.safeParse(raw)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Données invalides" }
  }

  try {
    const result = await prisma.category.updateMany({
      where: { id, userId },
      data: { ...parsed.data, budgetLimit: parsed.data.budgetLimit ?? null },
    })
    if (result.count === 0) return { error: "Catégorie introuvable" }
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { error: "Une catégorie porte déjà ce nom" }
    }
    throw e
  }

  revalidatePath("/settings")
  revalidatePath("/transactions")
  return { success: true }
}

/** Supprime une catégorie possédée par l'utilisateur (transactions conservées). */
export async function deleteCategory(id: string): Promise<ActionResult> {
  const userId = await requireUserId()
  const result = await prisma.category.deleteMany({ where: { id, userId } })
  if (result.count === 0) return { error: "Catégorie introuvable" }

  revalidatePath("/settings")
  revalidatePath("/transactions")
  return { success: true }
}
