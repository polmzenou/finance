import {
  TrendingUp,
  TrendingDown,
  PiggyBank,
  Percent,
  type LucideIcon,
} from "lucide-react"

import { formatCurrency, formatPercent } from "@/lib/utils/format"
import { cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"

/** Cartes d'indicateurs clés du mois en cours. */
export function KpiCards({
  monthIncome,
  monthExpense,
  netSavings,
  savingsRate,
  currency,
}: {
  monthIncome: number
  monthExpense: number
  netSavings: number
  savingsRate: number
  currency: string
}) {
  const items: {
    label: string
    value: string
    icon: LucideIcon
    color: string
  }[] = [
    {
      label: "Revenus du mois",
      value: formatCurrency(monthIncome, currency),
      icon: TrendingUp,
      color: "#22c55e",
    },
    {
      label: "Dépenses du mois",
      value: formatCurrency(monthExpense, currency),
      icon: TrendingDown,
      color: "#ef4444",
    },
    {
      label: "Épargne nette",
      value: formatCurrency(netSavings, currency),
      icon: PiggyBank,
      color: netSavings >= 0 ? "#22c55e" : "#ef4444",
    },
    {
      label: "Taux d'épargne",
      value: formatPercent(savingsRate),
      icon: Percent,
      color: "#3b82f6",
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon
        return (
          <Card key={item.label}>
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-sm text-muted-foreground">{item.label}</p>
                <p
                  className={cn("mt-1 text-2xl font-bold tabular-nums")}
                  style={{ color: item.color }}
                >
                  {item.value}
                </p>
              </div>
              <span
                className="flex size-10 items-center justify-center rounded-lg"
                style={{ backgroundColor: `${item.color}1a`, color: item.color }}
              >
                <Icon className="size-5" />
              </span>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
