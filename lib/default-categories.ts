/**
 * Catégories créées automatiquement à l'inscription d'un nouvel utilisateur
 * (et réutilisées par le seed). `icon` correspond à un nom d'icône lucide-react.
 */
export const DEFAULT_CATEGORIES: {
  name: string
  icon: string
  color: string
}[] = [
  { name: "Salaire", icon: "Banknote", color: "#22c55e" },
  { name: "Logement", icon: "Home", color: "#f97316" },
  { name: "Alimentation", icon: "ShoppingCart", color: "#eab308" },
  { name: "Transport", icon: "Car", color: "#3b82f6" },
  { name: "Loisirs", icon: "Gamepad2", color: "#a855f7" },
  { name: "Santé", icon: "HeartPulse", color: "#ec4899" },
  { name: "Abonnements", icon: "Repeat", color: "#06b6d4" },
  { name: "Autre", icon: "CircleDollarSign", color: "#64748b" },
]
