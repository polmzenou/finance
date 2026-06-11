import NextAuth from "next-auth"
import { authConfig } from "@/auth.config"

const { auth } = NextAuth(authConfig)

/**
 * Proxy (ex-middleware) : protège le groupe (dashboard). Redirige vers /login
 * si non authentifié, et renvoie un utilisateur déjà connecté hors des pages d'auth.
 */
export default auth((req) => {
  const { nextUrl } = req
  const isLoggedIn = !!req.auth

  const isAuthPage =
    nextUrl.pathname.startsWith("/login") ||
    nextUrl.pathname.startsWith("/register")

  // Routes publiques : pages d'auth + endpoints NextAuth.
  if (isAuthPage) {
    if (isLoggedIn) {
      return Response.redirect(new URL("/", nextUrl))
    }
    return
  }

  if (!isLoggedIn) {
    const loginUrl = new URL("/login", nextUrl)
    loginUrl.searchParams.set("callbackUrl", nextUrl.pathname)
    return Response.redirect(loginUrl)
  }
})

export const config = {
  // Exclut les assets statiques, l'API NextAuth et les fichiers internes.
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\.).*)"],
}
