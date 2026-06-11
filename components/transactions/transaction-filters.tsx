"use client"

import * as React from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Search, X } from "lucide-react"

import {
  TRANSACTION_TYPES,
  TRANSACTION_TYPE_LABELS,
} from "@/lib/constants"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

type CategoryOption = { id: string; name: string }

const ALL = "__all__"

/** Barre de filtres pour la liste des transactions, synchronisée avec l'URL. */
export function TransactionFilters({
  categories,
}: {
  categories: CategoryOption[]
}) {
  const router = useRouter()
  const params = useSearchParams()

  const [type, setType] = React.useState(params.get("type") ?? ALL)
  const [categoryId, setCategoryId] = React.useState(
    params.get("categoryId") ?? ALL
  )
  const [search, setSearch] = React.useState(params.get("search") ?? "")
  const [from, setFrom] = React.useState(params.get("from") ?? "")
  const [to, setTo] = React.useState(params.get("to") ?? "")
  const [minAmount, setMinAmount] = React.useState(params.get("minAmount") ?? "")
  const [maxAmount, setMaxAmount] = React.useState(params.get("maxAmount") ?? "")

  function apply(e: React.FormEvent) {
    e.preventDefault()
    const next = new URLSearchParams()
    if (type !== ALL) next.set("type", type)
    if (categoryId !== ALL) next.set("categoryId", categoryId)
    if (search.trim()) next.set("search", search.trim())
    if (from) next.set("from", from)
    if (to) next.set("to", to)
    if (minAmount) next.set("minAmount", minAmount)
    if (maxAmount) next.set("maxAmount", maxAmount)
    router.push(`/transactions?${next.toString()}`)
  }

  function reset() {
    setType(ALL)
    setCategoryId(ALL)
    setSearch("")
    setFrom("")
    setTo("")
    setMinAmount("")
    setMaxAmount("")
    router.push("/transactions")
  }

  const hasFilters =
    type !== ALL ||
    categoryId !== ALL ||
    !!search ||
    !!from ||
    !!to ||
    !!minAmount ||
    !!maxAmount

  return (
    <form
      onSubmit={apply}
      className="grid grid-cols-1 gap-3 rounded-lg border p-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="search">Recherche</Label>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Note…"
            className="pl-8"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>Type</Label>
        <Select value={type} onValueChange={(v) => setType(v ?? ALL)}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Tous</SelectItem>
            {TRANSACTION_TYPES.map((t) => (
              <SelectItem key={t} value={t}>
                {TRANSACTION_TYPE_LABELS[t]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>Catégorie</Label>
        <Select value={categoryId} onValueChange={(v) => setCategoryId(v ?? ALL)}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Toutes</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="from">Du</Label>
        <Input
          id="from"
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="to">Au</Label>
        <Input
          id="to"
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="minAmount">Montant min</Label>
        <Input
          id="minAmount"
          type="number"
          min="0"
          step="0.01"
          value={minAmount}
          onChange={(e) => setMinAmount(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="maxAmount">Montant max</Label>
        <Input
          id="maxAmount"
          type="number"
          min="0"
          step="0.01"
          value={maxAmount}
          onChange={(e) => setMaxAmount(e.target.value)}
        />
      </div>

      <div className="flex items-end gap-2">
        <Button type="submit" className="flex-1">
          Filtrer
        </Button>
        {hasFilters && (
          <Button type="button" variant="outline" onClick={reset}>
            <X className="size-4" />
          </Button>
        )}
      </div>
    </form>
  )
}
