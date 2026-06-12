import { Plus } from "lucide-react"

import { requireUserId } from "@/lib/auth-helpers"
import { getCategoriesWithCount } from "@/lib/queries/categories"
import { getUserCurrency } from "@/lib/queries/user"
import { getIcon } from "@/lib/icon-map"
import { formatCurrency } from "@/lib/utils/format"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { CategoryDialog } from "@/components/settings/category-dialog"
import { DeleteCategoryButton } from "@/components/settings/delete-category-button"
import { ImportTransactions } from "@/components/settings/import-transactions"

export default async function SettingsPage() {
  const userId = await requireUserId()
  const [categories, currency] = await Promise.all([
    getCategoriesWithCount(userId),
    getUserCurrency(userId),
  ])

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Paramètres</h1>
        <p className="text-muted-foreground">Gérez vos catégories et importez vos relevés.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Importer un relevé bancaire</CardTitle>
          <CardDescription>
            Exportez vos transactions depuis votre banque (CSV ou OFX) puis déposez le
            fichier ici. Les doublons sont ignorés automatiquement.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ImportTransactions />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Catégories</CardTitle>
            <CardDescription>
              {categories.length} catégorie{categories.length > 1 ? "s" : ""}
            </CardDescription>
          </div>
          <CategoryDialog>
            <Button>
              <Plus className="size-4" /> Ajouter
            </Button>
          </CategoryDialog>
        </CardHeader>
        <CardContent className="space-y-2">
          {categories.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">
              Aucune catégorie. Créez-en une pour organiser vos transactions.
            </p>
          ) : (
            categories.map((c) => {
              const Icon = getIcon(c.icon)
              return (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-lg border p-3"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="flex size-10 items-center justify-center rounded-lg"
                      style={{ backgroundColor: `${c.color}1a`, color: c.color }}
                    >
                      <Icon className="size-5" />
                    </span>
                    <div>
                      <p className="font-medium">{c.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {c._count.transactions} transaction
                        {c._count.transactions > 1 ? "s" : ""}
                        {c.budgetLimit != null &&
                          ` · Budget ${formatCurrency(c.budgetLimit, currency)}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <CategoryDialog
                      category={{
                        id: c.id,
                        name: c.name,
                        icon: c.icon,
                        color: c.color,
                        budgetLimit: c.budgetLimit,
                      }}
                    >
                      <Button variant="outline" size="sm">
                        Modifier
                      </Button>
                    </CategoryDialog>
                    <DeleteCategoryButton
                      id={c.id}
                      count={c._count.transactions}
                    />
                  </div>
                </div>
              )
            })
          )}
        </CardContent>
      </Card>
    </div>
  )
}
