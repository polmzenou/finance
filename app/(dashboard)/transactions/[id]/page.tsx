import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, Pencil } from "lucide-react"

import { requireUserId } from "@/lib/auth-helpers"
import { getTransactionById } from "@/lib/queries/transactions"
import { getCategories } from "@/lib/queries/categories"
import { getUserCurrency } from "@/lib/queries/user"
import {
  RECURRENCE_RULE_LABELS,
  TRANSACTION_TYPE_LABELS,
  type RecurrenceRule,
  type TransactionType,
} from "@/lib/constants"
import { formatCurrency, formatDate } from "@/lib/utils/format"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { CategoryBadge } from "@/components/transactions/category-badge"
import { TransactionDialog } from "@/components/transactions/transaction-dialog"
import { DeleteTransactionButton } from "@/components/transactions/delete-transaction-button"

export default async function TransactionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const userId = await requireUserId()
  const { id } = await params

  const [transaction, categories, currency] = await Promise.all([
    getTransactionById(userId, id),
    getCategories(userId),
    getUserCurrency(userId),
  ])

  if (!transaction) notFound()

  const isIncome = transaction.type === "INCOME"
  const categoryOptions = categories.map((c) => ({ id: c.id, name: c.name }))

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Button variant="ghost" size="sm" render={<Link href="/transactions" />}>
        <ArrowLeft className="size-4" /> Retour
      </Button>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Détail de la transaction</CardTitle>
          <div className="flex gap-1">
            <TransactionDialog
              categories={categoryOptions}
              transaction={{
                id: transaction.id,
                amount: transaction.amount,
                type: transaction.type,
                categoryId: transaction.categoryId,
                date: transaction.date,
                note: transaction.note,
                isRecurring: transaction.isRecurring,
                recurrenceRule: transaction.recurrenceRule,
              }}
            >
              <Button variant="outline" size="sm">
                <Pencil className="size-4" /> Modifier
              </Button>
            </TransactionDialog>
            <DeleteTransactionButton id={transaction.id} redirectTo="/transactions" />
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <Row label="Montant">
            <span
              className={cn(
                "text-xl font-bold tabular-nums",
                isIncome ? "text-[#22c55e]" : "text-[#ef4444]"
              )}
            >
              {isIncome ? "+" : "-"}
              {formatCurrency(transaction.amount, currency)}
            </span>
          </Row>
          <Row label="Type">
            {TRANSACTION_TYPE_LABELS[transaction.type as TransactionType]}
          </Row>
          <Row label="Catégorie">
            <CategoryBadge category={transaction.category} />
          </Row>
          <Row label="Date">{formatDate(transaction.date)}</Row>
          {transaction.note && <Row label="Note">{transaction.note}</Row>}
          {transaction.isRecurring && transaction.recurrenceRule && (
            <Row label="Récurrence">
              {RECURRENCE_RULE_LABELS[transaction.recurrenceRule as RecurrenceRule]}
            </Row>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function Row({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between border-b pb-3 last:border-0 last:pb-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="font-medium">{children}</span>
    </div>
  )
}
