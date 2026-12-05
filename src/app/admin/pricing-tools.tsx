// Author: @mabae / ahura
"use client";

import Link from "next/link";

const TOOLS = [
  { href: "/admin/discount-campaigns", title: "تخفیف صوری و واقعی و لیست‌ها", desc: "اعمال تخفیف نمایشی یا واقعی روی همه محصولات، دسته‌ها یا لیست‌های اختصاصی." },
  { href: "/admin/cookma-hash-import", title: "لیست هش کوکما", desc: "درون‌ریزی هش‌های کوکما با درصد سود اختصاصی برای هر لیست." },
  { href: "/admin/markup-tiers", title: "پله‌های درصد سود", desc: "پله‌های درصد سود بر اساس قیمت پایه، جداگانه برای کوکما / سایت‌های همکار / اکسل." },
];

export default function PricingToolsPage() {
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div className="admin-card">
        <header className="admin-card-head">
          <div>
            <h2>ابزارهای قیمت‌گذاری و تخفیف</h2>
            <p>هر ابزار پنل جداگانه خودش را دارد. از منوی کناری یا لینک‌های زیر مستقیم وارد هر پنل شوید.</p>
          </div>
        </header>
        <div className="admin-card-body" style={{ display: "grid", gap: 10 }}>
          {TOOLS.map((t) => (
            <Link key={t.href} href={t.href} className="admin-button secondary" style={{ justifyContent: "flex-start", textAlign: "right", height: "auto", padding: "10px 14px", display: "flex", flexDirection: "column", gap: 4, alignItems: "flex-start" }}>
              <strong style={{ fontSize: 14 }}>{t.title}</strong>
              <span style={{ fontSize: 12, fontWeight: 400, color: "#475569" }}>{t.desc}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}