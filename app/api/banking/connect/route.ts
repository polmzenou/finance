import { NextResponse } from "next/server"

import { prisma } from "@/lib/prisma"
import { requireUserId } from "@/lib/auth-helpers"
import {
  ensureUser,
  getUserToken,
  createConnectSession,
  BridgeError,
} from "@/lib/banking/bridge"

// Toujours exécutée à la requête (auth + appels réseau).
export const dynamic = "force-dynamic"

/**
 * POST /api/banking/connect
 * Initie une connexion bancaire : garantit l'existence du user Bridge, crée une
 * session Connect et renvoie l'URL de la webview PSD2 (le front fait
 * `window.location = link`). C'est dans cette webview que l'utilisateur choisit
 * sa banque ; l'item/les comptes sont créés à ce moment-là, puis importés au
 * retour (callback).
 */
export async function POST() {
  const userId = await requireUserId()

  const appUrl = process.env.NEXT_PUBLIC_APP_URL
  if (!appUrl) {
    return NextResponse.json({ error: "NEXT_PUBLIC_APP_URL manquante" }, { status: 500 })
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true },
  })
  if (!user) {
    return NextResponse.json({ error: "Utilisateur introuvable" }, { status: 404 })
  }

  try {
    await ensureUser(userId)
    const token = await getUserToken(userId)
    const session = await createConnectSession({
      token,
      userEmail: user.email,
      callbackUrl: `${appUrl}/api/banking/callback`,
    })
    return NextResponse.json({ link: session.url })
  } catch (error) {
    if (error instanceof BridgeError) {
      console.error("Bridge connect error", { status: error.status, body: error.body })
      return NextResponse.json(
        { error: "Le fournisseur bancaire a refusé la demande" },
        { status: 502 }
      )
    }
    console.error("connect route error", error)
    return NextResponse.json({ error: "Erreur interne" }, { status: 500 })
  }
}
