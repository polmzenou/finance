import { Plus } from "lucide-react"

import { requireUserId } from "@/lib/auth-helpers"
import { getTransactions } from "@/lib/queries/transactions"
import { getCategories } from "@/lib/queries/categories"
import { getUserCurrency } from "@/lib/queries/user"
import { transactionFiltersSchema } from "@/lib/validations/transaction"
import { sumByType, type FinanceTransaction } from "@/lib/utils/finance"
import { Button } from "@/components/ui/button"
import { TransactionTable } from "@/components/transactions/transaction-table"
import { TransactionFilters } from "@/components/transactions/transaction-filters"
import { TransactionSummary } from "@/components/transactions/transaction-summary"
import { TransactionDialog } from "@/components/transactions/transaction-dialog"

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const userId = await requireUserId()
  const raw = await searchParams

  // Valide / nettoie les filtres issus de l'URL (les invalides sont ignorés).
  const filters = transactionFiltersSchema.safeParse(raw)
  const [transactions, categories, currency] = await Promise.all([
    getTransactions(userId, filters.success ? filters.data : {}),
    getCategories(userId),
    getUserCurrency(userId),
  ])

  const categoryOptions = categories.map((c) => ({ id: c.id, name: c.name }))

  // Totaux des transactions filtrées (récap par tag/catégorie, période, etc.).
  const finance: FinanceTransaction[] = transactions.map((t) => ({
    amount: t.amount,
    type: t.type as FinanceTransaction["type"],
    date: t.date,
    categoryId: t.categoryId,
  }))
  const totalIncome = sumByType(finance, "INCOME")
  const totalExpense = sumByType(finance, "EXPENSE")

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Transactions</h1>
          <p className="text-muted-foreground">
            {transactions.length} opération{transactions.length > 1 ? "s" : ""}
          </p>
        </div>
        <TransactionDialog categories={categoryOptions}>
          <Button>
            <Plus className="size-4" /> Ajouter
          </Button>
        </TransactionDialog>
      </div>

      <TransactionFilters categories={categoryOptions} />

      <TransactionSummary
        income={totalIncome}
        expense={totalExpense}
        currency={currency}
      />

      <TransactionTable
        transactions={transactions}
        categories={categoryOptions}
        currency={currency}
      />
    </div>
  )
}
