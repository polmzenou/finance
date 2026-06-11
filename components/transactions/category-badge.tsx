import { getIcon } from "@/lib/icon-map"
import { cn } from "@/lib/utils"

type CategoryLike = {
  name: string
  icon: string
  color: string
} | null

/**
 * Affiche une catégorie sous forme de pastille colorée avec icône.
 * Affiche « Sans catégorie » si la catégorie est nulle.
 */
export function CategoryBadge({
  category,
  className,
}: {
  category: CategoryLike
  className?: string
}) {
  if (!category) {
    return (
      <span className={cn("text-sm text-muted-foreground", className)}>
        Sans catégorie
      </span>
    )
  }

  const Icon = getIcon(category.icon)

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-medium",
        className
      )}
      style={{
        backgroundColor: `${category.color}1a`, // ~10% opacité
        color: category.color,
      }}
    >
      <Icon className="size-3.5" />
      {category.name}
    </span>
  )
}
