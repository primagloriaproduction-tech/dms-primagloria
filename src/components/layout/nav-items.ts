import {
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { label: string; href: string; icon: LucideIcon };

export const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Purchase Order", href: "/purchase-orders", icon: FileText },
  { label: "BAST", href: "/bast", icon: ClipboardCheck },
  { label: "Vendor & Customer", href: "/parties", icon: Users },
  { label: "Pengaturan", href: "/settings/company", icon: Settings },
];