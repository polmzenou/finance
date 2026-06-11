import { Wallet } from "lucide-react"

import { requireUserId } from "@/lib/auth-helpers"
import { getDashboardData } from "@/lib/queries/dashboard"
import { getUserCurrency } from "@/lib/queries/user"
import { formatCurrency } from "@/lib/utils/format"
import { cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"
import { KpiCards } from "@/components/dashboard/kpi-cards"
import { RecentTransactions } from "@/components/dashboard/recent-transactions"
import { IncomeExpenseBarChart } from "@/components/charts/income-expense-bar-chart"
import { CategoryDonutChart } from "@/components/charts/category-donut-chart"
import { BalanceLineChart } from "@/components/charts/balance-line-chart"

export default async function DashboardPage() {
  const userId = await requireUserId()
  const [data, currency] = await Promise.all([
    getDashboardData(userId),
    getUserCurrency(userId),
  ])

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Tableau de bord</h1>
          <p className="text-muted-foreground">Vue d&apos;ensemble de vos finances.</p>
        </div>
        <Card className="sm:w-64">
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-sm text-muted-foreground">Solde actuel</p>
              <p
                className={cn(
                  "text-2xl font-bold tabular-nums",
                  data.currentBalance >= 0 ? "text-foreground" : "text-[#ef4444]"
                )}
              >
                {formatCurrency(data.currentBalance, currency)}
              </p>
            </div>
            <Wallet className="size-7 text-primary" />
          </CardContent>
        </Card>
      </div>

      <KpiCards
        monthIncome={data.monthIncome}
        monthExpense={data.monthExpense}
        netSavings={data.netSavings}
        savingsRate={data.savingsRate}
        currency={currency}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <IncomeExpenseBarChart data={data.monthlySeries} currency={currency} />
        <CategoryDonutChart data={data.categoryBreakdown} currency={currency} />
      </div>

      <BalanceLineChart data={data.balanceSeries} currency={currency} />

      <RecentTransactions transactions={data.recent} currency={currency} />
    </div>
  )
}
