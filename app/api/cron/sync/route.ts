import { NextResponse, type NextRequest } from "next/server"

import { prisma } from "@/lib/prisma"
import { syncUser } from "@/lib/banking/sync"

export const dynamic = "force-dynamic"
// Garde-fou : la synchro de plusieurs utilisateurs peut être longue.
export const maxDuration = 300

/**
 * GET /api/cron/sync
 * Synchronise périodiquement tous les utilisateurs ayant au moins une connexion
 * Bridge. Déclenchée par Vercel Cron (voir vercel.json). Protégée par
 * CRON_SECRET : Vercel envoie `Authorization: Bearer <CRON_SECRET>`.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 })
  }

  // Utilisateurs distincts ayant une connexion bancaire (on ignore les EXPIRED :
  // ils nécessitent une reconnexion manuelle de l'utilisateur).
  const rows = await prisma.bankConnection.findMany({
    where: { provider: "bridge", status: { in: ["ACTIVE", "PENDING", "ERROR"] } },
    select: { userId: true },
    distinct: ["userId"],
  })

  const results = await Promise.allSettled(rows.map((r) => syncUser(r.userId)))

  const summary = {
    users: rows.length,
    succeeded: results.filter((r) => r.status === "fulfilled").length,
    failed: results.filter((r) => r.status === "rejected").length,
  }
  for (const r of results) {
    if (r.status === "rejected") console.error("cron sync failure", r.reason)
  }

  return NextResponse.json(summary)
}
