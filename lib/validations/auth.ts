import { z } from "zod"

/** Schéma d'inscription (email + mot de passe + nom optionnel). */
export const registerSchema = z
  .object({
    name: z.string().trim().min(1, "Le nom est requis").max(80),
    email: z.email("Adresse email invalide"),
    password: z
      .string()
      .min(8, "Le mot de passe doit contenir au moins 8 caractères")
      .max(72, "Mot de passe trop long"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Les mots de passe ne correspondent pas",
    path: ["confirmPassword"],
  })

export type RegisterInput = z.infer<typeof registerSchema>

/** Schéma de connexion. */
export const loginSchema = z.object({
  email: z.email("Adresse email invalide"),
  password: z.string().min(1, "Le mot de passe est requis"),
})

export type LoginInput = z.infer<typeof loginSchema>
