// Author: @mabae / ahura
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const HEADERS = {
  "Cache-Control": "no-store, private",
  "X-Robots-Tag": "noindex, nofollow",
};

// Readiness probe consumed by the local watchdog. It must be fast and must not
// raise false alarms: the Rust API cannot start without Postgres, so a live API
// implies a working DB. Previously this route depended solely on the slow
// deep-health endpoint with no timeout, so a transient blip reported
// database:false and the watchdog restarted the API in a feedback loop.
export async function GET() {
  const apiUrl = process.env.SHIFTERY_LOCAL_API_URL ?? "http://127.0.0.1:8787";

  // 1) Fast liveness probe with a short timeout and one retry.
  let apiAlive = false;
  for (let attempt = 0; attempt < 2 && !apiAlive; attempt++) {
    try {
      const res = await fetch(`${apiUrl}/healthz`, {
        cache: "no-store",
        signal: AbortSignal.timeout(2500),
      });
      apiAlive = res.ok;
    } catch {
      apiAlive = false;
    }
    if (!apiAlive && attempt === 0) await new Promise((r) => setTimeout(r, 400));
  }

  if (!apiAlive) {
    return NextResponse.json({ healthy: false, database: false }, { status: 503, headers: HEADERS });
  }

  // 2) API is alive. Only an explicit postgres.connected===false from the deep
  //    probe flags the database; a slow or unreachable deep probe must NOT cause
  //    a false restart.
  let databaseOk = true;
  try {
    const res = await fetch(`${apiUrl}/api/v1/admin/health/deep`, {
      cache: "no-store",
      signal: AbortSignal.timeout(2000),
    });
    if (res.ok) {
      const body = (await res.json()) as { postgres?: { connected?: boolean } };
      if (body?.postgres?.connected === false) databaseOk = false;
    }
  } catch {
    // Deep probe unavailable while the API is alive: keep databaseOk=true.
  }

  return NextResponse.json(
    { healthy: databaseOk, database: databaseOk },
    { status: databaseOk ? 200 : 503, headers: HEADERS },
  );
}