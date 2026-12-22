import { createHmac, timingSafeEqual } from "node:crypto";
import { getSettings, type AppSettings } from "./settings";

export const COOKIE_NAME = "flare_admin_session";
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

function sign(secret: string, payload: string): Buffer {
  return createHmac("sha256", secret).update(payload).digest();
}

export function createSessionToken(secret: string, ttlSeconds = SESSION_TTL_SECONDS): string {
  const expiresAt = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `v1:${expiresAt}`;
  const encoded = Buffer.from(payload, "utf8").toString("base64url");
  const signature = sign(secret, payload).toString("hex");
  return `${encoded}.${signature}`;
}

export function verifySessionToken(secret: string, token: string): boolean {
  const parts = String(token || "").split(".");
  if (parts.length !== 2) return false;
  const [encoded, signatureHex] = parts;
  let payload: string;
  try {
    payload = Buffer.from(encoded, "base64url").toString("utf8");
  } catch {
    return false;
  }
  if (!payload.startsWith("v1:")) return false;
  const expiresAt = Number(payload.slice(3));
  if (!Number.isFinite(expiresAt) || expiresAt < Math.floor(Date.now() / 1000)) return false;
  let signature: Buffer;
  try {
    signature = Buffer.from(signatureHex, "hex");
  } catch {
    return false;
  }
  const expected = sign(secret, payload);
  if (signature.length !== expected.length) return false;
  return timingSafeEqual(signature, expected);
}

export function cookieValue(request: Request, name: string): string | null {
  const raw = request.headers.get("cookie") || "";
  for (const part of raw.split(";")) {
    const trimmed = part.trim();
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    if (trimmed.slice(0, eq).trim() === name) {
      return trimmed.slice(eq + 1).trim();
    }
  }
  return null;
}

export function isAdminRequest(request: Request, settings?: AppSettings): boolean {
  const active = settings || getSettings();
  const token = cookieValue(request, COOKIE_NAME);
  if (!token) return false;
  return verifySessionToken(active.sessionSecret, token);
}

export function passwordMatches(provided: string, expected: string): boolean {
  if (!expected) return false;
  const a = createHmac("sha256", "flare-password-check").update(String(provided ?? "")).digest();
  const b = createHmac("sha256", "flare-password-check").update(String(expected)).digest();
  return timingSafeEqual(a, b);
}

export function requestIsHttps(request: Request): boolean {
  const forwarded = request.headers.get("x-forwarded-proto");
  if (forwarded) {
    const first = forwarded.split(",")[0].trim().toLowerCase();
    if (first === "https") return true;
    if (first === "http") return false;
  }
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return false;
  }
}

export function secureForRequest(request: Request, settings: AppSettings): boolean {
  return settings.cookieSecureForce || requestIsHttps(request);
}

export function sessionCookieHeader(token: string, secure: boolean): string {
  let cookie = `${COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL_SECONDS}`;
  if (secure) cookie += "; Secure";
  return cookie;
}

export function clearCookieHeader(secure: boolean): string {
  let cookie = `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
  if (secure) cookie += "; Secure";
  return cookie;
}
