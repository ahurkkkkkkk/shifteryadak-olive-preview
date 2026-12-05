// Author: @mabae / ahura
import fs from "fs";
import path from "path";
import crypto from "crypto";
import {
  ALL_ADMIN_SECTIONS,
  type AdminRole,
  type AdminSectionMeta,
  type AdminUser,
  type AdminTokenPayload,
} from "./admin-shared";

export { ALL_ADMIN_SECTIONS };
export type { AdminRole, AdminSectionMeta, AdminUser, AdminTokenPayload };

function getAdminDataDir(): string {
  const configuredDir = process.env.SHIFTERY_ADMIN_DATA_DIR?.trim();
  if (configuredDir) return path.resolve(configuredDir);
  if (process.env.NODE_ENV === "production") {
    throw new Error("SHIFTERY_ADMIN_DATA_DIR must point to persistent admin storage in production");
  }
  return path.resolve(process.cwd(), "live-data");
}

// AES-256 key management. Production never falls back to a source-coded key.
function getAesKey(): Buffer {
  const envKey = process.env.ADMIN_AES256_KEY;
  if (envKey) {
    if (!/^[0-9a-f]{64}$/i.test(envKey)) {
      throw new Error("ADMIN_AES256_KEY must be exactly 32 bytes encoded as 64 hex characters");
    }
    return Buffer.from(envKey, "hex");
  }

  const dir = getAdminDataDir();
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const keyFile = path.join(dir, "admin-secret.key");
  if (!fs.existsSync(keyFile)) {
    const newHex = crypto.randomBytes(32).toString("hex");
    try {
      fs.writeFileSync(keyFile, newHex, { encoding: "utf8", mode: 0o600, flag: "wx" });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    }
  }
  const hex = fs.readFileSync(keyFile, "utf8").trim();
  if (!/^[0-9a-f]{64}$/i.test(hex)) throw new Error("Persistent admin encryption key is malformed");
  fs.chmodSync(keyFile, 0o600);
  return Buffer.from(hex, "hex");
}

/**
 * Encrypt a string using AES-256-GCM
 * Output format: iv:authTag:ciphertext (all hex encoded)
 */
export function encryptAes256Gcm(plaintext: string): string {
  const key = getAesKey();
  const iv = crypto.randomBytes(12); // 96-bit IV for GCM
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  
  let ciphertext = cipher.update(plaintext, "utf8", "hex");
  ciphertext += cipher.final("hex");
  const authTag = cipher.getAuthTag().toString("hex");

  return `${iv.toString("hex")}:${authTag}:${ciphertext}`;
}

/**
 * Decrypt a string using AES-256-GCM
 */
export function decryptAes256Gcm(encryptedPackage: string): string | null {
  try {
    const parts = encryptedPackage.split(":");
    if (parts.length !== 3) return null;

    const [ivHex, authTagHex, ciphertextHex] = parts;
    const key = getAesKey();
    const iv = Buffer.from(ivHex, "hex");
    const authTag = Buffer.from(authTagHex, "hex");

    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(ciphertextHex, "hex", "utf8");
    decrypted += decipher.final("utf8");
    return decrypted;
  } catch {
    return null;
  }
}

/**
 * Hash password using PBKDF2 with SHA-256 and unique salt
 */
export function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString("hex");
  const hash = crypto.pbkdf2Sync(password, salt, 100_000, 32, "sha256").toString("hex");
  return { hash, salt };
}

/**
 * Verify password against stored PBKDF2 hash using constant-time comparison
 */
