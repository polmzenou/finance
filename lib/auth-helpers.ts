import { redirect } from "next/navigation"
import { auth } from "@/auth"

/**
 * Récupère l'id de l'utilisateur connecté côté serveur.
 * Redirige vers /login si aucune session active.
 * @returns L'id de l'utilisateur authentifié.
 */
export async function requireUserId(): Promise<string> {
  const session = await auth()
  if (!session?.user?.id) {
    redirect("/login")
  }
  return session.user.id
}

/**
 * Récupère la session courante (ou null) sans redirection.
 */
export async function getSession() {
  return auth()
}
