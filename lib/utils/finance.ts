import type { TransactionType } from "@/lib/constants"

/**
 * Forme minimale d'une transaction pour les calculs financiers.
 * Découplée de Prisma pour garder les fonctions pures et testables.
 */
export interface FinanceTransaction {
  amount: number
  type: TransactionType
  date: Date | string
  categoryId?: string | null
}

/** Point d'une série mensuelle revenus/dépenses. */
export interface MonthlyPoint {
  /** Mois au format "yyyy-MM". */
  month: string
  income: number
  expense: number
}

/** Total agrégé par catégorie. */
export interface CategoryTotal {
  categoryId: string | null
  total: number
}

/**
 * Somme des montants des transactions d'un type donné.
 * @param transactions - Liste de transactions.
 * @param type - Type à sommer ("INCOME" ou "EXPENSE").
 * @returns Somme des montants (0 si aucune).
 */
export function sumByType(
  transactions: FinanceTransaction[],
  type: TransactionType
): number {
  return transactions
    .filter((t) => t.type === type)
    .reduce((acc, t) => acc + t.amount, 0)
}

/**
 * Calcule le solde net = somme(revenus) - somme(dépenses).
 * @param transactions - Liste de transactions.
 * @returns Solde net (peut être négatif).
 */
export function computeBalance(transactions: FinanceTransaction[]): number {
  return sumByType(transactions, "INCOME") - sumByType(transactions, "EXPENSE")
}

/**
 * Calcule le taux d'épargne en pourcentage : (revenus - dépenses) / revenus * 100.
 * @param income - Total des revenus.
 * @param expense - Total des dépenses.
 * @returns Taux d'épargne en %. Retourne 0 si les revenus sont nuls (évite la division par zéro).
 */
export function computeSavingsRate(income: number, expense: number): number {
  if (income <= 0) return 0
  return ((income - expense) / income) * 100
}

/**
 * Convertit une date en clé mensuelle "yyyy-MM".
 * @param date - Date ou chaîne ISO.
 * @returns Clé mensuelle, ex: "2026-06".
 */
function monthKey(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, "0")
  return `${year}-${month}`
}

/**
 * Agrège les revenus et dépenses par mois sur les `months` derniers mois,
 * y compris le mois courant. Les mois sans transaction sont renvoyés à zéro.
 * @param transactions - Liste de transactions.
 * @param months - Nombre de mois à couvrir (défaut: 12).
 * @param now - Date de référence (défaut: maintenant) — utile pour les tests.
 * @returns Série chronologique ascendante de points mensuels.
 */
export function groupByMonth(
  transactions: FinanceTransaction[],
  months = 12,
  now: Date = new Date()
): MonthlyPoint[] {
  // Initialise les buckets pour chaque mois de la fenêtre.
  const buckets = new Map<string, MonthlyPoint>()
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = monthKey(d)
    buckets.set(key, { month: key, income: 0, expense: 0 })
  }

  for (const t of transactions) {
    const key = monthKey(t.date)
    const bucket = buckets.get(key)
    if (!bucket) continue // hors de la fenêtre
    if (t.type === "INCOME") bucket.income += t.amount
    else bucket.expense += t.amount
  }

  return Array.from(buckets.values())
}

/**
 * Agrège les montants par catégorie pour un type donné, trié décroissant.
 * @param transactions - Liste de transactions.
 * @param type - Type à agréger (défaut: "EXPENSE").
 * @returns Totaux par catégorie, du plus grand au plus petit.
 */
export function groupByCategory(
  transactions: FinanceTransaction[],
  type: TransactionType = "EXPENSE"
): CategoryTotal[] {
  const totals = new Map<string | null, number>()
  for (const t of transactions) {
    if (t.type !== type) continue
    const key = t.categoryId ?? null
    totals.set(key, (totals.get(key) ?? 0) + t.amount)
  }
  return Array.from(totals.entries())
    .map(([categoryId, total]) => ({ categoryId, total }))
    .sort((a, b) => b.total - a.total)
}

/**
 * Calcule l'évolution cumulée du solde dans le temps à partir d'une série mensuelle.
 * @param monthly - Série mensuelle (ascendante) de revenus/dépenses.
 * @param startingBalance - Solde de départ avant le premier mois (défaut: 0).
 * @returns Série de points { month, balance } avec solde cumulé.
 */
export function computeBalanceTimeline(
  monthly: MonthlyPoint[],
  startingBalance = 0
): { month: string; balance: number }[] {
  let running = startingBalance
  return monthly.map((point) => {
    running += point.income - point.expense
    return { month: point.month, balance: running }
  })
}
