import { describe, it, expect } from "vitest"
import {
  sumByType,
  computeBalance,
  computeSavingsRate,
  groupByMonth,
  groupByCategory,
  computeBalanceTimeline,
  type FinanceTransaction,
} from "@/lib/utils/finance"

const tx = (
  type: FinanceTransaction["type"],
  amount: number,
  date: string,
  categoryId: string | null = null
): FinanceTransaction => ({ type, amount, date, categoryId })

describe("sumByType", () => {
  it("somme les montants d'un type donné", () => {
    const data = [tx("INCOME", 100, "2026-01-01"), tx("EXPENSE", 40, "2026-01-02"), tx("INCOME", 50, "2026-01-03")]
    expect(sumByType(data, "INCOME")).toBe(150)
    expect(sumByType(data, "EXPENSE")).toBe(40)
  })

  it("retourne 0 pour une liste vide", () => {
    expect(sumByType([], "INCOME")).toBe(0)
  })
})

describe("computeBalance", () => {
  it("calcule revenus - dépenses", () => {
    const data = [tx("INCOME", 1000, "2026-01-01"), tx("EXPENSE", 300, "2026-01-02")]
    expect(computeBalance(data)).toBe(700)
  })

  it("peut être négatif", () => {
    const data = [tx("INCOME", 100, "2026-01-01"), tx("EXPENSE", 250, "2026-01-02")]
    expect(computeBalance(data)).toBe(-150)
  })

  it("vaut 0 sans transaction", () => {
    expect(computeBalance([])).toBe(0)
  })
})

describe("computeSavingsRate", () => {
  it("calcule le taux d'épargne en %", () => {
    expect(computeSavingsRate(2000, 1500)).toBeCloseTo(25)
  })

  it("retourne 0 si revenus nuls (évite la division par zéro)", () => {
    expect(computeSavingsRate(0, 500)).toBe(0)
  })

  it("retourne 0 si revenus négatifs", () => {
    expect(computeSavingsRate(-100, 50)).toBe(0)
  })

  it("peut être négatif si on dépense plus qu'on ne gagne", () => {
    expect(computeSavingsRate(1000, 1500)).toBeCloseTo(-50)
  })
})

describe("groupByMonth", () => {
  const now = new Date(2026, 5, 15) // 15 juin 2026

  it("renvoie exactement N buckets mensuels", () => {
    const result = groupByMonth([], 12, now)
    expect(result).toHaveLength(12)
    expect(result.at(-1)?.month).toBe("2026-06")
    expect(result[0]?.month).toBe("2025-07")
  })

  it("agrège revenus et dépenses dans le bon mois", () => {
    const data = [
      tx("INCOME", 2000, "2026-06-01"),
      tx("EXPENSE", 500, "2026-06-10"),
      tx("EXPENSE", 200, "2026-05-10"),
    ]
    const result = groupByMonth(data, 12, now)
    const june = result.find((m) => m.month === "2026-06")
    const may = result.find((m) => m.month === "2026-05")
    expect(june).toEqual({ month: "2026-06", income: 2000, expense: 500 })
    expect(may?.expense).toBe(200)
  })

  it("ignore les transactions hors de la fenêtre", () => {
    const data = [tx("INCOME", 999, "2020-01-01")]
    const result = groupByMonth(data, 12, now)
    const totalIncome = result.reduce((acc, m) => acc + m.income, 0)
    expect(totalIncome).toBe(0)
  })
})

describe("groupByCategory", () => {
  it("agrège les dépenses par catégorie, triées décroissant", () => {
    const data = [
      tx("EXPENSE", 100, "2026-01-01", "a"),
      tx("EXPENSE", 50, "2026-01-02", "a"),
      tx("EXPENSE", 300, "2026-01-03", "b"),
      tx("INCOME", 1000, "2026-01-04", "c"),
    ]
    const result = groupByCategory(data, "EXPENSE")
    expect(result).toEqual([
      { categoryId: "b", total: 300 },
      { categoryId: "a", total: 150 },
    ])
  })

  it("regroupe les transactions sans catégorie sous null", () => {
    const data = [tx("EXPENSE", 70, "2026-01-01", null)]
    const result = groupByCategory(data, "EXPENSE")
    expect(result).toEqual([{ categoryId: null, total: 70 }])
  })

  it("retourne un tableau vide sans transaction du type", () => {
    expect(groupByCategory([], "EXPENSE")).toEqual([])
  })
})

describe("computeBalanceTimeline", () => {
  it("cumule le solde mois après mois à partir du solde de départ", () => {
    const monthly = [
      { month: "2026-01", income: 1000, expense: 400 },
      { month: "2026-02", income: 800, expense: 900 },
    ]
    const result = computeBalanceTimeline(monthly, 500)
    expect(result).toEqual([
      { month: "2026-01", balance: 1100 },
      { month: "2026-02", balance: 1000 },
    ])
  })

  it("démarre à 0 par défaut", () => {
    const result = computeBalanceTimeline([
      { month: "2026-01", income: 100, expense: 30 },
    ])
    expect(result[0]?.balance).toBe(70)
  })
})
