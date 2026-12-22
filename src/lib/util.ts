import { randomBytes } from "node:crypto";

export function nowPb(): string {
  return new Date().toISOString().replace("T", " ").replace("Z", "Z");
}

export function generateId(): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  const bytes = randomBytes(15);
  let id = "";
  for (let i = 0; i < 15; i++) id += alphabet[bytes[i] % alphabet.length];
  return id;
}

export function generateSecretHex(bytes = 32): string {
  return randomBytes(bytes).toString("hex");
}

export function randomSuffix(length = 10): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  const bytes = randomBytes(length);
  let id = "";
  for (let i = 0; i < length; i++) id += alphabet[bytes[i] % alphabet.length];
  return id;
}

export function slugify(input: string): string {
  let slug = "";
  let lastDash = false;
  for (const ch of input.toLowerCase()) {
    if (/[a-z0-9]/.test(ch)) {
      slug += ch;
      lastDash = false;
    } else if (!lastDash && slug.length > 0) {
      slug += "-";
      lastDash = true;
    }
  }
  return slug.replace(/^-+|-+$/g, "").slice(0, 99);
}

function formatPbDate(date: Date): string {
  return date.toISOString().replace("T", " ");
}

export function normalizePbDate(raw: string): string {
  const value = String(raw || "").trim();
  if (!value) throw new Error("date is required");

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return `${value} 00:00:00.000Z`;
  }

  let normalized = value.includes(" ") ? value.replace(" ", "T") : value;
  if (
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(normalized) &&
    !/([zZ]|[+-]\d{2}:?\d{2})$/.test(normalized)
  ) {
    normalized += "Z";
  }
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) throw new Error("Invalid date format");
  return formatPbDate(date);
}

export function isValidEmail(value: string): boolean {
  const email = String(value || "").trim();
  if (!email || email.length > 320) return false;
  if (/[\s\x00-\x1f]/.test(email)) return false;
  const parts = email.split("@");
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (!local || !domain) return false;
  if (domain.startsWith(".") || domain.endsWith(".") || !domain.includes(".")) return false;
  return true;
}

export function isSafeComponent(value: string): boolean {
  if (!value || value.length > 200 || value === "." || value === "..") return false;
  if (value.includes("..")) return false;
  return /^[A-Za-z0-9._-]+$/.test(value);
}

export function sanitizeFileStem(value: string): string {
  let stem = "";
  let lastSep = false;
  for (const ch of value.toLowerCase()) {
    if (/[a-z0-9]/.test(ch)) {
      stem += ch;
      lastSep = false;
    } else if (!lastSep && stem.length > 0) {
      stem += "_";
      lastSep = true;
    }
  }
  const trimmed = stem.replace(/^_+|_+$/g, "");
  return trimmed ? trimmed.slice(0, 60) : "file";
}

export function htmlEscape(input: string): string {
  return String(input ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

