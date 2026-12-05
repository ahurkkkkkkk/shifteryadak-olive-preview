// Author: @mabae / ahura
"use client";

import { useState } from "react";
import { DiscountCampaignStudio } from "./product-studio";

export default function DiscountCampaignsPage() {
  const [notice, setNotice] = useState<string | null>(null);
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div className="admin-card">
        <header className="admin-card-head">
          <div>
            <h2>تخفیف صوری و واقعی و لیست‌های تخفیف</h2>
            <p>اعمال تخفیف نمایشی (صوری) یا واقعی روی همه محصولات، دسته‌ها یا لیست‌های اختصاصی. قیمت پرداختی مشتری فقط با تخفیف واقعی تغییر می‌کند.</p>
          </div>
        </header>
        {notice && <div className="admin-demo-notice" style={{ background: "#ecfdf5", borderColor: "#6ee7b7", color: "#065f46" }}><span>{notice}</span></div>}
        <DiscountCampaignStudio selectedIds={[]} onApplied={(m) => setNotice(m)} />
      </div>
    </div>
  );
}