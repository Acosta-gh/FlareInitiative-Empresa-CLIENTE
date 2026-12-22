import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { DB_PATH, DATA_DIR, UPLOAD_DIR } from "./config";
import { DEFAULT_NEWSLETTER_TEMPLATE } from "./newsletter-template";
import { nowPb } from "./util";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    slug TEXT,
    url TEXT,
    content TEXT,
    date TEXT NOT NULL,
    highlighted INTEGER NOT NULL DEFAULT 0,
    images TEXT NOT NULL DEFAULT '[]',
    created TEXT NOT NULL,
    updated TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_events_slug
    ON events(slug) WHERE slug IS NOT NULL AND slug != '';

CREATE INDEX IF NOT EXISTS idx_events_date ON events(date);

CREATE TABLE IF NOT EXISTS team (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    image TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created TEXT NOT NULL,
    updated TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS popup (
    id TEXT PRIMARY KEY,
    title TEXT,
    content TEXT,
    button_text TEXT,
    button_link TEXT,
    enabled INTEGER NOT NULL DEFAULT 0,
    created TEXT NOT NULL,
    updated TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS subscribers (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    created TEXT NOT NULL,
    updated TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_subscribers_email
    ON subscribers(lower(email));

CREATE TABLE IF NOT EXISTS newsletter_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    enabled INTEGER NOT NULL DEFAULT 1,
    collection_name TEXT NOT NULL DEFAULT 'events',
    trigger TEXT NOT NULL DEFAULT 'create',
    subject TEXT NOT NULL DEFAULT 'Newsletter',
    from_name TEXT NOT NULL DEFAULT 'The Flare Initiative',
    from_email TEXT NOT NULL DEFAULT 'info@mail.flareinitiative.org',
    template_html TEXT NOT NULL,
    resend_api_key TEXT
);

CREATE TABLE IF NOT EXISTS app_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    admin_password TEXT NOT NULL,
    session_secret TEXT NOT NULL,
    cookie_secure_force INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
);
`;

type GlobalDb = typeof globalThis & { __flareMonolithDb?: DatabaseSync };

export function getDb(): DatabaseSync {
  const g = globalThis as GlobalDb;
  if (g.__flareMonolithDb) return g.__flareMonolithDb;

  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });

  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec(SCHEMA);

  const existing = db
    .prepare("SELECT id FROM newsletter_settings WHERE id = 1")
    .get();
  if (!existing) {
    db.prepare(
      `INSERT INTO newsletter_settings
        (id, enabled, collection_name, trigger, subject, from_name, from_email, template_html, resend_api_key)
       VALUES (1, 1, 'events', 'create', 'Newsletter', 'The Flare Initiative', 'info@mail.flareinitiative.org', ?, NULL)`
    ).run(DEFAULT_NEWSLETTER_TEMPLATE);
  }

  g.__flareMonolithDb = db;
  return db;
}

function normalizeParams(params: unknown[]) {
  return params.map((value) => (value === undefined ? null : value));
}

export function all<T = any>(sql: string, ...params: unknown[]): T[] {
  return getDb().prepare(sql).all(...(normalizeParams(params) as any[])) as T[];
}

export function get<T = any>(sql: string, ...params: unknown[]): T | undefined {
  const row = getDb().prepare(sql).get(...(normalizeParams(params) as any[]));
  return (row as T | undefined) ?? undefined;
}

export function run(sql: string, ...params: unknown[]) {
  const result = getDb().prepare(sql).run(...(normalizeParams(params) as any[])) as {
    changes: number | bigint;
    lastInsertRowid: number | bigint;
  };
  return {
    changes: Number(result.changes),
    lastInsertRowid: Number(result.lastInsertRowid),
  };
}

export function transaction<T>(fn: () => T): T {
  const db = getDb();
  db.exec("BEGIN");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    try {
      db.exec("ROLLBACK");
    } catch {}
    throw error;
  }
}

export function resetGlobalDbConnection() {
  const g = globalThis as GlobalDb;
  g.__flareMonolithDb = undefined;
}

export function newsletterRowExists() {
  return Boolean(get("SELECT id FROM newsletter_settings WHERE id = 1"));
}

export function initDefaultSettings(adminPassword: string, sessionSecret: string, cookieSecureForce: boolean) {
  run(
    `INSERT OR IGNORE INTO app_settings
      (id, admin_password, session_secret, cookie_secure_force, updated_at)
     VALUES (1, ?, ?, ?, ?)`,
    adminPassword,
    sessionSecret,
    cookieSecureForce ? 1 : 0,
    nowPb()
  );
}
