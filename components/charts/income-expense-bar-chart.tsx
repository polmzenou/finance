"use client"

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import { COLORS } from "@/lib/constants"
import { formatCurrency } from "@/lib/utils/format"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

type Point = { month: string; income: number; expense: number }

/** Graphique en barres : revenus vs dépenses sur les 12 derniers mois. */
export function IncomeExpenseBarChart({
  data,
  currency,
}: {
  data: Point[]
  currency: string
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Revenus vs Dépenses</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis
              dataKey="month"
              tick={{ fontSize: 12 }}
              stroke="var(--muted-foreground)"
            />
            <YAxis
              tick={{ fontSize: 12 }}
              stroke="var(--muted-foreground)"
              width={60}
              tickFormatter={(v: number) =>
                new Intl.NumberFormat("fr-FR", { notation: "compact" }).format(v)
              }
            />
            <Tooltip
              formatter={(value, name) => [
                formatCurrency(Number(value), currency),
                name === "income" ? "Revenus" : "Dépenses",
              ]}
              contentStyle={{
                backgroundColor: "var(--popover)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius)",
                color: "var(--popover-foreground)",
              }}
            />
            <Legend
              formatter={(value) => (value === "income" ? "Revenus" : "Dépenses")}
            />
            <Bar dataKey="income" fill={COLORS.income} radius={[4, 4, 0, 0]} />
            <Bar dataKey="expense" fill={COLORS.expense} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
