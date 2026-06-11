"use client"

import Link from "next/link"
import { Pencil } from "lucide-react"

import type { TransactionWithCategory } from "@/lib/queries/transactions"
import { formatCurrency, formatDate } from "@/lib/utils/format"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { CategoryBadge } from "@/components/transactions/category-badge"
import { TransactionDialog } from "@/components/transactions/transaction-dialog"
import { DeleteTransactionButton } from "@/components/transactions/delete-transaction-button"

type CategoryOption = { id: string; name: string }

/** Tableau des transactions avec actions d'édition / suppression. */
export function TransactionTable({
  transactions,
  categories,
  currency,
}: {
  transactions: TransactionWithCategory[]
  categories: CategoryOption[]
  currency: string
}) {
  if (transactions.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-12 text-center text-muted-foreground">
        Aucune transaction ne correspond à vos critères.
      </div>
    )
  }

  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Catégorie</TableHead>
            <TableHead>Note</TableHead>
            <TableHead className="text-right">Montant</TableHead>
            <TableHead className="w-24 text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {transactions.map((t) => {
            const isIncome = t.type === "INCOME"
            return (
              <TableRow key={t.id}>
                <TableCell className="whitespace-nowrap">
                  <Link
                    href={`/transactions/${t.id}`}
                    className="hover:underline"
                  >
                    {formatDate(t.date, {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </Link>
                </TableCell>
                <TableCell>
                  <CategoryBadge category={t.category} />
                </TableCell>
                <TableCell className="max-w-[200px] truncate text-muted-foreground">
                  {t.note ?? "—"}
                </TableCell>
                <TableCell
                  className={cn(
                    "text-right font-medium tabular-nums",
                    isIncome ? "text-[#22c55e]" : "text-[#ef4444]"
                  )}
                >
                  {isIncome ? "+" : "-"}
                  {formatCurrency(t.amount, currency)}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <TransactionDialog
                      categories={categories}
                      transaction={{
                        id: t.id,
                        amount: t.amount,
                        type: t.type,
                        categoryId: t.categoryId,
                        date: t.date,
                        note: t.note,
                        isRecurring: t.isRecurring,
                        recurrenceRule: t.recurrenceRule,
                      }}
                    >
                      <Button variant="ghost" size="icon" aria-label="Modifier">
                        <Pencil className="size-4" />
                      </Button>
                    </TransactionDialog>
                    <DeleteTransactionButton id={t.id} />
                  </div>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
