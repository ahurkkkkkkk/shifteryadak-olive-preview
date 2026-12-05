// Author: @mabae / ahura
"use client";

import Link from "next/link";
import { ShieldAlert, ArrowRight, Lock, AlertTriangle } from "lucide-react";
import { useEffect, useState } from "react";

export default function AccessDeniedPage() {
  const [sectionName, setSectionName] = useState("این بخش");
  const [rayId, setRayId] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sec = params.get("section");
    if (sec) setSectionName(sec);

    // Generate pseudo Ray ID matching Cloudflare format
    const randomHex = Math.random().toString(16).slice(2, 10) + Math.random().toString(16).slice(2, 10);
    setRayId(randomHex);
  }, []);

  return (
    <div
      dir="rtl"
      style={{
        maxWidth: "680px",
        margin: "60px auto",
        background: "#ffffff",
        borderRadius: "20px",
        border: "1px solid #fee2e2",
        padding: "40px",
        boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.05)",
        textAlign: "center",
      }}
    >
      <div
        style={{
          width: "64px",
          height: "64px",
          borderRadius: "20px",
          background: "#fef2f2",
          border: "1px solid #fecaca",
          color: "#dc2626",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: "20px",
        }}
      >
        <ShieldAlert size={32} />
      </div>

      <h1 style={{ fontSize: "22px", fontWeight: 800, color: "#991b1b", margin: "0 0 10px" }}>
        خطای ۱۰۲۰: دسترسی مسدود شد (Access Denied)
      </h1>

      <p style={{ fontSize: "14px", color: "#64748b", lineHeight: 1.8, margin: "0 0 24px" }}>
        مجوز ورود به <strong>«{sectionName}»</strong> برای سطح کاربری شما توسط مدیر کل سامانه روی حالت{" "}
        <span style={{ color: "#dc2626", fontWeight: 700 }}>مسدود (false)</span> تنظیم شده است.
      </p>

      <div
        style={{
          background: "#f8fafc",
          borderRadius: "12px",
          padding: "16px 20px",
          border: "1px solid #e2e8f0",
          textAlign: "right",
          fontSize: "12.5px",
          color: "#475569",
          marginBottom: "28px",
          display: "grid",
          gap: "8px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>کد وضعیت امنیتی:</span>
          <span style={{ fontWeight: 700, color: "#dc2626" }}>403 Forbidden · Policy: FALSE</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>شناسه بررسی امنیتی (Ray ID):</span>
          <code style={{ fontFamily: "monospace", color: "#2563eb" }}>{rayId || "8f7e2a9b3c4d1e0f"}</code>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>سیاست امنیتی:</span>
          <span style={{ color: "#059669", fontWeight: 600 }}>سطح دسترسی سازمانی</span>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "center", gap: "12px" }}>
        <Link
          href="/admin"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            background: "#2563eb",
            color: "#ffffff",
            padding: "11px 22px",
            borderRadius: "12px",
            fontSize: "13.5px",
            fontWeight: 700,
            textDecoration: "none",
            boxShadow: "0 4px 12px rgba(37, 99, 235, 0.25)",
          }}
        >
          <span>بازگشت به پیشخوان مجاز</span>
          <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  );
}
