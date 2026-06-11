import { DEFAULT_CURRENCY } from "@/lib/constants"

/**
 * Formate un montant en devise localisée (fr-FR par défaut).
 * @param amount - Montant numérique.
 * @param currency - Code ISO 4217 (ex: "EUR", "USD"). Défaut: "EUR".
 * @returns Chaîne formatée, ex: "1 234,56 €".
 */
export function formatCurrency(
  amount: number,
  currency: string = DEFAULT_CURRENCY
): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency,
  }).format(amount)
}

/**
 * Formate une date en format lisible français.
 * @param date - Date ou chaîne ISO.
 * @param options - Options Intl.DateTimeFormat (défaut: jour/mois/année).
 * @returns Chaîne formatée, ex: "11 juin 2026".
 */
export function formatDate(
  date: Date | string,
  options: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "long",
    year: "numeric",
  }
): string {
  const d = typeof date === "string" ? new Date(date) : date
  return new Intl.DateTimeFormat("fr-FR", options).format(d)
}

/**
 * Formate un nombre en pourcentage.
 * @param value - Valeur en pourcentage (ex: 23.5 pour 23,5 %).
 * @param fractionDigits - Nombre de décimales (défaut: 1).
 * @returns Chaîne formatée, ex: "23,5 %".
 */
export function formatPercent(value: number, fractionDigits = 1): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "percent",
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value / 100)
}

/**
 * Formate un mois "yyyy-MM" en libellé court français.
 * @param yearMonth - Chaîne au format "yyyy-MM".
 * @returns Libellé, ex: "juin 26".
 */
export function formatMonthLabel(yearMonth: string): string {
  const parts = yearMonth.split("-")
  const year = Number(parts[0])
  const month = Number(parts[1])
  const d = new Date(year, month - 1, 1)
  return new Intl.DateTimeFormat("fr-FR", {
    month: "short",
    year: "2-digit",
  }).format(d)
}
