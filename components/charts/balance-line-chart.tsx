"use client"

import {
  CartesianGrid,
  Line,
  LineChart,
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

type Point = { month: string; balance: number }

/** Graphique en ligne : évolution du solde cumulé dans le temps. */
export function BalanceLineChart({
  data,
  currency,
}: {
  data: Point[]
  currency: string
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Évolution du solde</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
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
              formatter={(value) => [formatCurrency(Number(value), currency), "Solde"]}
              contentStyle={{
                backgroundColor: "var(--popover)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius)",
                color: "var(--popover-foreground)",
              }}
            />
            <Line
              type="monotone"
              dataKey="balance"
              stroke={COLORS.projection}
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
