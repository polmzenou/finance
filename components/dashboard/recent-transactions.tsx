import Link from "next/link"
import { ArrowRight } from "lucide-react"

import type { TransactionWithCategory } from "@/lib/queries/transactions"
import { formatCurrency, formatDate } from "@/lib/utils/format"
import { cn } from "@/lib/utils"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { CategoryBadge } from "@/components/transactions/category-badge"

/** Liste des 5 dernières transactions avec lien vers la liste complète. */
export function RecentTransactions({
  transactions,
  currency,
}: {
  transactions: TransactionWithCategory[]
  currency: string
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Dernières transactions</CardTitle>
        <Button variant="ghost" size="sm" render={<Link href="/transactions" />}>
          Voir tout <ArrowRight className="size-4" />
        </Button>
      </CardHeader>
      <CardContent>
        {transactions.length === 0 ? (
          <p className="py-8 text-center text-muted-foreground">
            Aucune transaction pour le moment.
          </p>
        ) : (
          <ul className="divide-y">
            {transactions.map((t) => {
              const isIncome = t.type === "INCOME"
              return (
                <li key={t.id}>
                  <Link
                    href={`/transactions/${t.id}`}
                    className="flex items-center justify-between py-3 hover:opacity-80"
                  >
                    <div className="flex flex-col gap-1">
                      <CategoryBadge category={t.category} />
                      <span className="text-xs text-muted-foreground">
                        {formatDate(t.date, {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                        {t.note ? ` · ${t.note}` : ""}
                      </span>
                    </div>
                    <span
                      className={cn(
                        "font-medium tabular-nums",
                        isIncome ? "text-[#22c55e]" : "text-[#ef4444]"
                      )}
                    >
                      {isIncome ? "+" : "-"}
                      {formatCurrency(t.amount, currency)}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
