// Author: @mabae / ahura
import { listAllCategories } from "@/lib/catalog";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(): Promise<Response> {
  const items = await listAllCategories();
  return Response.json({ items }, { status: 200, headers: NO_STORE });
}
