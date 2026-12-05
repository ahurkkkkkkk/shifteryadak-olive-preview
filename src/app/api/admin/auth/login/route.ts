// Author: @mabae / ahura
import { NextResponse } from "next/server";
import { authenticateAdmin, createAdminToken } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

const loginFailures = new Map<string, { count: number; windowStartedAt: number; blockedUntil: number }>();
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_FAILURES = 8;
const ADMIN_SESSION_SECONDS = 8 * 60 * 60;

function loginKey(req: Request, username: string): string {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  const real = req.headers.get("x-real-ip")?.trim();
  const address = real || forwarded || "unknown";
  return `${address}:${username.toLowerCase()}`;
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const username = String(body.username ?? "").trim();
    const password = String(body.password ?? "");

    if (!username || !password.trim()) {
      return NextResponse.json(
        { ok: false, message: "لطفاً نام کاربری و رمز عبور را وارد نمایید." },
        { status: 400 }
      );
    }

    const key = loginKey(req, username);
    const now = Date.now();
    const prior = loginFailures.get(key);
    if (prior?.blockedUntil && prior.blockedUntil > now) {
      return NextResponse.json({ ok: false, message: "تلاش‌های ورود زیاد بود. کمی بعد دوباره امتحان کنید." }, { status: 429 });
    }

    const user = authenticateAdmin(username, password);
    if (!user) {
      const current = prior && now - prior.windowStartedAt < LOGIN_WINDOW_MS
        ? prior
        : { count: 0, windowStartedAt: now, blockedUntil: 0 };
      current.count += 1;
      if (current.count >= LOGIN_MAX_FAILURES) current.blockedUntil = now + LOGIN_WINDOW_MS;
      loginFailures.set(key, current);
      return NextResponse.json(
        { ok: false, message: "نام کاربری یا رمز عبور اشتباه است، یا حساب کاربری غیرفعال می‌باشد." },
        { status: 401 }
      );
    }

    loginFailures.delete(key);

    const token = createAdminToken(user);

    const response = NextResponse.json({
      ok: true,
      message: "ورود موفقیت‌آمیز بود.",
      user: {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        role: user.role,
        isMainAdmin: user.isMainAdmin,
        permissions: user.permissions,
      },
    });
    response.cookies.set("shifter_admin_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: ADMIN_SESSION_SECONDS,
    });
    return response;
  } catch (error) {
    console.error("Admin login error:", error);
    return NextResponse.json(
      { ok: false, message: "خطای سیستمی در پردازش احراز هویت." },
      { status: 500 }
    );
  }
}
