import { TrendingUp, TrendingDown, Scale } from "lucide-react"

import { formatCurrency } from "@/lib/utils/format"
import { cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"

/**
 * Récapitulatif des transactions actuellement affichées (filtres appliqués).
 * Permet par ex. de connaître le total des dépenses d'un tag/catégorie donné.
 */
export function TransactionSummary({
  income,
  expense,
  currency,
}: {
  income: number
  expense: number
  currency: string
}) {
  const net = income - expense

  const items = [
    {
      label: "Total revenus",
      value: formatCurrency(income, currency),
      icon: TrendingUp,
      color: "#22c55e",
    },
    {
      label: "Total dépenses",
      value: formatCurrency(expense, currency),
      icon: TrendingDown,
      color: "#ef4444",
    },
    {
      label: "Solde net",
      value: formatCurrency(net, currency),
      icon: Scale,
      color: net >= 0 ? "#22c55e" : "#ef4444",
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {items.map((item) => {
        const Icon = item.icon
        return (
          <Card key={item.label}>
            <CardContent className="flex items-center justify-between p-4">
              <div>
                <p className="text-xs text-muted-foreground">{item.label}</p>
                <p
                  className={cn("mt-0.5 text-xl font-bold tabular-nums")}
                  style={{ color: item.color }}
                >
                  {item.value}
                </p>
              </div>
              <span
                className="flex size-9 items-center justify-center rounded-lg"
                style={{ backgroundColor: `${item.color}1a`, color: item.color }}
              >
                <Icon className="size-4" />
              </span>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
