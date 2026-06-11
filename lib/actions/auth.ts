"use server"

import bcrypt from "bcryptjs"
import { AuthError } from "next-auth"

import { signIn, signOut } from "@/auth"
import { prisma } from "@/lib/prisma"
import { registerSchema, loginSchema } from "@/lib/validations/auth"
import { DEFAULT_CATEGORIES } from "@/lib/default-categories"

export type ActionResult = { error?: string }

/**
 * Inscrit un nouvel utilisateur : valide l'entrée, hashe le mot de passe,
 * crée l'utilisateur avec ses catégories par défaut, puis ouvre la session.
 */
export async function registerUser(raw: unknown): Promise<ActionResult> {
  const parsed = registerSchema.safeParse(raw)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Données invalides" }
  }

  const { name, email, password } = parsed.data

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    return { error: "Un compte existe déjà avec cet email" }
  }

  const passwordHash = await bcrypt.hash(password, 10)

  await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      categories: {
        create: DEFAULT_CATEGORIES.map((c) => ({
          name: c.name,
          icon: c.icon,
          color: c.color,
        })),
      },
    },
  })

  // Connexion immédiate après inscription (redirige via le client).
  await signIn("credentials", { email, password, redirect: false })
  return {}
}

/**
 * Authentifie un utilisateur existant (email + mot de passe).
 */
export async function loginUser(raw: unknown): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(raw)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Données invalides" }
  }

  try {
    await signIn("credentials", { ...parsed.data, redirect: false })
    return {}
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Email ou mot de passe incorrect" }
    }
    throw error
  }
}

/** Déconnecte l'utilisateur et redirige vers la page de connexion. */
export async function logout(): Promise<void> {
  await signOut({ redirectTo: "/login" })
}
