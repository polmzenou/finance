import { NextResponse, type NextRequest } from "next/server"

import { getSession } from "@/lib/auth-helpers"
import { syncUser } from "@/lib/banking/sync"

export const dynamic = "force-dynamic"

/**
 * GET /api/banking/callback
 * Retour de la webview Bridge Connect. Bridge ne nous renvoie pas l'item dans
 * l'URL : on (re)synchronise simplement l'utilisateur, ce qui découvre les
 * nouveaux items/comptes et importe les transactions.
 */
export async function GET(request: NextRequest) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? ""
  const settingsUrl = (status: string) => `${appUrl}/settings?bank=${status}`

  // L'utilisateur doit être connecté.
  const session = await getSession()
  if (!session?.user?.id) {
    return NextResponse.redirect(`${appUrl}/login`)
  }

  // Bridge peut signaler une erreur de parcours via la query (ex: ?step=...).
  if (request.nextUrl.searchParams.get("error")) {
    return NextResponse.redirect(settingsUrl("error"))
  }

  try {
    await syncUser(session.user.id)
    return NextResponse.redirect(settingsUrl("connected"))
  } catch (error) {
    console.error("callback sync error", error)
    // La connexion existe peut-être déjà ; le cron retentera. On informe sans bloquer.
    return NextResponse.redirect(settingsUrl("sync_error"))
  }
}
