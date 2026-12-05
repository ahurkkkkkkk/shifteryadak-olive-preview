// Author: @mabae / ahura
"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Archive,
  BarChart3,
  Bell,
  Blocks,
  Boxes,
  Brush,
  ChevronDown,
  CircleHelp,
  CreditCard,
  FileText,
  Gauge,
  Globe,
  Image,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Search,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  Star,
  Tag,
  Truck,
  UserCheck,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { adminNavigation, gatewayReview, pluginRegistry } from "@shiftery/contracts";

const icons: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard,
  pages: FileText,
  media: Image,
  products: Package,
  taxonomy: Boxes,
  orders: ShoppingCart,
  customers: Users,
  shipping: Truck,
  tapin: Truck,
  reviews: Star,
  "pricing-tools": Tag,
  "discount-campaigns": Tag,
  "cookma-hash-import": KeyRound,
  "markup-tiers": BarChart3,
  "catalog-jobs": Gauge,
  "source-markups": BarChart3,
  "product-markups": Search,
  "bulk-price-ops": Blocks,
  "live-scrapers": Activity,
  "workbook-preview": FileText,
  "price-diagnostics": ShieldCheck,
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
  backups: Archive,
  users: UserCheck,
};

type NavigationGroup = {
  group: string;
  items: { key: string; title: string; path: string }[];
};

interface CurrentAdminUser {
  id: string;
  username: string;
  displayName: string;
  role: "super_admin" | "sub_admin";
  isMainAdmin: boolean;
  permissions: Record<string, boolean>;
}

