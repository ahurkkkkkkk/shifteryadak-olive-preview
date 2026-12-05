// Author: @mabae / ahura
"use client";

import { useState } from "react";
import { ShieldCheck, Lock, User, ArrowLeft, KeyRound, AlertCircle, CheckCircle2 } from "lucide-react";

export default function AdminLoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError("لطفاً نام کاربری و کلمه عبور را وارد فرمایید.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const data = await res.json();

      if (!res.ok || !data.ok) {
        setError(data.message || "اطلاعات ورود نادرست است.");
        setLoading(false);
        return;
      }

      // Clear bearer sessions left by earlier builds; authentication now uses
      // only the server-issued HttpOnly cookie.
      localStorage.removeItem("shifter_admin_token");
      localStorage.removeItem("shifter_admin_user");
      setSuccess(true);

      // Check next redirect
      const urlParams = new URLSearchParams(window.location.search);
      const requestedNext = urlParams.get("next") || "/admin";
      const nextPath = requestedNext.startsWith("/") && !requestedNext.startsWith("//") && !requestedNext.includes("\\")
        ? requestedNext
        : "/admin";

      setTimeout(() => {
        window.location.href = nextPath;
      }, 700);
    } catch {
      setError("خطا در برقراری ارتباط با سرور. لطفاً اتصال اینترنت خود را بررسی کنید.");
      setLoading(false);
    }
  };

  return (
    <div
      dir="rtl"
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "radial-gradient(ellipse at 50% 30%, #0f172a 0%, #020617 100%)",
        color: "#f8fafc",
        padding: "20px",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "420px",
          background: "rgba(15, 23, 42, 0.75)",
          backdropFilter: "blur(16px)",
          border: "1px solid rgba(255, 255, 255, 0.1)",
          borderRadius: "24px",
          padding: "36px 30px",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.05)",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: "30px" }}>
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "18px",
              background: "linear-gradient(135deg, #2563eb, #1d4ed8)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#ffffff",
              boxShadow: "0 10px 20px -5px rgba(37, 99, 235, 0.5)",
              marginBottom: "14px",
            }}
          >
            <ShieldCheck size={30} />
          </div>
          <h1 style={{ fontSize: "21px", fontWeight: 800, margin: "0 0 6px", color: "#f8fafc" }}>
            پیشخوان مدیریت شیفتر یدک
          </h1>
          <p style={{ fontSize: "13px", color: "#94a3b8", margin: 0 }}>
            ورود به سامانه مدیریت مرکزی شیفتر یدک
          </p>
        </div>

        {error && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              background: "rgba(239, 68, 68, 0.12)",
              border: "1px solid rgba(239, 68, 68, 0.3)",
              color: "#fca5a5",
              padding: "12px 14px",
              borderRadius: "12px",
              fontSize: "13px",
              marginBottom: "20px",
            }}
          >
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              background: "rgba(16, 185, 129, 0.15)",
              border: "1px solid rgba(16, 185, 129, 0.3)",
              color: "#6ee7b7",
              padding: "12px 14px",
              borderRadius: "12px",
              fontSize: "13px",
              marginBottom: "20px",
            }}
          >
            <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
            <span>ورود تایید شد. در حال بارگذاری پنل مدیریت...</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: "18px" }}>
          <div>
            <label
              style={{
                display: "block",
                fontSize: "12.5px",
                fontWeight: 600,
                color: "#cbd5e1",
                marginBottom: "8px",
              }}
            >
              نام کاربری
            </label>
            <div style={{ position: "relative" }}>
              <input
                type="text"
                autoComplete="username"
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="نام کاربری پنل"
                disabled={loading || success}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  background: "rgba(2, 6, 23, 0.6)",
                  border: "1px solid rgba(255, 255, 255, 0.12)",
                  borderRadius: "12px",
                  padding: "12px 42px 12px 14px",
                  color: "#ffffff",
                  fontSize: "14px",
                  outline: "none",
                  transition: "border-color 0.2s, box-shadow 0.2s",
                }}
              />
              <User
                size={18}
                style={{
                  position: "absolute",
                  right: "14px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "#64748b",
                }}
              />
            </div>
          </div>

          <div>
            <label
              style={{
                display: "block",
                fontSize: "12.5px",
                fontWeight: 600,
                color: "#cbd5e1",
                marginBottom: "8px",
              }}
            >
              کلمه عبور
            </label>
            <div style={{ position: "relative" }}>
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                disabled={loading || success}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  background: "rgba(2, 6, 23, 0.6)",
                  border: "1px solid rgba(255, 255, 255, 0.12)",
                  borderRadius: "12px",
                  padding: "12px 42px 12px 14px",
                  color: "#ffffff",
                  fontSize: "14px",
                  outline: "none",
                  transition: "border-color 0.2s, box-shadow 0.2s",
                }}
              />
              <Lock
                size={18}
                style={{
                  position: "absolute",
                  right: "14px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "#64748b",
                }}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || success}
            style={{
              marginTop: "8px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              background: loading || success ? "#3b82f6" : "linear-gradient(135deg, #2563eb, #1d4ed8)",
              color: "#ffffff",
              border: "none",
              borderRadius: "12px",
              padding: "13px 18px",
              fontSize: "14px",
              fontWeight: 700,
              cursor: loading || success ? "not-allowed" : "pointer",
              boxShadow: "0 4px 14px rgba(37, 99, 235, 0.35)",
              transition: "transform 0.15s, opacity 0.15s",
            }}
          >
            {loading ? (
              <span>در حال اعتبارسنجی توکن...</span>
            ) : (
              <>
                <span>ورود به پنل مدیریت</span>
                <ArrowLeft size={16} />
              </>
            )}
          </button>
        </form>

        <div
          style={{
            marginTop: "26px",
            paddingTop: "20px",
            borderTop: "1px solid rgba(255, 255, 255, 0.08)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "14px",
            fontSize: "11.5px",
            color: "#64748b",
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
            <KeyRound size={13} style={{ color: "#38bdf8" }} />
            <span>سامانه امن مدیریت شیفتر یدک</span>
          </span>
        </div>
      </div>
    </div>
  );
}
