import { z } from "zod"

/** Validation d'une catégorie (création / édition). */
export const categorySchema = z.object({
  name: z.string().trim().min(1, "Le nom est requis").max(50),
  icon: z.string().trim().min(1, "Une icône est requise").max(50),
  color: z
    .string()
    .regex(/^#([0-9a-fA-F]{6})$/, "Couleur hexadécimale invalide (ex: #22c55e)"),
  budgetLimit: z
    .number()
    .positive("Le budget doit être positif")
    .nullable()
    .optional(),
})

export type CategoryInput = z.infer<typeof categorySchema>
