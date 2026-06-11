"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Trash2 } from "lucide-react"
import { toast } from "sonner"

import { deleteTransaction } from "@/lib/actions/transactions"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

export function DeleteTransactionButton({
  id,
  redirectTo,
  variant = "icon",
}: {
  id: string
  /** Si fourni, redirige après suppression (ex: depuis la page détail). */
  redirectTo?: string
  variant?: "icon" | "full"
}) {
  const router = useRouter()
  const [isPending, setIsPending] = React.useState(false)

  function handleDelete() {
    setIsPending(true)
    void (async () => {
      const result = await deleteTransaction(id)
      setIsPending(false)
      if (result.error) {
        toast.error(result.error)
        return
      }
      toast.success("Transaction supprimée")
      if (redirectTo) router.push(redirectTo)
      router.refresh()
    })()
  }

  return (
    <AlertDialog>
      {variant === "icon" ? (
        <AlertDialogTrigger
          render={
            <Button variant="ghost" size="icon" aria-label="Supprimer" />
          }
        >
          <Trash2 className="size-4 text-destructive" />
        </AlertDialogTrigger>
      ) : (
        <AlertDialogTrigger render={<Button variant="destructive" />}>
          <Trash2 className="size-4" /> Supprimer
        </AlertDialogTrigger>
      )}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Supprimer cette transaction ?</AlertDialogTitle>
          <AlertDialogDescription>
            Cette action est irréversible.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Annuler</AlertDialogCancel>
          <AlertDialogAction onClick={handleDelete} disabled={isPending}>
            {isPending ? "Suppression…" : "Supprimer"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
