// Author: @mabae / ahura
import { AdminDashboardClient } from "./dashboard-client";

export const metadata = {
  title: "پیشخوان مدیریت | شیفتر یدک",
  robots: { index: false, follow: false },
};

export default function AdminDashboard() {
  return <AdminDashboardClient />;
}
