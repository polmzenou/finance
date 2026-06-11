import { PrismaClient } from "@prisma/client"
import bcrypt from "bcryptjs"
import { DEFAULT_CATEGORIES } from "../lib/default-categories"

const prisma = new PrismaClient()

const DEMO_EMAIL = "demo@flowfinance.app"
const DEMO_PASSWORD = "demo1234"

/** Renvoie un entier aléatoire dans [min, max]. */
function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

/** Renvoie un montant aléatoire arrondi à 2 décimales dans [min, max]. */
function randAmount(min: number, max: number): number {
  return Math.round((Math.random() * (max - min) + min) * 100) / 100
}

async function main() {
  console.log("🌱 Seed FlowFinance…")

  // Idempotent : on repart d'un utilisateur démo propre.
  await prisma.user.deleteMany({ where: { email: DEMO_EMAIL } })

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10)
  const user = await prisma.user.create({
    data: {
      email: DEMO_EMAIL,
      name: "Utilisateur Démo",
      passwordHash,
      currency: "EUR",
      categories: {
        create: DEFAULT_CATEGORIES.map((c) => ({
          name: c.name,
          icon: c.icon,
          color: c.color,
        })),
      },
    },
    include: { categories: true },
  })

  const byName = (name: string) =>
    user.categories.find((c) => c.name === name)?.id ?? null

  const salaire = byName("Salaire")
  const expenseCategories = [
    { id: byName("Logement"), min: 700, max: 950 },
    { id: byName("Alimentation"), min: 40, max: 160 },
    { id: byName("Transport"), min: 15, max: 90 },
    { id: byName("Loisirs"), min: 10, max: 120 },
    { id: byName("Santé"), min: 15, max: 80 },
    { id: byName("Abonnements"), min: 8, max: 30 },
    { id: byName("Autre"), min: 10, max: 70 },
  ]

  type TxData = {
    userId: string
    amount: number
    type: string
    categoryId: string | null
    date: Date
    note: string | null
    isRecurring: boolean
    recurrenceRule: string | null
  }

  const transactions: TxData[] = []
  const now = new Date()

  // 12 mois glissants, y compris le mois courant.
  for (let i = 11; i >= 0; i--) {
    const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const year = monthDate.getFullYear()
    const month = monthDate.getMonth()

    // Salaire mensuel (récurrent) le 1er.
    transactions.push({
      userId: user.id,
      amount: randAmount(2500, 3200),
      type: "INCOME",
      categoryId: salaire,
      date: new Date(year, month, 1),
      note: "Salaire mensuel",
      isRecurring: true,
      recurrenceRule: "MONTHLY",
    })

    // Loyer (récurrent) le 5.
    const logement = expenseCategories[0]!
    transactions.push({
      userId: user.id,
      amount: randAmount(logement.min, logement.max),
      type: "EXPENSE",
      categoryId: logement.id,
      date: new Date(year, month, 5),
      note: "Loyer",
      isRecurring: true,
      recurrenceRule: "MONTHLY",
    })

    // Revenu ponctuel occasionnel (freelance / remboursement).
    if (Math.random() < 0.3) {
      transactions.push({
        userId: user.id,
        amount: randAmount(80, 400),
        type: "INCOME",
        categoryId: byName("Autre"),
        date: new Date(year, month, randInt(8, 25)),
        note: "Revenu ponctuel",
        isRecurring: false,
        recurrenceRule: null,
      })
    }

    // 4 à 8 dépenses variées dans le mois.
    const expenseCount = randInt(4, 8)
    for (let j = 0; j < expenseCount; j++) {
      const cat = expenseCategories[randInt(1, expenseCategories.length - 1)]!
      transactions.push({
        userId: user.id,
        amount: randAmount(cat.min, cat.max),
        type: "EXPENSE",
        categoryId: cat.id,
        date: new Date(year, month, randInt(2, 28)),
        note: null,
        isRecurring: false,
        recurrenceRule: null,
      })
    }
  }

  await prisma.transaction.createMany({ data: transactions })

  console.log(
    `✅ Créé : 1 utilisateur (${DEMO_EMAIL} / ${DEMO_PASSWORD}), ${user.categories.length} catégories, ${transactions.length} transactions.`
  )
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
