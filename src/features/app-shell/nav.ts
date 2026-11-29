import {
  BookOpen,
  ClipboardCheck,
  LayoutDashboard,
  LineChart,
  type LucideIcon,
  Repeat2,
  Settings,
} from "lucide-react";

export interface AppNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

/**
 * Authenticated navigation. Items are added as each area ships (see the
 * roadmap) — the nav never links to a page that does not exist.
 */
export const APP_NAV: AppNavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Learn", href: "/learn", icon: BookOpen },
  { label: "Exams", href: "/exams", icon: ClipboardCheck },
  { label: "Mistakes", href: "/mistakes", icon: Repeat2 },
  { label: "Progress", href: "/progress", icon: LineChart },
  { label: "Settings", href: "/settings", icon: Settings },
];
