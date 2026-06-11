import {
  Banknote,
  Home,
  ShoppingCart,
  Car,
  Gamepad2,
  HeartPulse,
  Repeat,
  CircleDollarSign,
  Plane,
  Utensils,
  GraduationCap,
  Gift,
  Briefcase,
  PiggyBank,
  Dumbbell,
  Shirt,
  type LucideIcon,
  HelpCircle,
} from "lucide-react"

/**
 * Catalogue d'icônes lucide sélectionnables pour les catégories.
 * La clé (string) est ce qui est stocké en base (`Category.icon`).
 */
export const ICON_MAP: Record<string, LucideIcon> = {
  Banknote,
  Home,
  ShoppingCart,
  Car,
  Gamepad2,
  HeartPulse,
  Repeat,
  CircleDollarSign,
  Plane,
  Utensils,
  GraduationCap,
  Gift,
  Briefcase,
  PiggyBank,
  Dumbbell,
  Shirt,
}

/** Liste des noms d'icônes disponibles (pour le sélecteur). */
export const ICON_NAMES = Object.keys(ICON_MAP)

/**
 * Résout une icône lucide par son nom, avec repli sur une icône neutre.
 * @param name - Nom de l'icône stocké en base.
 */
export function getIcon(name: string): LucideIcon {
  return ICON_MAP[name] ?? HelpCircle
}
