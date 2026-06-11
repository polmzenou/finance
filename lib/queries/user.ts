import "server-only"
import { prisma } from "@/lib/prisma"
import { DEFAULT_CURRENCY } from "@/lib/constants"

/** Récupère la devise de l'utilisateur (repli sur EUR). */
export async function getUserCurrency(userId: string): Promise<string> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { currency: true },
  })
  return user?.currency ?? DEFAULT_CURRENCY
}
