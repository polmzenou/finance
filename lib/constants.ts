/**
 * Constantes de domaine partagées entre la validation Zod, la base de données
 * et l'interface. SQLite ne supportant pas les enums Prisma natifs, ces valeurs
 * sont stockées en `String` et contraintes via Zod.
 */

/** Types de transaction. */
export const TRANSACTION_TYPES = ["INCOME", "EXPENSE"] as const
export type TransactionType = (typeof TRANSACTION_TYPES)[number]

/** Origine d'une transaction : saisie manuelle, API bancaire, ou import de fichier. */
export const TRANSACTION_SOURCES = ["MANUAL", "SYNCED", "IMPORTED"] as const
export type TransactionSource = (typeof TRANSACTION_SOURCES)[number]

/** Règles de récurrence (exploitées pleinement à l'étape 4). */
export const RECURRENCE_RULES = [
  "DAILY",
  "WEEKLY",
  "MONTHLY",
  "YEARLY",
] as const
export type RecurrenceRule = (typeof RECURRENCE_RULES)[number]

/** Libellés FR pour l'affichage. */
export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  INCOME: "Revenu",
  EXPENSE: "Dépense",
}

export const RECURRENCE_RULE_LABELS: Record<RecurrenceRule, string> = {
  DAILY: "Quotidien",
  WEEKLY: "Hebdomadaire",
  MONTHLY: "Mensuel",
  YEARLY: "Annuel",
}

/** Couleurs de la charte (imposées par la spec). */
export const COLORS = {
  income: "#22c55e",
  expense: "#ef4444",
  projection: "#3b82f6",
} as const

/** Devise par défaut. */
export const DEFAULT_CURRENCY = "EUR"