function isCurrent(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

function mapPathToSectionKey(pathname: string): string {
  const clean = pathname.replace(/^\/admin\/?/, "");
  if (!clean || clean === "admin") return "dashboard";
  const segment = clean.split("/")[0];
  if (segment === "content") return "pages";
  if (segment === "catalog-taxonomy") return "taxonomy";
  if (segment === "site-health") return "health";
  return segment;
}

export default function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  // If on login page, render raw children without the admin shell
  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  // Auth State
  const [currentUser, setCurrentUser] = useState<CurrentAdminUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  useEffect(() => {
    // The server-only HttpOnly cookie is the sole admin session credential.
    fetch("/api/admin/auth/verify", { credentials: "same-origin", cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("Invalid session");
        return res.json();
      })
      .then((data) => {
        if (data.ok && data.user) {
          setCurrentUser(data.user);
        } else {
          throw new Error("Verification failed");
        }
      })
      .catch(() => {
        router.replace(`/admin/login?next=${encodeURIComponent(pathname)}`);
      })
      .finally(() => {
        setAuthLoading(false);
      });
  }, [pathname, router]);

  const handleLogout = () => {
    void fetch("/api/admin/auth/logout", { method: "POST", credentials: "same-origin" })
      .catch(() => undefined)
      .finally(() => { window.location.href = "/admin/login"; });
  };

  // Filter groups according to RBAC permissions
  const visibleGroups = useMemo(() => {
    if (!currentUser) return [];

    const baseGroups: NavigationGroup[] = JSON.parse(JSON.stringify(adminNavigation));

    // If super admin, add User Management tab to system group
    if (currentUser.isMainAdmin || currentUser.role === "super_admin") {
      const systemGroup = baseGroups.find((g) => g.group === "سامانه");
      if (systemGroup && !systemGroup.items.some((i) => i.key === "users")) {
        systemGroup.items.unshift({
          key: "users",
          title: "مدیریت کاربران و دسترسی‌ها",
          path: "/admin/users",
        });
      }
    }

    if (currentUser.isMainAdmin || currentUser.role === "super_admin") {
      return baseGroups;
    }

    // For sub-admins: strictly filter out sections with permission === false
    return baseGroups
      .map((grp) => {
        const filteredItems = grp.items.filter((item) => {
          let secKey = item.key;
          if (secKey === "pages") secKey = "content";
          if (secKey === "taxonomy") secKey = "catalog-taxonomy";
          if (secKey === "health") secKey = "site-health";
          return currentUser.permissions && currentUser.permissions[secKey] === true;
        });
        return { ...grp, items: filteredItems };
      })
      .filter((grp) => grp.items.length > 0);
  }, [currentUser]);

  const entries = useMemo(() => {
    if (!currentUser) return [];

    const nav = visibleGroups.flatMap((group) =>
      group.items.map((item) => ({
        title: item.title,
        path: item.path,
        group: group.group,
      })),
    );

    const isPluginsAllowed =
      currentUser.isMainAdmin || currentUser.role === "super_admin" || currentUser.permissions?.plugins === true;
    const isPaymentsAllowed =
      currentUser.isMainAdmin || currentUser.role === "super_admin" || currentUser.permissions?.payments === true;

    const plugins = isPluginsAllowed
      ? pluginRegistry.map((plugin) => ({
          title: plugin.title,
          path: plugin.destinationPath ?? ("/admin/plugins/" + plugin.key),
          group: "ماژول‌ها",
        }))
      : [];

    const gateways = isPaymentsAllowed
      ? gatewayReview.map((gateway) => ({
          title: gateway.title,
          path: "/admin/payments/" + gateway.key,
          group: "درگاه‌ها",
        }))
      : [];

    return [...nav, ...plugins, ...gateways];
  }, [visibleGroups, currentUser]);

  const results = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("fa-IR");
    if (!q) return entries.slice(0, 8);
    return entries
      .filter((entry) => (entry.title + " " + entry.group).toLocaleLowerCase("fa-IR").includes(q))
      .slice(0, 12);
  }, [entries, query]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
      if (event.key === "Escape") {
        setSearchOpen(false);
        setMobileOpen(false);
        setUserMenuOpen(false);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  const current = entries.find((entry) => isCurrent(pathname, entry.path));
  const currentTitle = current?.title ?? (pathname === "/admin/users" ? "مدیریت کاربران و دسترسی‌ها" : "پیشخوان");

  // Check section access for sub-admins
  const isAccessDenied = useMemo(() => {
    if (!currentUser || authLoading) return false;
    if (currentUser.isMainAdmin || currentUser.role === "super_admin") return false;

    // Users page is super admin only
    if (pathname === "/admin/users" || pathname.startsWith("/admin/users/")) {
      return true;
    }

    const secKey = mapPathToSectionKey(pathname);
    let mappedSecKey = secKey;
    if (mappedSecKey === "pages") mappedSecKey = "content";
    if (mappedSecKey === "taxonomy") mappedSecKey = "catalog-taxonomy";
    if (mappedSecKey === "health") mappedSecKey = "site-health";

    return currentUser.permissions[mappedSecKey] === false;
  }, [currentUser, authLoading, pathname]);

  if (authLoading) {
    return (
      <div
        dir="rtl"
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0f172a",
          color: "#f8fafc",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "14px",
              background: "#2563eb",
              margin: "0 auto 16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ShieldCheck size={28} />
          </div>
          <p style={{ fontSize: "14px", color: "#94a3b8" }}>در حال بارگذاری پنل مدیریت...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-root" dir="rtl">
      <button
        className="admin-overlay"
        type="button"
        aria-label="بستن منو"
        data-open={mobileOpen}
        onClick={() => setMobileOpen(false)}
      />
      <aside className="admin-sidebar" data-open={mobileOpen}>
        <Link href="/admin" className="admin-brand" onClick={() => setMobileOpen(false)}>
          <span className="admin-brand-mark" aria-hidden="true">
            ش
          </span>
          <span className="admin-brand-copy">
            <strong>شیفتر یدک</strong>
            <span>پنل مدیریت فروشگاه</span>
          </span>
        </Link>

        {/* Current user badge in sidebar */}
        <div
          style={{
            margin: "0 16px 14px",
            padding: "10px 14px",
            borderRadius: "12px",
            background: currentUser?.isMainAdmin ? "rgba(245, 158, 11, 0.12)" : "rgba(37, 99, 235, 0.1)",
            border: `1px solid ${currentUser?.isMainAdmin ? "rgba(245, 158, 11, 0.25)" : "rgba(37, 99, 235, 0.2)"}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "9px" }}>
            <div
              style={{
                width: "28px",
                height: "28px",
                borderRadius: "8px",
                background: currentUser?.isMainAdmin ? "#f59e0b" : "#2563eb",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "12px",
                fontWeight: 800,
              }}
            >
              {currentUser?.displayName.slice(0, 1) || "م"}
            </div>
            <div>
              <strong style={{ fontSize: "12.5px", display: "block", color: "#0f172a" }}>
                {currentUser?.displayName}
              </strong>
              <span
                style={{
                  fontSize: "10.5px",
                  color: currentUser?.isMainAdmin ? "#b45309" : "#2563eb",
                  fontWeight: 600,
                }}
              >
                {currentUser?.isMainAdmin ? "مالک سامانه (Root)" : "مدیر بخش"}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="خروج از حساب"
            style={{
              background: "transparent",
              border: "none",
              color: "#94a3b8",
              cursor: "pointer",
              padding: "4px",
              borderRadius: "6px",
            }}
          >
            <LogOut size={15} />
          </button>
        </div>

        <nav className="admin-nav" aria-label="منوی مدیریت">
          {visibleGroups.map((group) => (
            <section className="admin-nav-group" key={group.group}>
              <h2 className="admin-nav-label">{group.group}</h2>
              <div className="admin-nav-list">
                {group.items.map((item) => {
                  const Icon = icons[item.key] ?? FileText;
                  const active =
                    item.key === "plugins"
                      ? pathname.startsWith("/admin/plugins")
                      : isCurrent(pathname, item.path);
                  return (
                    <Link
                      className="admin-nav-link"
                      key={item.key}
                      href={item.path}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMobileOpen(false)}
                    >
                      <Icon aria-hidden="true" />
                      <span>{item.title}</span>
                      {item.key === "plugins" && (
                        <span className="admin-nav-count">{pluginRegistry.length}</span>
                      )}
                      {item.key === "users" && (
                        <span
                          style={{
                            marginRight: "auto",
                            fontSize: "10px",
                            background: "#dbeafe",
                            color: "#1d4ed8",
                            padding: "2px 6px",
                            borderRadius: "6px",
                            fontWeight: 700,
                          }}
                        >
                          Root
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </nav>

        <div className="admin-side-foot">
          <strong>
            <ShieldCheck aria-hidden="true" style={{ color: "#10b981" }} /> سامانه مدیریت یکپارچه
          </strong>
          سطح دسترسی منطبق با نقش کاربر تنظیم شده است.
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <button
            className="admin-icon-button admin-mobile-trigger"
            type="button"
            aria-label={mobileOpen ? "بستن منو" : "باز کردن منو"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((open) => !open)}
          >
            {mobileOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
          <div className="admin-crumb">
            <span>مدیریت شیفتر یدک</span>
            <strong>{currentTitle}</strong>
          </div>
          <div className="admin-top-actions">
            <button
              className="admin-search-trigger"
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="جستجوی بخش‌ها و تنظیمات"
            >
              <Search aria-hidden="true" />
              <span>جستجو در تنظیمات و دسترسی‌ها...</span>
              <kbd>Ctrl K</kbd>
            </button>



            <div
              className="admin-user"
              style={{ position: "relative", cursor: "pointer" }}
              onClick={() => setUserMenuOpen((o) => !o)}
            >
              <span className="admin-avatar" aria-hidden="true">
                {currentUser?.displayName.slice(0, 1) || "م"}
              </span>
              <span className="admin-user-copy">
                <strong>{currentUser?.displayName || "مدیر سامانه"}</strong>
                <span>{currentUser?.isMainAdmin ? "دسترسی کل (Root)" : "مدیر بخش"}</span>
              </span>
              <ChevronDown aria-hidden="true" width={14} height={14} />

              {userMenuOpen && (
                <div
                  style={{
                    position: "absolute",
                    top: "100%",
                    left: 0,
                    marginTop: "8px",
                    background: "#ffffff",
                    borderRadius: "14px",
                    border: "1px solid #e2e8f0",
                    boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.1)",
                    width: "200px",
                    padding: "6px",
                    zIndex: 100,
                  }}
                >
                  <div
                    style={{
                      padding: "8px 12px",
                      borderBottom: "1px solid #f1f5f9",
                      fontSize: "12px",
                      color: "#64748b",
                    }}
                  >
                    <span>کاربر: </span>
                    <strong style={{ color: "#0f172a" }}>{currentUser?.username}</strong>
                  </div>
                  {currentUser?.isMainAdmin && (
                    <Link
                      href="/admin/users"
                      onClick={() => setUserMenuOpen(false)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        padding: "8px 12px",
                        fontSize: "12.5px",
                        color: "#0f172a",
                        textDecoration: "none",
                        borderRadius: "8px",
                      }}
                    >
                      <UserCheck size={15} style={{ color: "#2563eb" }} />
                      <span>مدیریت کاربران و دسترسی‌ها</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    style={{
                      width: "100%",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      padding: "8px 12px",
                      fontSize: "12.5px",
                      color: "#dc2626",
                      background: "transparent",
                      border: "none",
                      borderRadius: "8px",
                      cursor: "pointer",
                      textAlign: "right",
                    }}
                  >
                    <LogOut size={15} />
                    <span>خروج از حساب</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="admin-content">
          {isAccessDenied ? (
            <div
              style={{
                maxWidth: "640px",
                margin: "40px auto",
                background: "#ffffff",
                borderRadius: "20px",
                border: "1px solid #fee2e2",
                padding: "36px",
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.05)",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  width: "56px",
                  height: "56px",
                  borderRadius: "16px",
                  background: "#fef2f2",
                  border: "1px solid #fecaca",
                  color: "#dc2626",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: "16px",
                }}
              >
                <ShieldAlert size={28} />
              </div>
              <h2 style={{ fontSize: "20px", fontWeight: 800, color: "#991b1b", margin: "0 0 8px" }}>
                خطای ۱۰۲۰: دسترسی به این بخش مسدود است
              </h2>
              <p style={{ fontSize: "13.5px", color: "#64748b", lineHeight: 1.8, margin: "0 0 20px" }}>
                دسترسی شما به <strong>«{currentTitle}»</strong> توسط مدیر کل سامانه روی وضعیت{" "}
                <span style={{ color: "#dc2626", fontWeight: 700 }}>مسدود (false)</span> تنظیم شده است.
              </p>
              <Link
                href="/admin"
                style={{
                  display: "inline-block",
                  padding: "10px 20px",
                  borderRadius: "10px",
                  background: "#2563eb",
                  color: "#ffffff",
                  fontSize: "13px",
                  fontWeight: 700,
                  textDecoration: "none",
                }}
              >
                بازگشت به پیشخوان
              </Link>
            </div>
          ) : (
            children
          )}
        </div>
      </div>


        {/* Mobile Bottom Navigation Bar */}
        <nav className="admin-mobile-bottom-nav" aria-label="ناوبری سریع موبایل پنل">
          <Link
            href="/admin"
            className={`admin-mobile-nav-item ${pathname === "/admin" ? "active" : ""}`}
          >
            <LayoutDashboard size={20} />
            <span>پیشخوان</span>
          </Link>
          <Link
            href="/admin/products"
            className={`admin-mobile-nav-item ${pathname?.startsWith("/admin/products") ? "active" : ""}`}
          >
            <Boxes size={20} />
            <span>محصولات</span>
          </Link>
          <Link
            href="/admin/orders"
            className={`admin-mobile-nav-item ${pathname?.startsWith("/admin/orders") ? "active" : ""}`}
          >
            <ShoppingCart size={20} />
            <span>سفارش‌ها</span>
          </Link>
          {currentUser?.isMainAdmin && (
            <Link
              href="/admin/users"
              className={`admin-mobile-nav-item ${pathname?.startsWith("/admin/users") ? "active" : ""}`}
            >
              <Users size={20} />
              <span>کاربران</span>
            </Link>
          )}
          <button
            type="button"
            className="admin-mobile-nav-item"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="فهرست بخش‌ها"
          >
            <Menu size={20} />
            <span>بخش‌ها</span>
          </button>
        </nav>

      {searchOpen && (
        <div
          className="admin-search-dialog"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSearchOpen(false);
          }}
        >
          <section role="dialog" aria-modal="true" aria-label="جستجوی پنل">
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="نام بخش، افزونه یا درگاه را وارد کنید..."
              aria-label="جستجو در بخش‌های پنل"
            />
            <div className="admin-search-results">
              {results.length === 0 ? (
                <div className="admin-search-empty">موردی با این عبارت پیدا نشد.</div>
              ) : (
                results.map((entry) => (
                  <Link
                    className="admin-search-item"
                    key={entry.path}
                    href={entry.path}
                    onClick={() => setSearchOpen(false)}
                  >
                    <strong>{entry.title}</strong>
                    <span>{entry.group}</span>
                  </Link>
                ))
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
