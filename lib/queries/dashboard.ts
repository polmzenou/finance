import "server-only"
import { prisma } from "@/lib/prisma"
import {
  computeBalanceTimeline,
  groupByCategory,
  groupByMonth,
  computeSavingsRate,
  sumByType,
  type FinanceTransaction,
} from "@/lib/utils/finance"
import { formatMonthLabel } from "@/lib/utils/format"
import type { TransactionWithCategory } from "@/lib/queries/transactions"

const MONTHS_WINDOW = 12

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>

/**
 * Agrège toutes les données nécessaires au tableau de bord en une requête,
 * puis dérive les indicateurs via les helpers purs de `lib/utils/finance`.
 */
export async function getDashboardData(userId: string) {
  const transactions = await prisma.transaction.findMany({
    where: { userId },
    include: { category: true },
    orderBy: { date: "desc" },
  })

  const finance: FinanceTransaction[] = transactions.map((t) => ({
    amount: t.amount,
    type: t.type as FinanceTransaction["type"],
    date: t.date,
    categoryId: t.categoryId,
  }))

  const now = new Date()

  // --- KPIs du mois en cours ---
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const currentMonth = finance.filter((t) => new Date(t.date) >= monthStart)
  const monthIncome = sumByType(currentMonth, "INCOME")
  const monthExpense = sumByType(currentMonth, "EXPENSE")
  const netSavings = monthIncome - monthExpense
  const savingsRate = computeSavingsRate(monthIncome, monthExpense)

  // --- Série 12 mois revenus vs dépenses ---
  const monthly = groupByMonth(finance, MONTHS_WINDOW, now)
  const monthlySeries = monthly.map((m) => ({
    month: formatMonthLabel(m.month),
    income: m.income,
    expense: m.expense,
  }))

  // --- Solde de départ (avant la fenêtre de 12 mois) pour la timeline ---
  const windowStart = new Date(now.getFullYear(), now.getMonth() - (MONTHS_WINDOW - 1), 1)
  const beforeWindow = finance.filter((t) => new Date(t.date) < windowStart)
  const startingBalance =
    sumByType(beforeWindow, "INCOME") - sumByType(beforeWindow, "EXPENSE")
  const balanceSeries = computeBalanceTimeline(monthly, startingBalance).map(
    (p) => ({ month: formatMonthLabel(p.month), balance: p.balance })
  )

  // Solde courant = solde cumulé jusqu'au dernier mois.
  const currentBalance =
    balanceSeries.at(-1)?.balance ??
    sumByType(finance, "INCOME") - sumByType(finance, "EXPENSE")

  // --- Répartition des dépenses par catégorie (fenêtre 12 mois) ---
  const inWindow = finance.filter((t) => new Date(t.date) >= windowStart)
  const categoryMap = new Map(
    transactions
      .filter((t) => t.category)
      .map((t) => [t.categoryId, t.category!])
  )
  const categoryBreakdown = groupByCategory(inWindow, "EXPENSE").map((c) => {
    const cat = c.categoryId ? categoryMap.get(c.categoryId) : null
    return {
      name: cat?.name ?? "Sans catégorie",
      color: cat?.color ?? "#64748b",
      total: c.total,
    }
  })

  // --- 5 dernières transactions ---
  const recent: TransactionWithCategory[] = transactions.slice(0, 5)

  return {
    currentBalance,
    monthIncome,
    monthExpense,
    netSavings,
    savingsRate,
    monthlySeries,
    balanceSeries,
    categoryBreakdown,
    recent,
    hasData: transactions.length > 0,
  }
}
