import { prisma } from "@/lib/prisma"
import {
  getUserToken,
  listAccounts,
  listItems,
  listTransactions,
  mapItemStatus,
  BridgeError,
  CONSENT_VALID_DAYS,
  type BridgeTransaction,
} from "@/lib/banking/bridge"

/**
 * Synchronisation des données bancaires d'UN utilisateur (modèle Bridge :
 * un token utilisateur donne accès à tous ses items/comptes/transactions).
 *
 * Dédoublonnage : `upsert` sur la contrainte unique (bankAccountId, externalId).
 * - Une tx déjà importée est mise à jour (montant/date/pending peuvent bouger).
 * - Les tx manuelles (externalId = NULL) ne sont jamais touchées.
 * - Une tx marquée `deleted` par Bridge est retirée de notre base.
 */

const dayMs = 86_400_000

/** Convertit une transaction Bridge vers notre modèle. */
function mapTransaction(remote: BridgeTransaction) {
  const type = remote.amount >= 0 ? "INCOME" : "EXPENSE"
  const note = remote.clean_description ?? remote.provider_description ?? null
  return {
    externalId: String(remote.id),
    amount: Math.abs(remote.amount),
    type,
    date: new Date(remote.date),
    note,
    rawData: JSON.stringify(remote),
  }
}

export interface SyncResult {
  connectionsSynced: number
  accountsSynced: number
  transactionsUpserted: number
}

export async function syncUser(userId: string): Promise<SyncResult> {
  const token = await getUserToken(userId)

  // 1) Items -> connexions. Map item Bridge -> notre BankConnection.
  const items = await listItems(token)
  const connectionByItem = new Map<number, string>()

  for (const item of items) {
    const status = mapItemStatus(item.status)
    const connection = await prisma.bankConnection.upsert({
      where: { provider_externalId: { provider: "bridge", externalId: String(item.id) } },
      create: {
        userId,
        provider: "bridge",
        externalId: String(item.id),
        status,
        consentExpiresAt: new Date(Date.now() + CONSENT_VALID_DAYS * dayMs),
        errorMessage: item.status_code_info ?? null,
      },
      update: {
        status,
        errorMessage: status === "ACTIVE" ? null : item.status_code_info ?? null,
        lastSyncedAt: new Date(),
      },
    })
    connectionByItem.set(item.id, connection.id)
  }

  // 2) Comptes -> BankAccount. Map compte Bridge -> notre BankAccount.
  const accounts = await listAccounts(token)
  const bankAccountByRemote = new Map<number, string>()
  let accountsSynced = 0

  for (const acc of accounts) {
    const connectionId = connectionByItem.get(acc.item_id)
    if (!connectionId) continue // item non listé (statut transitoire) -> on saute

    const saved = await prisma.bankAccount.upsert({
      where: {
        connectionId_externalId: { connectionId, externalId: String(acc.id) },
      },
      create: {
        connectionId,
        userId,
        externalId: String(acc.id),
        name: acc.name ?? null,
        iban: acc.iban ?? null,
        type: acc.type ?? null,
        currency: acc.currency_code ?? "EUR",
        balance: acc.balance ?? null,
        balanceUpdatedAt: acc.balance != null ? new Date() : null,
        lastSyncedAt: new Date(),
      },
      update: {
        name: acc.name ?? undefined,
        iban: acc.iban ?? undefined,
        balance: acc.balance ?? undefined,
        balanceUpdatedAt: acc.balance != null ? new Date() : undefined,
        lastSyncedAt: new Date(),
      },
    })
    bankAccountByRemote.set(acc.id, saved.id)
    accountsSynced++
  }

  // 3) Transactions (incrémental via `since` = dernière synchro connue).
  const lastSync = await prisma.bankConnection.aggregate({
    where: { userId, provider: "bridge", lastSyncedAt: { not: null } },
    _max: { lastSyncedAt: true },
  })
  const since = lastSync._max.lastSyncedAt?.toISOString()

  const remoteTx = await listTransactions(token, since)
  let transactionsUpserted = 0

  for (const remote of remoteTx) {
    const bankAccountId = bankAccountByRemote.get(remote.account_id)
    if (!bankAccountId) continue // tx d'un compte qu'on ne suit pas

    // Tx supprimée côté banque -> on retire la nôtre (si elle existe, et seulement
    // si elle est synchronisée : externalId non nul).
    if (remote.deleted) {
      await prisma.transaction.deleteMany({
        where: { userId, externalId: String(remote.id) },
      })
      continue
    }

    const item = mapTransaction(remote)
    await prisma.transaction.upsert({
      where: {
        userId_externalId: { userId, externalId: item.externalId },
      },
      create: {
        userId,
        bankAccountId,
        source: "SYNCED",
        amount: item.amount,
        type: item.type,
        date: item.date,
        note: item.note,
        externalId: item.externalId,
        rawData: item.rawData,
      },
      update: {
        amount: item.amount,
        type: item.type,
        date: item.date,
        note: item.note,
        rawData: item.rawData,
      },
    })
    transactionsUpserted++
  }

  // 4) Marque les connexions comme synchronisées (statut déjà posé en étape 1).
  await prisma.bankConnection.updateMany({
    where: { userId, provider: "bridge", status: "ACTIVE" },
    data: { lastSyncedAt: new Date() },
  })

  return { connectionsSynced: items.length, accountsSynced, transactionsUpserted }
}

export { BridgeError }
