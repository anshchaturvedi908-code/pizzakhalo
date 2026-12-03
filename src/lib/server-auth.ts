// ============================================================
// Pizza Khalo — Server-Only Admin Authentication & Rate Limiter
// Uses constant-time passcode checks, HMAC-SHA256 HttpOnly cookies,
// and IP sliding-window brute-force protection.
// ============================================================

import crypto from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "pk_admin_session";
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

interface GlobalSecurityState {
  sessionSecret?: string;
  rateLimits?: Map<string, { attempts: number; resetAt: number }>;
}

const globalForSecurity = globalThis as unknown as GlobalSecurityState;

function getSessionSecret(): string {
  if (process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.length >= 16) {
    return process.env.ADMIN_SESSION_SECRET;
  }
  if (!globalForSecurity.sessionSecret) {
    // Ephemeral CSPRNG fallback per server runtime when env var is omitted
    globalForSecurity.sessionSecret = crypto.randomBytes(32).toString("hex");
  }
  return globalForSecurity.sessionSecret;
}

export function getExpectedAdminPasscode(): string {
  return process.env.ADMIN_PASSCODE || "";
}

/**
 * Constant-time string verification to prevent timing side-channel attacks.
 * Fails closed when ADMIN_PASSCODE is not configured in environment variables.
 */
export function verifyPasscodeConstantTime(candidate: string): boolean {
  const expected = getExpectedAdminPasscode();
  if (!expected) {
    return false;
  }
  const a = Buffer.from(candidate, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) {
    // Perform a dummy equal-length check so response timing doesn't reveal length
    crypto.timingSafeEqual(b, b);
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

/**
 * Creates an HMAC-SHA256 signed session token containing expiration timestamp.
 */
export function createAdminSessionToken(): string {
  const exp = Date.now() + SESSION_TTL_MS;
  const nonce = crypto.randomBytes(16).toString("hex");
  const payload = `${exp}.${nonce}`;
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

/**
 * Verifies HMAC-SHA256 signature and expiration timestamp in constant time.
 */
export function verifyAdminSessionToken(token: string | undefined | null): boolean {
  if (!token || typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;

  const [expStr, nonce, sigHex] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Date.now() || !nonce) {
    return false;
  }

  const payload = `${expStr}.${nonce}`;
  const expectedSigHex = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("hex");

  const sigBuf = Buffer.from(sigHex, "hex");
  const expectedBuf = Buffer.from(expectedSigHex, "hex");
  if (sigBuf.length !== expectedBuf.length) return false;

  return crypto.timingSafeEqual(sigBuf, expectedBuf);
}

/**
 * Checks whether the current HTTP request carries a valid Admin session cookie.
 */
export async function isAdminAuthenticatedRequest(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}

/**
 * Sliding-window rate limiter to mitigate PIN brute-force and endpoint flooding.
 */
export function checkRateLimit(
  key: string,
  maxAttempts = 5,
  windowMs = 15 * 60 * 1000
): { allowed: boolean; retryAfterSeconds: number } {
  if (!globalForSecurity.rateLimits) {
    globalForSecurity.rateLimits = new Map();
  }
  const store = globalForSecurity.rateLimits;
  const now = Date.now();
  const existing = store.get(key);

  if (!existing || existing.resetAt <= now) {
    store.set(key, { attempts: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (existing.attempts >= maxAttempts) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.attempts += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

export function resetRateLimit(key: string): void {
  globalForSecurity.rateLimits?.delete(key);
}
