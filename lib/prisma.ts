import { PrismaClient } from "@prisma/client"

/**
 * Singleton PrismaClient.
 *
 * En développement, Next.js recharge les modules à chaque modification (HMR),
 * ce qui créerait de multiples instances de PrismaClient et épuiserait le pool
 * de connexions. On mémorise donc l'instance sur l'objet global.
 */
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  })

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma
}
