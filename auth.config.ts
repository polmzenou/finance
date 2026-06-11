import type { NextAuthConfig } from "next-auth"

/**
 * Configuration NextAuth « edge-safe » : ne contient AUCUN accès à Prisma ni
 * à bcrypt, afin de pouvoir être importée par le middleware (runtime edge).
 * Les providers lourds (Credentials avec accès DB) sont ajoutés dans `auth.ts`.
 */
export const authConfig = {
  pages: {
    signIn: "/login",
  },
  session: { strategy: "jwt" },
  providers: [], // complétés dans auth.ts
  callbacks: {
    /** Propage l'id utilisateur dans le token JWT. */
    jwt({ token, user }) {
      if (user) token.id = user.id
      return token
    },
    /** Expose l'id utilisateur dans la session côté client/serveur. */
    session({ session, token }) {
      if (token.id && session.user) {
        session.user.id = token.id as string
      }
      return session
    },
  },
} satisfies NextAuthConfig