export function verifyPassword(password: string, storedHash: string, salt: string): boolean {
  try {
    const computedHash = crypto.pbkdf2Sync(password, salt, 100_000, 32, "sha256").toString("hex");
    const a = Buffer.from(computedHash, "hex");
    const b = Buffer.from(storedHash, "hex");
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

function getUsersFilePath(): string {
  return path.join(getAdminDataDir(), "admin-users.json");
}

function buildDefaultPermissions(isRoot: boolean): Record<string, boolean> {
  const perms: Record<string, boolean> = {};
  for (const s of ALL_ADMIN_SECTIONS) {
    // Root has all true, new sub-admins default to false except dashboard
    perms[s.key] = isRoot ? true : s.key === "dashboard";
  }
  return perms;
}

/**
 * Load admin users from the configured persistent store. Missing/corrupt stores fail closed.
 */
export function getAdminUsers(): AdminUser[] {
  const filePath = getUsersFilePath();
  const data = JSON.parse(fs.readFileSync(filePath, "utf8"));
  if (!Array.isArray(data) || data.some((user) => !user || typeof user.username !== "string" || typeof user.passwordHash !== "string" || typeof user.salt !== "string")) {
    throw new Error("Persistent admin user store is malformed");
  }
  return data as AdminUser[];
}

export function saveAdminUsers(users: AdminUser[]): boolean {
  try {
    const filePath = getUsersFilePath();
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tempPath = `${filePath}.${process.pid}.${crypto.randomBytes(6).toString("hex")}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(users, null, 2), { encoding: "utf8", mode: 0o600, flag: "wx" });
    fs.renameSync(tempPath, filePath);
    fs.chmodSync(filePath, 0o600);
    return true;
  } catch (err) {
    console.error("Failed to save admin users:", err);
    return false;
  }
}

/**
 * Authenticate only the exact username/password stored in the persistent admin store.
 */
export function authenticateAdmin(usernameInput: string, passwordInput: string): AdminUser | null {
  const users = getAdminUsers();
  const trimmedUser = (usernameInput || "").trim().toLowerCase();

  const user = users.find((u) => {
    const uName = u.username.toLowerCase();
    return uName === trimmedUser;
  });

  if (!user || !user.isActive) {
    return null;
  }

  const isValid = verifyPassword(passwordInput, user.passwordHash, user.salt);
  if (!isValid) return null;

  // Update last login
  user.lastLogin = new Date().toISOString();
  saveAdminUsers(users);

  return user;
}

/**
 * Create an AES-256-GCM session token with a bounded eight-hour lifetime.
 */
export function createAdminToken(user: AdminUser): string {
  const payload: AdminTokenPayload = {
    userId: user.id,
    username: user.username,
    displayName: user.displayName,
    role: user.role,
    isMainAdmin: user.isMainAdmin,
    permissions: user.isMainAdmin ? buildDefaultPermissions(true) : user.permissions,
    issuedAt: Date.now(),
    expiresAt: Date.now() + 8 * 60 * 60 * 1000,
  };

  return encryptAes256Gcm(JSON.stringify(payload));
}

/**
 * Verify AES-256 session token and hydrate with fresh permissions from storage
 */
export function verifyAdminToken(tokenString: string): AdminTokenPayload | null {
  if (!tokenString) return null;

  const decrypted = decryptAes256Gcm(tokenString);
  if (!decrypted) return null;

  try {
    const payload = JSON.parse(decrypted) as AdminTokenPayload;
    if (!payload || !payload.userId || !payload.username || !Number.isFinite(payload.expiresAt) || payload.expiresAt <= Date.now()) {
      return null;
    }

    // Refresh permissions from stored user to ensure real-time policy updates take effect immediately
    const users = getAdminUsers();
    const freshUser = users.find((u) => u.id === payload.userId);

    if (!freshUser || !freshUser.isActive) {
      return null;
    }

    return {
      userId: freshUser.id,
      username: freshUser.username,
      displayName: freshUser.displayName,
      role: freshUser.role,
      isMainAdmin: freshUser.isMainAdmin,
      permissions: freshUser.isMainAdmin ? buildDefaultPermissions(true) : freshUser.permissions,
      issuedAt: payload.issuedAt,
      expiresAt: payload.expiresAt,
    };
  } catch {
    return null;
  }
}

/**
 * Check if user has permission to access a section
 */
export function checkUserSectionAccess(user: AdminTokenPayload | AdminUser, sectionKeyOrPath: string): boolean {
  if (user.isMainAdmin || user.role === "super_admin") {
    return true;
  }

  // Normalizing input to key
  let targetKey = sectionKeyOrPath.replace(/^\/admin\/?/, "").split("/")[0] || "dashboard";
  if (targetKey === "" || targetKey === "admin") {
    targetKey = "dashboard";
  }

  // Section "users" is Main Admin ONLY
  if (targetKey === "users" || targetKey === "access-control") {
    return false;
  }

  // Map legacy/aliases
  if (targetKey === "pages") targetKey = "content";

  return Boolean(user.permissions && user.permissions[targetKey] === true);
}
