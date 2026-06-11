import "server-only"
import { prisma } from "@/lib/prisma"

/**
 * Récupère toutes les catégories d'un utilisateur, triées par nom.
 * @param userId - Id de l'utilisateur propriétaire.
 */
export async function getCategories(userId: string) {
  return prisma.category.findMany({
    where: { userId },
    orderBy: { name: "asc" },
  })
}

export type CategoryWithCount = Awaited<
  ReturnType<typeof getCategoriesWithCount>
>[number]

/**
 * Récupère les catégories avec le nombre de transactions associées.
 * @param userId - Id de l'utilisateur propriétaire.
 */
export async function getCategoriesWithCount(userId: string) {
  return prisma.category.findMany({
    where: { userId },
    orderBy: { name: "asc" },
    include: { _count: { select: { transactions: true } } },
  })
}
