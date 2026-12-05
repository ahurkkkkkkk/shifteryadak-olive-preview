// Author: @mabae / ahura
"use client";

import { useEffect, useState, useMemo } from "react";
import {
  ShieldAlert,
  UserPlus,
  Users,
  CheckCircle2,
  XCircle,
  Key,
  Trash2,
  Save,
  Search,
  Check,
  X,
  Lock,
  Sparkles,
  Layers,
  Info,
} from "lucide-react";
import { ALL_ADMIN_SECTIONS, type AdminSectionMeta } from "@/lib/admin-shared";

interface AdminUserItem {
  id: string;
  username: string;
  displayName: string;
  role: "super_admin" | "sub_admin";
  isMainAdmin: boolean;
  permissions: Record<string, boolean>;
  createdAt: string;
  lastLogin: string | null;
  isActive: boolean;
}

export default function AdminUsersAccessPage() {
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [selectedUser, setSelectedUser] = useState<AdminUserItem | null>(null);
  const [localPermissions, setLocalPermissions] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [searchFilter, setSearchFilter] = useState("");
  const [mobileTab, setMobileTab] = useState<"users" | "matrix">("users");
  const [showCreateModal, setShowCreateModal] = useState(false);

  // New User Form State
  const [newUsername, setNewUsername] = useState("");
  const [newDisplayName, setNewDisplayName] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [creating, setCreating] = useState(false);

  // The HttpOnly session cookie authenticates same-origin admin requests.
  const loadUsers = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/users", {
        credentials: "same-origin",
        cache: "no-store",
      });

      if (res.status === 401 || res.status === 403) {
        setMessage({ type: "error", text: "تنها مدیر کل سامانه مجاز به دسترسی به این بخش است." });
        setLoading(false);
        return;
      }

      const data = await res.json();
      if (data.ok && Array.isArray(data.users)) {
        setUsers(data.users);
        if (!selectedUser && data.users.length > 0) {
          const defaultSelect = data.users.find((u: AdminUserItem) => !u.isMainAdmin) || data.users[0];
          setSelectedUser(defaultSelect);
          setLocalPermissions(defaultSelect.permissions || {});
        } else if (selectedUser) {
          const updated = data.users.find((u: AdminUserItem) => u.id === selectedUser.id);
          if (updated) {
            setSelectedUser(updated);
            setLocalPermissions(updated.permissions || {});
          }
        }
      }
    } catch {
      setMessage({ type: "error", text: "خطا در برقراری ارتباط با سرویس مدیریت کاربران." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleSelectUser = (user: AdminUserItem) => {
    setSelectedUser(user);
    setLocalPermissions(user.permissions || {});
    setMessage(null);
    setMobileTab("matrix");
  };

  const handleToggleSection = (sectionKey: string) => {
    if (!selectedUser || selectedUser.isMainAdmin) return;
    setLocalPermissions((prev) => ({
      ...prev,
      [sectionKey]: !prev[sectionKey],
    }));
  };

  const handleBulkAction = (val: boolean) => {
    if (!selectedUser || selectedUser.isMainAdmin) return;
    const next: Record<string, boolean> = {};
    ALL_ADMIN_SECTIONS.forEach((sec) => {
      next[sec.key] = val;
    });
    setLocalPermissions(next);
  };

  const handleSavePermissions = async () => {
    if (!selectedUser || selectedUser.isMainAdmin) return;

    setSaving(true);
    setMessage(null);

    try {
      const res = await fetch(`/api/admin/users/${selectedUser.id}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ permissions: localPermissions }),
      });

      const data = await res.json();
      if (res.ok && data.ok) {
        setMessage({ type: "success", text: `سیاست دسترسی کاربر ${selectedUser.displayName} با موفقیت ذخیره شد.` });
        await loadUsers();
      } else {
        setMessage({ type: "error", text: data.message || "خطا در ذخیره دسترسی‌ها." });
      }
    } catch {
      setMessage({ type: "error", text: "خطا در اتصال به سرور." });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUser = async (user: AdminUserItem) => {
    if (user.isMainAdmin) return;
    if (!confirm(`آیا از حذف حساب کاربری ${user.displayName} اطمینان دارید؟`)) return;

    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "DELETE",
        credentials: "same-origin",
      });

      const data = await res.json();
      if (res.ok && data.ok) {
        setMessage({ type: "success", text: "کاربر با موفقیت حذف شد." });
        setSelectedUser(null);
        await loadUsers();
      } else {
        setMessage({ type: "error", text: data.message || "خطا در حذف کاربر." });
      }
    } catch {
      setMessage({ type: "error", text: "خطا در برقراری ارتباط با سرور." });
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim() || !newPassword.trim()) {
      alert("نام کاربری و رمز عبور الزامی هستند.");
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: newUsername.trim(),
          displayName: newDisplayName.trim() || newUsername.trim(),
          password: newPassword.trim(),
          permissions: { dashboard: true },
        }),
      });

      const data = await res.json();
      if (res.ok && data.ok) {
        setShowCreateModal(false);
        setNewUsername("");
        setNewDisplayName("");
        setNewPassword("");
        setMessage({ type: "success", text: `کاربر جدید ${data.user.displayName} با موفقیت افزوده شد.` });
        await loadUsers();
        setSelectedUser(data.user);
        setLocalPermissions(data.user.permissions || {});
      } else {
        alert(data.message || "خطا در ایجاد کاربر.");
      }
    } catch {
      alert("خطا در برقراری ارتباط با سرور.");
    } finally {
      setCreating(false);
    }
  };

  // Group sections by category
  const filteredSections = useMemo(() => {
    return ALL_ADMIN_SECTIONS.filter((sec) => {
      if (!searchFilter.trim()) return true;
      const term = searchFilter.toLowerCase();
      return (
        sec.title.toLowerCase().includes(term) ||
        sec.key.toLowerCase().includes(term) ||
        sec.group.toLowerCase().includes(term) ||
        sec.description.toLowerCase().includes(term)
      );
    });
  }, [searchFilter]);

  const sectionsByGroup = useMemo(() => {
    const groups: Record<string, AdminSectionMeta[]> = {};
    filteredSections.forEach((sec) => {
      if (!groups[sec.group]) groups[sec.group] = [];
      groups[sec.group].push(sec);
    });
    return groups;
  }, [filteredSections]);

  if (loading) {
    return (
      <div style={{ padding: "40px", textAlign: "center", color: "#64748b" }}>
        <p>در حال بارگذاری اطلاعات دسترسی‌ها و کاربران...</p>
      </div>
    );
  }

  return (
    <div dir="rtl" style={{ maxWidth: "1280px", margin: "0 auto", padding: "10px 0 40px" }}>
      <div className="admin-page-heading admin-users-heading">
        <div>
          <h1>مدیریت کاربران و دسترسی‌ها</h1>
          <p>مدیریت مدیران، نقش‌ها و دسترسی هر بخش از پنل</p>
        </div>
        <button type="button" onClick={() => setShowCreateModal(true)} className="admin-button">
          <UserPlus size={16} />
          <span>افزودن مدیر</span>
        </button>
      </div>

      {message && (
        <div
          style={{
            padding: "14px 18px",
            borderRadius: "14px",
            marginBottom: "20px",
            fontSize: "13.5px",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            background: message.type === "success" ? "#ecfdf5" : "#fef2f2",
            border: `1px solid ${message.type === "success" ? "#a7f3d0" : "#fecaca"}`,
            color: message.type === "success" ? "#065f46" : "#991b1b",
          }}
        >
          {message.type === "success" ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
          <span>{message.text}</span>
        </div>
      )}

      {/* Mobile Tab Switcher */}
      <div className="admin-mobile-tab-bar" style={{ display: "none", marginBottom: "16px", gap: "8px" }}>
        <button
          type="button"
          onClick={() => setMobileTab("users")}
          style={{
            flex: 1,
            padding: "10px 14px",
            borderRadius: "10px",
            border: mobileTab === "users" ? "2px solid #2563eb" : "1px solid #cbd5e1",
            background: mobileTab === "users" ? "#eff6ff" : "#ffffff",
            color: mobileTab === "users" ? "#1d4ed8" : "#475569",
            fontWeight: 700,
            fontSize: "13px",
            cursor: "pointer",
          }}
        >
          فهرست مدیران ({users.length})
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("matrix")}
          style={{
            flex: 1,
            padding: "10px 14px",
            borderRadius: "10px",
            border: mobileTab === "matrix" ? "2px solid #2563eb" : "1px solid #cbd5e1",
            background: mobileTab === "matrix" ? "#eff6ff" : "#ffffff",
            color: mobileTab === "matrix" ? "#1d4ed8" : "#475569",
            fontWeight: 700,
            fontSize: "13px",
            cursor: "pointer",
          }}
        >
          ماتریس دسترسی {selectedUser ? `(${selectedUser.displayName})` : ""}
        </button>
      </div>

      {/* Main Split Grid */}
      <div className="admin-users-split-grid">
        {/* Left Column: User Roster */}
        <div
          className={`admin-users-col-roster ${mobileTab !== "users" ? "hide-on-mobile" : ""}`}
          style={{
            background: "#ffffff",
            borderRadius: "18px",
            border: "1px solid #e2e8f0",
            overflow: "hidden",
            boxShadow: "0 4px 12px rgba(15, 23, 42, 0.03)",
          }}
        >
          <div
            style={{
              padding: "16px 18px",
              borderBottom: "1px solid #f1f5f9",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Users size={18} style={{ color: "#2563eb" }} />
              <strong style={{ fontSize: "14px", color: "#0f172a" }}>فهرست مدیران ({users.length})</strong>
            </div>
          </div>

          <div style={{ display: "grid", gap: "2px", padding: "8px" }}>
            {users.map((u) => {
              const isSelected = selectedUser?.id === u.id;
              return (
                <div
                  key={u.id}
                  onClick={() => handleSelectUser(u)}
                  style={{
                    padding: "12px 14px",
                    borderRadius: "12px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    background: isSelected ? "#eff6ff" : "transparent",
                    border: `1px solid ${isSelected ? "#bfdbfe" : "transparent"}`,
                    transition: "all 0.15s ease",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div
                      style={{
                        width: "36px",
                        height: "36px",
                        borderRadius: "10px",
                        background: u.isMainAdmin ? "#fef3c7" : "#f1f5f9",
                        color: u.isMainAdmin ? "#d97706" : "#475569",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 800,
                        fontSize: "14px",
                      }}
                    >
                      {u.displayName.slice(0, 1)}
                    </div>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <span style={{ fontSize: "13.5px", fontWeight: 700, color: "#0f172a" }}>
                          {u.displayName}
                        </span>
                        {u.isMainAdmin && (
                          <span
                            style={{
                              fontSize: "10px",
                              padding: "2px 6px",
                              borderRadius: "6px",
                              background: "#fef3c7",
                              color: "#b45309",
                              fontWeight: 700,
                            }}
                          >
                            مالک اصلی
                          </span>
                        )}
                      </div>
                      <span style={{ fontSize: "11.5px", color: "#64748b" }}>@{u.username}</span>
                    </div>
                  </div>

                  {!u.isMainAdmin && (
                    <button
                      type="button"
                      title="حذف کاربر"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteUser(u);
                      }}
                      style={{
                        border: "none",
                        background: "transparent",
                        color: "#94a3b8",
                        cursor: "pointer",
                        padding: "6px",
                        borderRadius: "8px",
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Cloudflare-Style Access Matrix */}
        {selectedUser ? (
          <div
            className={`admin-users-col-matrix ${mobileTab !== "matrix" ? "hide-on-mobile" : ""}`}
            style={{
              background: "#ffffff",
              borderRadius: "18px",
              border: "1px solid #e2e8f0",
              padding: "24px",
              boxShadow: "0 4px 12px rgba(15, 23, 42, 0.03)",
            }}
          >
            {/* Mobile Back Button */}
            <div className="admin-mobile-back-row" style={{ display: "none", marginBottom: "14px" }}>
              <button
                type="button"
                onClick={() => setMobileTab("users")}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "8px 14px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#334155",
                  fontSize: "12.5px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                ← بازگشت به فهرست مدیران
              </button>
            </div>

            {/* User Profile Header */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "16px",
                paddingBottom: "20px",
                borderBottom: "1px solid #f1f5f9",
                marginBottom: "20px",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <h2 style={{ fontSize: "17px", fontWeight: 800, margin: 0, color: "#0f172a" }}>
                    سیاست‌های دسترسی برای {selectedUser.displayName}
                  </h2>
                  <span
                    style={{
                      fontSize: "11.5px",
                      padding: "3px 9px",
                      borderRadius: "8px",
                      background: selectedUser.isMainAdmin ? "#fef3c7" : "#f1f5f9",
                      color: selectedUser.isMainAdmin ? "#b45309" : "#475569",
                      fontWeight: 700,
                    }}
                  >
                    {selectedUser.isMainAdmin ? "دسترسی نامحدود مالک سامانه" : "مدیر بخش (همکار)"}
                  </span>
                </div>
                <p style={{ fontSize: "12.5px", color: "#64748b", margin: "4px 0 0" }}>
                  نام کاربری: <b>{selectedUser.username}</b> · تاریخ ثبت:{" "}
                  {new Date(selectedUser.createdAt).toLocaleDateString("fa-IR")}
                </p>
              </div>

              {!selectedUser.isMainAdmin && (
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <button
                    type="button"
                    onClick={() => handleBulkAction(true)}
                    style={{
                      padding: "7px 13px",
                      borderRadius: "9px",
                      border: "1px solid #cbd5e1",
                      background: "#f8fafc",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                      color: "#334155",
                    }}
                  >
                    فعال‌سازی همه (true)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBulkAction(false)}
                    style={{
                      padding: "7px 13px",
                      borderRadius: "9px",
                      border: "1px solid #cbd5e1",
                      background: "#f8fafc",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                      color: "#ef4444",
                    }}
                  >
                    مسدودسازی همه (false)
                  </button>
                  <button
                    type="button"
                    onClick={handleSavePermissions}
                    disabled={saving}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "7px",
                      padding: "8px 16px",
                      borderRadius: "10px",
                      border: "none",
                      background: "#10b981",
                      color: "#ffffff",
                      fontSize: "13px",
                      fontWeight: 700,
                      cursor: saving ? "not-allowed" : "pointer",
                      boxShadow: "0 2px 8px rgba(16, 185, 129, 0.3)",
                    }}
                  >
                    <Save size={16} />
                    <span>{saving ? "در حال ذخیره..." : "ذخیره تغییرات"}</span>
                  </button>
                </div>
              )}
            </div>

            {selectedUser.isMainAdmin ? (
              <div
                style={{
                  padding: "20px",
                  borderRadius: "14px",
                  background: "#fffbeb",
                  border: "1px solid #fde68a",
                  color: "#92400e",
                  fontSize: "13px",
                  lineHeight: "1.8",
                }}
              >
                <strong>حساب کاربری روت (مدیر کل):</strong> این حساب دارای مجوز کامل و نامحدود در تمام ۲۰ بخش پنل
                مدیریت است و دسترسی‌های آن به دلایل امنیتی غیرقابل مسدودسازی می‌باشد. تنها مدیر کل سامانه توانایی ایجاد،
                ویرایش و حذف سایر کاربران را دارد.
              </div>
            ) : (
              <>
                {/* Search / Filter box */}
                <div style={{ marginBottom: "18px", position: "relative" }}>
                  <input
                    type="text"
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    placeholder="جستجو در بخش‌های پنل مدیریت..."
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "10px 38px 10px 14px",
                      borderRadius: "10px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      outline: "none",
                    }}
                  />
                  <Search
                    size={16}
                    style={{
                      position: "absolute",
                      right: "12px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      color: "#94a3b8",
                    }}
                  />
                </div>

                {/* Cloudflare Policy Table Grouped */}
                <div style={{ display: "grid", gap: "20px" }}>
                  {Object.entries(sectionsByGroup).map(([groupName, groupSections]) => (
                    <div key={groupName}>
                      <div
                        style={{
                          fontSize: "12px",
                          fontWeight: 700,
                          color: "#64748b",
                          padding: "6px 0",
                          borderBottom: "1px solid #e2e8f0",
                          marginBottom: "10px",
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                        }}
                      >
                        <Layers size={14} />
                        <span>دسته: {groupName}</span>
                      </div>

                      <div style={{ display: "grid", gap: "8px" }}>
                        {groupSections.map((sec) => {
                          const isAllowed = localPermissions[sec.key] === true;
                          return (
                            <div
                              key={sec.key}
                              className="admin-policy-item"
                              style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                padding: "12px 16px",
                                flexWrap: "wrap",
                                gap: "10px",
                                borderRadius: "12px",
                                border: `1px solid ${isAllowed ? "#d1fae5" : "#f1f5f9"}`,
                                background: isAllowed ? "#f0fdf4" : "#f8fafc",
                                transition: "all 0.15s ease",
                              }}
                            >
                              <div>
                                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                  <strong style={{ fontSize: "13.5px", color: isAllowed ? "#065f46" : "#475569" }}>
                                    {sec.title}
                                  </strong>
                                  <code
                                    style={{
                                      fontSize: "11px",
                                      background: isAllowed ? "#dcfce7" : "#e2e8f0",
                                      color: isAllowed ? "#166534" : "#64748b",
                                      padding: "2px 6px",
                                      borderRadius: "6px",
                                    }}
                                  >
                                    {sec.path}
                                  </code>
                                </div>
                                <p style={{ fontSize: "12px", color: "#64748b", margin: "3px 0 0" }}>
                                  {sec.description}
                                </p>
                              </div>

                              {/* Cloudflare Style Switch */}
                              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                                <span
                                  style={{
                                    fontSize: "12px",
                                    fontWeight: 700,
                                    color: isAllowed ? "#059669" : "#dc2626",
                                    minWidth: "75px",
                                    textAlign: "left",
                                  }}
                                >
                                  {isAllowed ? "مجاز (true)" : "مسدود (false)"}
                                </span>

                                <button
                                  type="button"
                                  onClick={() => handleToggleSection(sec.key)}
                                  role="switch"
                                  aria-checked={isAllowed}
                                  style={{
                                    width: "48px",
                                    height: "26px",
                                    borderRadius: "999px",
                                    border: "none",
                                    background: isAllowed ? "#10b981" : "#cbd5e1",
                                    position: "relative",
                                    cursor: "pointer",
                                    padding: "2px",
                                    transition: "background-color 0.2s ease",
                                    boxShadow: isAllowed
                                      ? "0 2px 6px rgba(16, 185, 129, 0.4)"
                                      : "inset 0 1px 2px rgba(0,0,0,0.1)",
                                  }}
                                >
                                  <div
                                    style={{
                                      width: "22px",
                                      height: "22px",
                                      borderRadius: "50%",
                                      background: "#ffffff",
                                      position: "absolute",
                                      top: "2px",
                                      right: isAllowed ? "2px" : "24px",
                                      transition: "right 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
                                      boxShadow: "0 1px 3px rgba(0, 0, 0, 0.25)",
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      fontSize: "10px",
                                      color: isAllowed ? "#059669" : "#94a3b8",
                                    }}
                                  >
                                    {isAllowed ? <Check size={13} /> : <X size={13} />}
                                  </div>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        ) : (
          <div
            style={{
              padding: "40px",
              textAlign: "center",
              background: "#ffffff",
              borderRadius: "18px",
              border: "1px solid #e2e8f0",
              color: "#94a3b8",
            }}
          >
            یک کاربر را از فهرست سمت راست انتخاب کنید.
          </div>
        )}
      </div>

      {/* Modal: Add New Admin User */}
      {showCreateModal && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            zIndex: 9999,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "20px",
              maxWidth: "460px",
              width: "100%",
              padding: "28px",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "20px",
              }}
            >
              <h3 style={{ fontSize: "16px", fontWeight: 800, margin: 0, color: "#0f172a" }}>
                افزودن کاربر مدیر جدید
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                style={{
                  border: "none",
                  background: "transparent",
                  color: "#94a3b8",
                  cursor: "pointer",
                  padding: "4px",
                }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateUser} style={{ display: "grid", gap: "16px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: 700, marginBottom: "6px" }}>
                  نام و نام خانوادگی / عنوان
                </label>
                <input
                  type="text"
                  value={newDisplayName}
                  onChange={(e) => setNewDisplayName(e.target.value)}
                  placeholder="مثال: علی رضایی (مدیر سفارشات)"
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "10px 14px",
                    borderRadius: "10px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: 700, marginBottom: "6px" }}>
                  نام کاربری (جهت لاگین) *
                </label>
                <input
                  type="text"
                  required
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="مثال: operator1"
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "10px 14px",
                    borderRadius: "10px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: 700, marginBottom: "6px" }}>
                  کلمه عبور *
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="حداقل ۶ کاراکتر"
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "10px 14px",
                    borderRadius: "10px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                  }}
                />
              </div>

              <div
                style={{
                  background: "#eff6ff",
                  padding: "12px",
                  borderRadius: "10px",
                  fontSize: "12px",
                  color: "#1e40af",
                }}
              >
                کاربر جدید با دسترسی پایه پیشخوان ایجاد می‌شود. پس از ساخت، می‌توانید دسترسی به سایر بخش‌ها را از طریق
                ماتریس کلودفلر فعال نمایید.
              </div>

              <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
                <button
                  type="submit"
                  disabled={creating}
                  style={{
                    flex: 1,
                    padding: "11px",
                    borderRadius: "10px",
                    border: "none",
                    background: "#2563eb",
                    color: "#ffffff",
                    fontWeight: 700,
                    fontSize: "13px",
                    cursor: creating ? "not-allowed" : "pointer",
                  }}
                >
                  {creating ? "در حال ایجاد..." : "ایجاد کاربر"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  style={{
                    padding: "11px 18px",
                    borderRadius: "10px",
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#475569",
                    fontWeight: 600,
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
