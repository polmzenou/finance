"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Upload } from "lucide-react"
import { toast } from "sonner"

import { importBankFile } from "@/lib/actions/import"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export function ImportTransactions() {
  const router = useRouter()
  const [file, setFile] = React.useState<File | null>(null)
  const [isPending, setIsPending] = React.useState(false)
  // Incrémenté après un import réussi pour remonter (= vider) le champ fichier.
  const [inputKey, setInputKey] = React.useState(0)

  function handleImport() {
    if (!file) return
    setIsPending(true)
    void (async () => {
      const formData = new FormData()
      formData.append("file", file)
      const result = await importBankFile(formData)
      setIsPending(false)

      if (result.error) {
        toast.error(result.error)
        return
      }
      const { imported = 0, skipped = 0 } = result
      toast.success(
        `${imported} transaction${imported > 1 ? "s" : ""} importée${imported > 1 ? "s" : ""}` +
          (skipped > 0
            ? ` · ${skipped} doublon${skipped > 1 ? "s" : ""} ignoré${skipped > 1 ? "s" : ""}`
            : "")
      )
      setFile(null)
      setInputKey((k) => k + 1)
      router.refresh()
    })()
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <Input
        key={inputKey}
        type="file"
        accept=".csv,.ofx,.qfx,.txt"
        disabled={isPending}
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        className="cursor-pointer"
      />
      <Button onClick={handleImport} disabled={!file || isPending} className="shrink-0">
        <Upload className="size-4" />
        {isPending ? "Import…" : "Importer"}
      </Button>
    </div>
  )
}
