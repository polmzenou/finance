"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"

import { categorySchema, type CategoryInput } from "@/lib/validations/category"
import { createCategory, updateCategory } from "@/lib/actions/categories"
import { ICON_NAMES, getIcon } from "@/lib/icon-map"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"

type CategoryDefaults = {
  id: string
  name: string
  icon: string
  color: string
  budgetLimit: number | null
}

export function CategoryDialog({
  category,
  children,
}: {
  category?: CategoryDefaults
  children: React.ReactElement
}) {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const [isPending, setIsPending] = React.useState(false)
  const isEdit = !!category

  const form = useForm<CategoryInput>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: category?.name ?? "",
      icon: category?.icon ?? "CircleDollarSign",
      color: category?.color ?? "#64748b",
      budgetLimit: category?.budgetLimit ?? null,
    },
  })

  const selectedIcon = form.watch("icon")
  const selectedColor = form.watch("color")

  function onSubmit(values: CategoryInput) {
    setIsPending(true)
    void (async () => {
      const result = isEdit
        ? await updateCategory(category!.id, values)
        : await createCategory(values)
      setIsPending(false)
      if (result.error) {
        toast.error(result.error)
        return
      }
      toast.success(isEdit ? "Catégorie modifiée" : "Catégorie créée")
      setOpen(false)
      if (!isEdit) form.reset()
      router.refresh()
    })()
  }

  const PreviewIcon = getIcon(selectedIcon)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={children} />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Modifier la catégorie" : "Nouvelle catégorie"}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="flex items-center gap-3">
              <span
                className="flex size-12 items-center justify-center rounded-lg"
                style={{ backgroundColor: `${selectedColor}1a`, color: selectedColor }}
              >
                <PreviewIcon className="size-6" />
              </span>
              <p className="text-sm text-muted-foreground">Aperçu</p>
            </div>

            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nom</FormLabel>
                  <FormControl>
                    <Input placeholder="Ex: Restaurants" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="icon"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Icône</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {ICON_NAMES.map((name) => {
                        const Icon = getIcon(name)
                        return (
                          <SelectItem key={name} value={name}>
                            <span className="flex items-center gap-2">
                              <Icon className="size-4" />
                              {name}
                            </span>
                          </SelectItem>
                        )
                      })}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="color"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Couleur</FormLabel>
                  <div className="flex gap-2">
                    <FormControl>
                      <Input placeholder="#22c55e" {...field} />
                    </FormControl>
                    <input
                      type="color"
                      value={field.value}
                      onChange={(e) => field.onChange(e.target.value)}
                      className="h-9 w-12 cursor-pointer rounded border bg-transparent"
                      aria-label="Sélecteur de couleur"
                    />
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="budgetLimit"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Budget mensuel (optionnel)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Aucun"
                      value={field.value ?? ""}
                      onChange={(e) =>
                        field.onChange(
                          e.target.value === ""
                            ? null
                            : e.target.valueAsNumber
                        )
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Enregistrement…" : isEdit ? "Enregistrer" : "Créer"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
