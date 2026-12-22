#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import AdmZip from "adm-zip";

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

function parseArgs(argv) {
  let backup = null;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--backup") backup = argv[++i];
    else if (argv[i].startsWith("--backup=")) backup = argv[i].slice("--backup=".length);
  }
  return { backup };
}

function nowPb() {
  return new Date().toISOString().replace("T", " ");
}

function safeComponent(value) {
  return typeof value === "string" && value.length > 0 && value.length <= 200 && !value.includes("..") && /^[A-Za-z0-9._-]+$/.test(value);
}

function main() {
  const { backup: backupPath } = parseArgs(process.argv.slice(2));
  if (!backupPath) {
    console.error("Usage: node scripts/migrate-pocketbase.mjs --backup <path-to-pocketbase-backup.zip>");
    process.exit(2);
  }
  if (!fs.existsSync(backupPath)) {
    console.error(`Backup not found: ${backupPath}`);
    process.exit(1);
  }

  const dataDir = path.resolve(process.env.DATA_DIR || "./data");
  const uploadDir = path.resolve(process.env.UPLOAD_DIR || path.join(dataDir, "uploads"));
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(uploadDir, { recursive: true });

  console.log(`Opening backup ${backupPath} ...`);
  const zip = new AdmZip(backupPath);
  const dbEntry = zip.getEntry("data.db");
  if (!dbEntry) {
    console.error("Backup does not contain data.db");
    process.exit(1);
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "pocketbase-migrate-"));
  const pbDbPath = path.join(tmpDir, "data.db");
  fs.writeFileSync(pbDbPath, dbEntry.getData());
  const pb = new DatabaseSync(pbDbPath);

  const targetPath = path.join(dataDir, "flare.db");
  console.log(`Opening target database in ${dataDir} ...`);
  const target = new DatabaseSync(targetPath);
  target.exec("PRAGMA journal_mode = WAL;");
  target.exec("PRAGMA foreign_keys = ON;");
  target.exec("PRAGMA busy_timeout = 5000;");
  target.exec(SCHEMA);

  const collectionIds = {};
  for (const row of pb.prepare("SELECT name, id FROM _collections WHERE name IN ('events', 'team')").all()) {
    collectionIds[row.name] = row.id;
  }

  const copyImages = (collection, recordId, filenames) => {
    let count = 0;
    const collectionId = collectionIds[collection];
    if (!collectionId) return 0;
    for (const filename of filenames || []) {
      if (!safeComponent(filename)) {
        console.warn(`  warning: skipping unsafe image filename ${JSON.stringify(filename)}`);
        continue;
      }
      const entry = zip.getEntry(`storage/${collectionId}/${recordId}/${filename}`);
      if (!entry) {
        console.warn(`  warning: missing image in backup: storage/${collectionId}/${recordId}/${filename}`);
        continue;
      }
      const destDir = path.join(uploadDir, collection, recordId);
      fs.mkdirSync(destDir, { recursive: true });
      fs.writeFileSync(path.join(destDir, filename), entry.getData());
      count++;
    }
    return count;
  };

  let eventsCount = 0;
  let eventImages = 0;
  for (const row of pb.prepare(
    "SELECT id, title, slug, url, content, date, highlighted, images, created, updated FROM events ORDER BY created ASC"
  ).all()) {
    let images = [];
    try {
      images = JSON.parse(row.images || "[]");
      if (!Array.isArray(images)) images = [];
    } catch {
      images = [];
    }
    eventImages += copyImages("events", row.id, images);
    const now = nowPb();
    const created = row.created || now;
    const updated = row.updated || created;
    target.prepare(
      `INSERT INTO events (id, title, slug, url, content, date, highlighted, images, created, updated)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         title = excluded.title,
         slug = excluded.slug,
         url = excluded.url,
         content = excluded.content,
         date = excluded.date,
         highlighted = excluded.highlighted,
         images = excluded.images,
         created = excluded.created,
         updated = excluded.updated`
    ).run(
      row.id,
      row.title,
      row.slug && String(row.slug).trim() ? String(row.slug) : null,
      row.url || "",
      row.content || "",
      row.date,
      row.highlighted ? 1 : 0,
      JSON.stringify(images),
      created,
      updated
    );
    eventsCount++;
  }

  let teamCount = 0;
  let teamImages = 0;
  let index = 0;
  for (const row of pb.prepare(
    "SELECT id, name, role, image, created, updated FROM team ORDER BY created ASC"
  ).all()) {
    const image = row.image && String(row.image).trim() ? String(row.image) : null;
    if (image) teamImages += copyImages("team", row.id, [image]);
    const now = nowPb();
    const created = row.created || now;
    const updated = row.updated || created;
    target.prepare(
      `INSERT INTO team (id, name, role, image, sort_order, created, updated)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         role = excluded.role,
         image = excluded.image,
         created = excluded.created,
         updated = excluded.updated`
    ).run(row.id, row.name, row.role, image, index, created, updated);
    teamCount++;
    index++;
  }

  let popupCount = 0;
  for (const row of pb.prepare(
    "SELECT id, title, content, button_text, button_link, enabled, created, updated FROM popup ORDER BY created ASC"
  ).all()) {
    const now = nowPb();
    const created = row.created || now;
    const updated = row.updated || created;
    target.prepare(
      `INSERT INTO popup (id, title, content, button_text, button_link, enabled, created, updated)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         title = excluded.title,
         content = excluded.content,
         button_text = excluded.button_text,
         button_link = excluded.button_link,
         enabled = excluded.enabled,
         created = excluded.created,
         updated = excluded.updated`
    ).run(
      row.id,
      row.title || "",
      row.content || "",
      row.button_text || "",
      row.button_link || "",
      row.enabled ? 1 : 0,
      created,
      updated
    );
    popupCount++;
  }

  let subscribersInserted = 0;
  let subscribersSkipped = 0;
  const hasSubscribers = pb
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'subscribers'")
    .get();
  if (hasSubscribers) {
    for (const row of pb.prepare("SELECT id, email, created FROM subscribers ORDER BY created ASC").all()) {
      const email = String(row.email || "").trim().toLowerCase();
      if (!email) {
        subscribersSkipped++;
        continue;
      }
      const existing = target.prepare("SELECT id FROM subscribers WHERE lower(email) = lower(?)").get(email);
      if (existing) {
        subscribersSkipped++;
        continue;
      }
      const created = row.created || nowPb();
      target.prepare("INSERT INTO subscribers (id, email, created, updated) VALUES (?, ?, ?, ?)").run(
        row.id || Math.random().toString(36).slice(2, 17),
        email,
        created,
        created
      );
      subscribersInserted++;
    }
  }

  let newsletterMigrated = false;
  const hasConfig = pb
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'collection_newsletter'")
    .get();
  if (hasConfig) {
    const row = pb.prepare(
      "SELECT enabled, collection_name, trigger, subject, from_name, from_email, template, resend_api_key FROM collection_newsletter WHERE collection_name = 'events' LIMIT 1"
    ).get();
    if (row) {
      let templateHtml = null;
      const hasTemplates = pb
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'newsletter_templates'")
        .get();
      if (hasTemplates && row.template) {
        const tpl = pb.prepare("SELECT html FROM newsletter_templates WHERE id = ?").get(row.template);
        if (tpl) templateHtml = tpl.html;
      }
      if (!templateHtml || !String(templateHtml).trim()) {
        const assetPath = path.resolve("src/lib/newsletter-template.ts");
        templateHtml = fs.existsSync(assetPath)
          ? fs
              .readFileSync(assetPath, "utf8")
              .replace(/^[\s\S]*?`/, "")
              .replace(/`;?\s*$/, "")
          : "<p>{{title}}</p><p>{{date}}</p>";
      }
      target.prepare(
        `INSERT INTO newsletter_settings
          (id, enabled, collection_name, trigger, subject, from_name, from_email, template_html, resend_api_key)
         VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           enabled = excluded.enabled,
           collection_name = excluded.collection_name,
           trigger = excluded.trigger,
           subject = excluded.subject,
           from_name = excluded.from_name,
           from_email = excluded.from_email,
           template_html = excluded.template_html,
           resend_api_key = COALESCE(excluded.resend_api_key, newsletter_settings.resend_api_key)`
      ).run(
        row.enabled ? 1 : 0,
        row.collection_name || "events",
        row.trigger || "create",
        row.subject || "Newsletter",
        row.from_name || "The Flare Initiative",
        row.from_email || "info@mail.flareinitiative.org",
        templateHtml,
        row.resend_api_key && String(row.resend_api_key).trim() ? String(row.resend_api_key) : null
      );
      newsletterMigrated = true;
    }
  }

  pb.close();
  target.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });

  console.log("Migration finished:");
  console.log(`  events: ${eventsCount} (images copied: ${eventImages})`);
  console.log(`  team: ${teamCount} (images copied: ${teamImages})`);
  console.log(`  popup: ${popupCount}`);
  console.log(`  subscribers: ${subscribersInserted} inserted, ${subscribersSkipped} skipped`);
  console.log(`  newsletter settings: ${newsletterMigrated ? "migrated (including Resend key if present)" : "kept defaults"}`);
  console.log(`  files stored in ${uploadDir} and database at ${targetPath}`);
}

main();
