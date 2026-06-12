import { z } from "zod"

/**
 * Enums « applicatifs » (le schéma Prisma stocke des String pour rester
 * compatible SQLite). On valide/centralise ici les valeurs autorisées.
 */

export const bankConnectionStatusSchema = z.enum([
  "PENDING",
  "ACTIVE",
  "EXPIRED",
  "ERROR",
  "REVOKED",
])
export type BankConnectionStatus = z.infer<typeof bankConnectionStatusSchema>

export const transactionSourceSchema = z.enum(["MANUAL", "SYNCED", "IMPORTED"])
export type TransactionSource = z.infer<typeof transactionSourceSchema>
