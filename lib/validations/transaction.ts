import { z } from "zod"
import { RECURRENCE_RULES, TRANSACTION_TYPES } from "@/lib/constants"

/** Validation d'une transaction (création / édition). */
export const transactionSchema = z
  .object({
    amount: z
      .number({ error: "Montant invalide" })
      .positive("Le montant doit être positif"),
    type: z.enum(TRANSACTION_TYPES),
    categoryId: z.string().min(1).nullable().optional(),
    date: z.date({ error: "Date invalide" }),
    note: z.string().trim().max(280).nullable().optional(),
    isRecurring: z.boolean(),
    recurrenceRule: z.enum(RECURRENCE_RULES).nullable().optional(),
  })
  .refine((d) => !d.isRecurring || !!d.recurrenceRule, {
    message: "Une règle de récurrence est requise pour une transaction récurrente",
    path: ["recurrenceRule"],
  })

export type TransactionInput = z.infer<typeof transactionSchema>

/** Filtres de la liste des transactions (tous optionnels). */
export const transactionFiltersSchema = z.object({
  type: z.enum(TRANSACTION_TYPES).optional(),
  categoryId: z.string().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  minAmount: z.coerce.number().nonnegative().optional(),
  maxAmount: z.coerce.number().nonnegative().optional(),
  search: z.string().trim().optional(),
})

export type TransactionFilters = z.infer<typeof transactionFiltersSchema>
