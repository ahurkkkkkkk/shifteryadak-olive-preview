// Author: @mabae / ahura
import type { ReactNode } from "react";
import AdminShell from "./admin-shell";
import "./admin.css";

export default function AdminLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <AdminShell>{children}</AdminShell>;
}
