import { Construction } from "lucide-react"

/** Encart « bientôt disponible » pour les fonctionnalités des étapes suivantes. */
export function ComingSoon({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{title}</h1>
      <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-16 text-center">
        <Construction className="size-10 text-muted-foreground" />
        <p className="text-lg font-medium">Bientôt disponible</p>
        <p className="max-w-md text-muted-foreground">{description}</p>
      </div>
    </div>
  )
}
