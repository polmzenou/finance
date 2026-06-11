import {
  LayoutDashboard,
  ArrowLeftRight,
  TrendingUp,
  Target,
  FileText,
  Settings,
  type LucideIcon,
} from "lucide-react"

export type NavItem = {
  href: string
  label: string
  icon: LucideIcon
}

/** Éléments de navigation de la sidebar. */
export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/transactions", label: "Transactions", icon: ArrowLeftRight },
  { href: "/projections", label: "Projections", icon: TrendingUp },
  { href: "/objectives", label: "Objectifs", icon: Target },
  { href: "/reports", label: "Rapports", icon: FileText },
  { href: "/settings", label: "Paramètres", icon: Settings },
]
