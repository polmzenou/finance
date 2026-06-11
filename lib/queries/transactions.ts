import "server-only"
import type { Prisma } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import type { TransactionFilters } from "@/lib/validations/transaction"

/** Transaction enrichie de sa catégorie (pour l'affichage en liste). */
export type TransactionWithCategory = Prisma.TransactionGetPayload<{
  include: { category: true }
}>

/**
 * Construit la clause `where` Prisma à partir des filtres utilisateur.
 */
function buildWhere(
  userId: string,
  filters: TransactionFilters
): Prisma.TransactionWhereInput {
  const where: Prisma.TransactionWhereInput = { userId }

  if (filters.type) where.type = filters.type
  if (filters.categoryId) where.categoryId = filters.categoryId

  if (filters.from || filters.to) {
    where.date = {}
    if (filters.from) where.date.gte = filters.from
    if (filters.to) where.date.lte = filters.to
  }

  if (filters.minAmount !== undefined || filters.maxAmount !== undefined) {
    where.amount = {}
    if (filters.minAmount !== undefined) where.amount.gte = filters.minAmount
    if (filters.maxAmount !== undefined) where.amount.lte = filters.maxAmount
  }

  if (filters.search) {
    where.note = { contains: filters.search }
  }

  return where
}

/**
 * Récupère les transactions d'un utilisateur selon des filtres optionnels,
 * triées par date décroissante, catégorie incluse.
 */
export async function getTransactions(
  userId: string,
  filters: TransactionFilters = {}
): Promise<TransactionWithCategory[]> {
  return prisma.transaction.findMany({
    where: buildWhere(userId, filters),
    include: { category: true },
    orderBy: { date: "desc" },
  })
}

/**
 * Récupère une transaction par id en vérifiant la propriété (ownership).
 * @returns La transaction (catégorie incluse) ou null si absente / non possédée.
 */
export async function getTransactionById(
  userId: string,
  id: string
): Promise<TransactionWithCategory | null> {
  return prisma.transaction.findFirst({
    where: { id, userId },
    include: { category: true },
  })
}

/**
 * Récupère les N transactions les plus récentes (pour le dashboard).
 */
export async function getRecentTransactions(userId: string, take = 5) {
  return prisma.transaction.findMany({
    where: { userId },
    include: { category: true },
    orderBy: { date: "desc" },
    take,
  })
}
