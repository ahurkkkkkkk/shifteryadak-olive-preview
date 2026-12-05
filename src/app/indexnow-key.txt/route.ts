// Author: @mabae / ahura
import { NextResponse } from "next/server";

export async function GET() {
  const key =
    process.env.SHIFTERY_INDEXNOW_KEY && process.env.SHIFTERY_INDEXNOW_KEY.length >= 8
      ? process.env.SHIFTERY_INDEXNOW_KEY
      : "shifteryadak8f92e4b1c7d349a0b5e1";

  return new NextResponse(key, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
