// Author: @mabae / ahura
import { NextResponse } from "next/server";
import { verifyAdminToken, ALL_ADMIN_SECTIONS } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

function extractCookieToken(req: Request): string | null {
  const cookieHeader = req.headers.get("cookie") || "";
  const cookie = cookieHeader.split(";").map((part) => part.trim()).find((part) => part.startsWith("shifter_admin_session="));
  if (cookie) return decodeURIComponent(cookie.slice("shifter_admin_session=".length));
  return null;
}

export async function GET(req: Request) {
  const token = extractCookieToken(req);
  if (!token) {
    return NextResponse.json({ ok: false, message: "توکن امنیتی یافت نشد." }, { status: 401 });
  }

  const session = verifyAdminToken(token);
  if (!session) {
    return NextResponse.json({ ok: false, message: "توکن نامعتبر است یا منقضی شده است." }, { status: 401 });
  }

  return NextResponse.json({
    ok: true,
    user: {
      id: session.userId,
      username: session.username,
      displayName: session.displayName,
      role: session.role,
      isMainAdmin: session.isMainAdmin,
      permissions: session.permissions,
    },
    sections: ALL_ADMIN_SECTIONS,
  });
}

export async function POST(req: Request) {
  const token = extractCookieToken(req);

  if (!token) {
    return NextResponse.json({ ok: false, message: "توکن امنیتی یافت نشد." }, { status: 401 });
  }

  const session = verifyAdminToken(token);
  if (!session) {
    return NextResponse.json({ ok: false, message: "توکن نامعتبر است یا منقضی شده است." }, { status: 401 });
  }

  return NextResponse.json({
    ok: true,
    user: {
      id: session.userId,
      username: session.username,
      displayName: session.displayName,
      role: session.role,
      isMainAdmin: session.isMainAdmin,
      permissions: session.permissions,
    },
    sections: ALL_ADMIN_SECTIONS,
  });
}
