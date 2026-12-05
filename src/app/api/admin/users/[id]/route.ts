// Author: @mabae / ahura
import { NextResponse } from "next/server";
import {
  verifyAdminToken,
  getAdminUsers,
  saveAdminUsers,
  hashPassword,
  ALL_ADMIN_SECTIONS,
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

// PATCH: Update user permissions, profile, or password (Main Admin only)
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = extractSession(req);
  if (!session) {
    return NextResponse.json({ ok: false, message: "احراز هویت نشده‌اید." }, { status: 401 });
  }

  if (!session.isMainAdmin && session.role !== "super_admin") {
    return NextResponse.json(
      { ok: false, message: "دسترسی غیرمجاز: تنها مدیر کل سامانه مجاز به ویرایش دسترسی‌ها است." },
      { status: 403 }
    );
  }

  const { id } = await params;
  const users = getAdminUsers();
  const targetUser = users.find((u) => u.id === id);

  if (!targetUser) {
    return NextResponse.json({ ok: false, message: "کاربر موردنظر یافت نشد." }, { status: 404 });
  }

  try {
    const body = await req.json().catch(() => ({}));

    // Update Display Name
    if (typeof body.displayName === "string" && body.displayName.trim()) {
      targetUser.displayName = body.displayName.trim();
    }

    // Update Password if provided
    if (typeof body.password === "string" && body.password.trim()) {
      const { hash, salt } = hashPassword(body.password.trim());
      targetUser.passwordHash = hash;
      targetUser.salt = salt;
    }

    // Update Active Status
    if (typeof body.isActive === "boolean") {
      if (targetUser.isMainAdmin && !body.isActive) {
        return NextResponse.json(
          { ok: false, message: "امکان غیرفعال‌سازی حساب مدیر کل وجود ندارد." },
          { status: 400 }
        );
      }
      targetUser.isActive = body.isActive;
    }

    // Update Permissions (Cloudflare True/False Matrix)
    if (body.permissions && typeof body.permissions === "object") {
      if (targetUser.isMainAdmin) {
        // Main Admin retains all true
        for (const sec of ALL_ADMIN_SECTIONS) {
          targetUser.permissions[sec.key] = true;
        }
      } else {
        const nextPerms: Record<string, boolean> = { ...(targetUser.permissions || {}) };
        for (const sec of ALL_ADMIN_SECTIONS) {
          if (sec.key in body.permissions) {
            nextPerms[sec.key] = Boolean(body.permissions[sec.key] === true);
          }
        }
        targetUser.permissions = nextPerms;
      }
    }

    const saved = saveAdminUsers(users);
    if (!saved) {
      return NextResponse.json({ ok: false, message: "خطا در ذخیره تغییرات روی دیسک." }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      message: `دسترسی‌های کاربر ${targetUser.displayName} با موفقیت به‌روزرسانی شد.`,
      user: {
        id: targetUser.id,
        username: targetUser.username,
        displayName: targetUser.displayName,
        role: targetUser.role,
        isMainAdmin: targetUser.isMainAdmin,
        permissions: targetUser.permissions,
        createdAt: targetUser.createdAt,
        lastLogin: targetUser.lastLogin,
        isActive: targetUser.isActive,
      },
    });
  } catch (err) {
    console.error("Update user error:", err);
    return NextResponse.json({ ok: false, message: "خطای سرور در ویرایش کاربر." }, { status: 500 });
  }
}

// DELETE: Delete a sub-admin (Main Admin only)
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = extractSession(req);
  if (!session) {
    return NextResponse.json({ ok: false, message: "احراز هویت نشده‌اید." }, { status: 401 });
  }

  if (!session.isMainAdmin && session.role !== "super_admin") {
    return NextResponse.json(
      { ok: false, message: "دسترسی غیرمجاز: تنها مدیر کل سامانه مجاز به حذف کاربر است." },
      { status: 403 }
    );
  }

  const { id } = await params;
  const users = getAdminUsers();
  const index = users.findIndex((u) => u.id === id);

  if (index === -1) {
    return NextResponse.json({ ok: false, message: "کاربر موردنظر یافت نشد." }, { status: 404 });
  }

  const target = users[index];
  if (target.isMainAdmin || target.username === "root") {
    return NextResponse.json(
      { ok: false, message: "امکان حذف حساب کاربری مدیر کل سامانه (Root) وجود ندارد." },
      { status: 400 }
    );
  }

  users.splice(index, 1);
  saveAdminUsers(users);

  return NextResponse.json({
    ok: true,
    message: `کاربر ${target.displayName} با موفقیت حذف گردید.`,
  });
}
