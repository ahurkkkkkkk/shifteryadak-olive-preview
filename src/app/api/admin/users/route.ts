// Author: @mabae / ahura
import { NextResponse } from "next/server";
import {
  verifyAdminToken,
  getAdminUsers,
  saveAdminUsers,
  hashPassword,
  ALL_ADMIN_SECTIONS,
  type AdminUser,
} from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

function extractSession(req: Request) {
  const cookie = (req.headers.get("cookie") || "")
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("shifter_admin_session="));
  const token = cookie ? decodeURIComponent(cookie.slice("shifter_admin_session=".length)) : null;
  if (!token) return null;
  return verifyAdminToken(token);
}

// GET: List all admin users (Main Admin only)
export async function GET(req: Request) {
  const session = extractSession(req);
  if (!session) {
    return NextResponse.json({ ok: false, message: "احراز هویت نشده‌اید." }, { status: 401 });
  }

  if (!session.isMainAdmin && session.role !== "super_admin") {
    return NextResponse.json(
      { ok: false, message: "دسترسی غیرمجاز: تنها مدیر کل سامانه مجاز به مدیریت کاربران است." },
      { status: 403 }
    );
  }

  const users = getAdminUsers();
  const safeUsers = users.map((u) => ({
    id: u.id,
    username: u.username,
    displayName: u.displayName,
    role: u.role,
    isMainAdmin: u.isMainAdmin,
    permissions: u.permissions || {},
    createdAt: u.createdAt,
    lastLogin: u.lastLogin,
    isActive: u.isActive,
  }));

  return NextResponse.json({
    ok: true,
    users: safeUsers,
    sections: ALL_ADMIN_SECTIONS,
  });
}

// POST: Create a new user (Main Admin only)
export async function POST(req: Request) {
  const session = extractSession(req);
  if (!session) {
    return NextResponse.json({ ok: false, message: "احراز هویت نشده‌اید." }, { status: 401 });
  }

  if (!session.isMainAdmin && session.role !== "super_admin") {
    return NextResponse.json(
      { ok: false, message: "دسترسی غیرمجاز: تنها مدیر کل سامانه مجاز به ایجاد کاربر جدید است." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const username = String(body.username || "").trim().toLowerCase();
    const displayName = String(body.displayName || "").trim() || username;
    const password = String(body.password || "").trim();
    const permissionsInput = body.permissions || {};

    if (!username || !password) {
      return NextResponse.json(
        { ok: false, message: "نام کاربری و رمز عبور الزامی هستند." },
        { status: 400 }
      );
    }

    if (username.length < 3) {
      return NextResponse.json(
        { ok: false, message: "نام کاربری باید حداقل ۳ کاراکتر باشد." },
        { status: 400 }
      );
    }

    const users = getAdminUsers();
    if (users.some((u) => u.username.toLowerCase() === username)) {
      return NextResponse.json(
        { ok: false, message: "این نام کاربری قبلاً ثبت شده است." },
        { status: 409 }
      );
    }

    // Build permissions map ensuring all sections exist
    const finalPermissions: Record<string, boolean> = {};
    for (const sec of ALL_ADMIN_SECTIONS) {
      finalPermissions[sec.key] = Boolean(permissionsInput[sec.key] === true);
    }

    const { hash, salt } = hashPassword(password);
    const newUser: AdminUser = {
      id: `usr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      username,
      displayName,
      role: "sub_admin",
      isMainAdmin: false,
      passwordHash: hash,
      salt,
      permissions: finalPermissions,
      createdAt: new Date().toISOString(),
      lastLogin: null,
      isActive: true,
    };

    users.push(newUser);
    const saved = saveAdminUsers(users);

    if (!saved) {
      return NextResponse.json(
        { ok: false, message: "خطا در ذخیره‌سازی اطلاعات کاربر روی سرور." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: `کاربر ${displayName} با موفقیت ایجاد گردید.`,
      user: {
        id: newUser.id,
        username: newUser.username,
        displayName: newUser.displayName,
        role: newUser.role,
        isMainAdmin: newUser.isMainAdmin,
        permissions: newUser.permissions,
        createdAt: newUser.createdAt,
        lastLogin: null,
        isActive: newUser.isActive,
      },
    });
  } catch (err) {
    console.error("Create user error:", err);
    return NextResponse.json({ ok: false, message: "خطای داخلی سرور در ایجاد کاربر." }, { status: 500 });
  }
}
