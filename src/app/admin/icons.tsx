// Author: @mabae / ahura
import {
  Activity,
  Archive,
  BarChart3,
  Blocks,
  Boxes,
  Clock,
  CreditCard,
  FileText,
  Gauge,
  Globe,
  Image,
  LayoutDashboard,
  MessageSquare,
  Package,
  Search,
  Settings,
  Shield,
  ShoppingCart,
  Tag,
  Truck,
  Users,
  type LucideIcon,
} from "lucide-react";

const ICON_MAP: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard,
  pages: FileText,
  content: FileText,
  media: Image,
  products: Package,
  taxonomy: Boxes,
  "catalog-taxonomy": Boxes,
  "catalog-jobs": Clock,
  orders: ShoppingCart,
  customers: Users,
  shipping: Truck,
  promotions: Tag,
  payments: CreditCard,
  search: Search,
  seo: Globe,
  analytics: BarChart3,
  sms: MessageSquare,
  imports: Blocks,
  plugins: Blocks,
  security: Shield,
  performance: Gauge,
  settings: Settings,
  health: Activity,
  "site-health": Activity,
  backups: Archive,
};

export function AdminIcon({ name }: { name: string }) {
  const IconComp = ICON_MAP[name] ?? Boxes;
  return <IconComp aria-hidden="true" />;
}
