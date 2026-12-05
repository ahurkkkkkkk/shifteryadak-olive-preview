// Author: @mabae / ahura
const SESSION_COOKIE = "__Host-shifter_session";
const MAX_SESSION_AGE_SECONDS = 60 * 60 * 24 * 30;
const TOKEN_PATTERN = /^[A-Za-z0-9._~+/-]+=*$/;

function tokenFromRecord(record: Record<string, unknown> | undefined): string | null {
  if (!record) return null;
  for (const key of ["token", "accessToken", "access_token", "sessionToken", "session_token", "authToken", "auth_token"]) {
    const value = record[key];
    if (typeof value === "string" && value.length <= 4096 && TOKEN_PATTERN.test(value)) return value;
  }
  return null;
}

export function extractSessionToken(payload: unknown): string | null {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return null;
  const root = payload as Record<string, unknown>;
  for (const key of ["session", "auth", "bearer", "bearerToken", "bearer_token", "jwt", "accessJwt", "access_jwt"]) {
    const value = root[key];
    if (typeof value === "string" && value.length <= 4096 && TOKEN_PATTERN.test(value)) return value;
  }
  const nested = [root.session, root.auth, root.data];
  const candidates = [root, ...nested.filter((item): item is Record<string, unknown> =>
    Boolean(item) && typeof item === "object" && !Array.isArray(item),
  )];
  for (const item of nested) {
    if (item && typeof item === "object" && !Array.isArray(item)) {
      const record = item as Record<string, unknown>;
      for (const key of ["session", "auth"]) {
        const child = record[key];
        if (child && typeof child === "object" && !Array.isArray(child)) {
          candidates.push(child as Record<string, unknown>);
        }
      }
    }
  }
  for (const candidate of candidates) {
    const token = tokenFromRecord(candidate);
    if (token) return token;
  }
  return null;
}

export function stripSessionTokens(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripSessionTokens);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .filter(([key]) => !/^(?:token|access_?token|session_?token|auth_?token)$/i.test(key))
      .map(([key, child]) => [key, stripSessionTokens(child)]),
  );
}

export function getSessionToken(request: Request): string | null {
  const cookieHeader = request.headers.get("cookie") ?? "";
  for (const part of cookieHeader.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0 || part.slice(0, separator).trim() !== SESSION_COOKIE) continue;
    try {
      const token = decodeURIComponent(part.slice(separator + 1).trim());
      return token.length <= 4096 && TOKEN_PATTERN.test(token) ? token : null;
    } catch {
      return null;
    }
  }
  return null;
}

export function sessionAuthorization(request: Request): Record<string, string> {
  const token = getSessionToken(request);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function sessionCookie(token: string): string {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${MAX_SESSION_AGE_SECONDS}`;
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}
