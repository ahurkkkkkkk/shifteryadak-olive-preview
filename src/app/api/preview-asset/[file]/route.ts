// Author: @mabae / ahura
import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { externalizePreviewBase64Assets, getPreviewAsset } from "@/lib/preview-assets";

export const runtime = "nodejs";

let warmed = false;

async function ensureWarmed(): Promise<void> {
  if (warmed) return;
  try {
    const referencePath = path.resolve(process.cwd(), "../../outputs/shiftery-redesign.html");
    const raw = await readFile(referencePath, "utf8");
    externalizePreviewBase64Assets(raw);
    warmed = true;
  } catch {
    // Will warm on next /storefront-preview call if path differs in dev
  }
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ file: string }> },
): Promise<NextResponse> {
  const { file } = await context.params;
  const safeName = file.replace(/[^a-zA-Z0-9._-]/g, "");
  let asset = getPreviewAsset(safeName);
  if (!asset) {
    await ensureWarmed();
    asset = getPreviewAsset(safeName);
  }
  if (!asset) {
    return new NextResponse("Not Found", {
      status: 404,
      headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
    });
  }

  return new NextResponse(Buffer.from(asset.bytes), {
    status: 200,
    headers: {
      "Content-Type": asset.contentType,
      "Content-Length": String(asset.bytes.byteLength),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
