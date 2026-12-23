import fs from "node:fs";
import path from "node:path";
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";
import AdmZip from "adm-zip";
import { DATA_DIR, UPLOAD_DIR } from "./config";
import { all, get, run, transaction } from "./db";
import { getSettings, saveSettings } from "./settings";
import { MAX_EVENTS, MAX_STORAGE_BYTES, MAX_SUBSCRIBERS, MAX_TEAM_MEMBERS } from "./limits";
import { loadNewsletterSettings } from "./newsletter";
import { collectFilesRecursive } from "./storage";
import { generateId, generateSecretHex, isSafeComponent, isValidEmail, normalizePbDate, nowPb } from "./util";

const MAGIC = Buffer.from("FLAREBAK", "ascii");
const VERSION = 2;
const SALT_LEN = 16;
const NONCE_LEN = 12;
const KEY_LEN = 32;
const TAG_LEN = 16;
const HEADER_LEN = MAGIC.length + 1 + SALT_LEN + NONCE_LEN;

export class BackupValidationError extends Error {}

function deriveKey(password: string, salt: Buffer): Buffer {
  return scryptSync(password, salt, KEY_LEN, {
    N: 32768,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024,
  });
}

export function encryptBackup(plaintext: Buffer, password: string): Buffer {
  const salt = randomBytes(SALT_LEN);
  const nonce = randomBytes(NONCE_LEN);
  const header = Buffer.concat([MAGIC, Buffer.from([VERSION]), salt, nonce]);
  const key = deriveKey(password, salt);
  const cipher = createCipheriv("aes-256-gcm", key, nonce);
  cipher.setAAD(header);
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([header, ciphertext, tag]);
}

export function decryptBackup(encrypted: Buffer, password: string): Buffer {
  if (encrypted.length < HEADER_LEN + TAG_LEN) {
    throw new BackupValidationError("Backup file is too short");
  }
  if (!encrypted.subarray(0, 8).equals(MAGIC)) {
    throw new BackupValidationError("File is not an encrypted Flare backup");
  }
  const version = encrypted[8];
  if (version !== VERSION) {
    throw new BackupValidationError(`Unsupported backup version: ${version}`);
  }
  const salt = encrypted.subarray(9, 9 + SALT_LEN);
  const nonce = encrypted.subarray(9 + SALT_LEN, HEADER_LEN);
  const header = encrypted.subarray(0, HEADER_LEN);
  const ciphertext = encrypted.subarray(HEADER_LEN, encrypted.length - TAG_LEN);
  const tag = encrypted.subarray(encrypted.length - TAG_LEN);

  try {
    const key = deriveKey(password, salt);
    const decipher = createDecipheriv("aes-256-gcm", key, nonce);
    decipher.setAAD(header);
    decipher.setAuthTag(tag);
    const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    if (plaintext.length < 2 || plaintext[0] !== 0x50 || plaintext[1] !== 0x4b) {
      throw new BackupValidationError("Decrypted backup is not a valid ZIP archive");
    }
    return plaintext;
  } catch (error) {
    if (error instanceof BackupValidationError) throw error;
    throw new BackupValidationError("Could not decrypt backup");
  }
}

type BackupEvent = {
  id: string;
  title: string;
  slug: string | null;
  url: string | null;
  content: string | null;
  date: string;
  highlighted: boolean;
  images: string[];
  created?: string;
  updated?: string;
};

type BackupTeam = {
  id: string;
  name: string;
  role: string;
  image: string | null;
  sort_order?: number;
  created?: string;
  updated?: string;
};

type BackupPopup = {
  id: string;
  title: string | null;
  content: string | null;
  button_text: string | null;
  button_link: string | null;
  enabled: boolean;
  created?: string;
  updated?: string;
};

type BackupSubscriber = {
  id?: string | null;
  email: string;
  created?: string;
  updated?: string;
};

type BackupNewsletter = {
  enabled: boolean;
  collection_name?: string;
  trigger?: string;
  subject: string;
  from_name: string;
  from_email: string;
  template_html: string;
  resend_api_key: string | null;
};

type BackupConfig = {
  admin_password: string;
  session_secret?: string;
  cookie_secure_force?: boolean;
};

type BackupFile = {
  format: string;
  version: number;
  exported_at?: string;
  events: BackupEvent[];
  team: BackupTeam[];
  popup: BackupPopup[];
  subscribers: BackupSubscriber[];
  newsletter_settings: BackupNewsletter | null;
  config?: BackupConfig | null;
};

export function exportBackup(): { buffer: Buffer; filename: string } {
  const settings = getSettings();
  const newsletterSettings = loadNewsletterSettings();

  const events = all<any>(
    `SELECT id, title, slug, url, content, date, highlighted, images, created, updated
     FROM events ORDER BY date ASC, created ASC`
  ).map((row) => ({
    id: row.id,
    title: row.title,
    slug: row.slug || null,
    url: row.url ?? null,
    content: row.content ?? null,
    date: row.date,
    highlighted: Boolean(row.highlighted),
    images: (() => {
      try {
        const parsed = JSON.parse(row.images || "[]");
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    })(),
    created: row.created,
    updated: row.updated,
  }));

  const team = all<any>(
    "SELECT id, name, role, image, sort_order, created, updated FROM team ORDER BY sort_order ASC, created ASC"
  ).map((row) => ({
    id: row.id,
    name: row.name,
    role: row.role,
    image: row.image || null,
    sort_order: Number(row.sort_order || 0),
    created: row.created,
    updated: row.updated,
  }));

  const popup = all<any>(
    "SELECT id, title, content, button_text, button_link, enabled, created, updated FROM popup ORDER BY created ASC"
  ).map((row) => ({
    id: row.id,
    title: row.title ?? null,
    content: row.content ?? null,
    button_text: row.button_text ?? null,
    button_link: row.button_link ?? null,
    enabled: Boolean(row.enabled),
    created: row.created,
    updated: row.updated,
  }));

  const subscribers = all<any>(
    "SELECT id, email, created, updated FROM subscribers ORDER BY created ASC"
  ).map((row) => ({
    id: row.id,
    email: row.email,
    created: row.created,
    updated: row.updated,
  }));

  const backup: BackupFile = {
    format: "flare-backup",
    version: 1,
    exported_at: nowPb(),
    events,
    team,
    popup,
    subscribers,
    newsletter_settings: {
      enabled: newsletterSettings.enabled,
      collection_name: newsletterSettings.collection_name,
      trigger: newsletterSettings.trigger,
      subject: newsletterSettings.subject,
      from_name: newsletterSettings.from_name,
      from_email: newsletterSettings.from_email,
      template_html: newsletterSettings.template_html,
      resend_api_key: newsletterSettings.resend_api_key || process.env.RESEND_API_KEY || null,
    },
    config: {
      admin_password: settings.adminPassword,
      session_secret: settings.sessionSecret,
      cookie_secure_force: settings.cookieSecureForce,
    },
  };

  const zip = new AdmZip();
  zip.addFile("data.json", Buffer.from(JSON.stringify(backup, null, 2), "utf8"));
  for (const file of collectFilesRecursive(UPLOAD_DIR)) {
    zip.addFile(`uploads/${file.relPath}`, fs.readFileSync(file.absPath));
  }

  const encrypted = encryptBackup(zip.toBuffer(), settings.adminPassword);
  const timestamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\..+$/, "").replace("T", "-");
  return { buffer: encrypted, filename: `flare-backup-${timestamp}.zip.enc` };
}

function extractUploadPath(entryName: string): { collection: string; id: string; filename: string } | null {
  if (!entryName.startsWith("uploads/")) return null;
  const parts = entryName.slice("uploads/".length).split("/");
  if (parts.length !== 3) return null;
  const [collection, id, filename] = parts;
  if (!["events", "team", "content"].includes(collection)) return null;
  if (!isSafeComponent(id) || !isSafeComponent(filename)) return null;
  return { collection, id, filename };
}

export function importBackup(encrypted: Buffer, password: string) {
  let zipBuffer: Buffer;
  try {
    zipBuffer = decryptBackup(encrypted, password);
  } catch {
    throw new BackupValidationError(
      "Could not open this backup. Check that you entered the password used when the backup was exported, and that the file is not damaged."
    );
  }

  let zip: AdmZip;
  try {
    zip = new AdmZip(zipBuffer);
  } catch {
    throw new BackupValidationError("Invalid backup zip");
  }

  const dataEntry = zip.getEntry("data.json");
  if (!dataEntry) throw new BackupValidationError("Backup does not contain data.json");
  const raw = dataEntry.getData();
  if (raw.length > 20 * 1024 * 1024) throw new BackupValidationError("data.json is too large");

  let backup: BackupFile;
  try {
    backup = JSON.parse(raw.toString("utf8"));
  } catch (error) {
    throw new BackupValidationError(`Invalid data.json: ${(error as Error).message}`);
  }
  if (backup.format !== "flare-backup" || backup.version !== 1) {
    throw new BackupValidationError("Unsupported backup format or version");
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  const staging = fs.mkdtempSync(path.join(DATA_DIR, "flare-import-"));
  const newUploads = path.join(staging, "uploads");
  fs.mkdirSync(newUploads, { recursive: true });

  try {
  let uploadCount = 0;
  let totalBytes = 0;
  for (const entry of zip.getEntries()) {
    if (entry.isDirectory) continue;
    const name = entry.entryName;
    if (name === "data.json") continue;
    const parsed = extractUploadPath(name);
    if (!parsed) continue;
    const bytes = entry.getData();
    if (bytes.length > 50 * 1024 * 1024) {
      fs.rmSync(staging, { recursive: true, force: true });
      throw new BackupValidationError(`Image ${name} is too large`);
    }
    totalBytes += bytes.length;
    if (totalBytes > MAX_STORAGE_BYTES) {
      fs.rmSync(staging, { recursive: true, force: true });
      throw new BackupValidationError("Backup images exceed the 1 GB storage limit");
    }
    const dest = path.join(newUploads, parsed.collection, parsed.id, parsed.filename);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, bytes);
    uploadCount++;
  }

  const seenEventIds = new Set<string>();
  const seenSlugs = new Set<string>();
  const events = (backup.events || []).map((event) => {
    const id = String(event.id || "").trim();
    if (!isSafeComponent(id)) throw new BackupValidationError(`Invalid event id: ${id}`);
    if (seenEventIds.has(id)) throw new BackupValidationError(`Duplicate event id: ${id}`);
    seenEventIds.add(id);
    const title = String(event.title || "").trim();
    if (!title) throw new BackupValidationError(`Event ${id} has no title`);
    let date: string;
    try {
      date = normalizePbDate(event.date);
    } catch (error) {
      throw new BackupValidationError(`Event ${id} has invalid date: ${(error as Error).message}`);
    }
    const slug = event.slug && String(event.slug).trim() ? String(event.slug).toLowerCase() : null;
    if (slug) {
      if (seenSlugs.has(slug)) throw new BackupValidationError(`Duplicate slug in backup: ${slug}`);
      seenSlugs.add(slug);
    }
    const images = Array.isArray(event.images) ? event.images.map(String) : [];
    for (const image of images) {
      if (!isSafeComponent(image)) throw new BackupValidationError(`Invalid image filename for event ${id}: ${image}`);
    }
    return { ...event, id, title, slug, date, images };
  });

  if (events.length > MAX_EVENTS) {
    throw new BackupValidationError(`Backup contains too many events (max ${MAX_EVENTS})`);
  }

  const seenTeamIds = new Set<string>();
  const team = (backup.team || []).map((member) => {
    const id = String(member.id || "").trim();
    if (!isSafeComponent(id)) throw new BackupValidationError(`Invalid team id: ${id}`);
    if (seenTeamIds.has(id)) throw new BackupValidationError(`Duplicate team id: ${id}`);
    seenTeamIds.add(id);
    const name = String(member.name || "").trim();
    const role = String(member.role || "").trim();
    if (!name || !role) throw new BackupValidationError(`Team member ${id} must have name and role`);
    const image = member.image && String(member.image).trim() ? String(member.image) : null;
    if (image && !isSafeComponent(image)) throw new BackupValidationError(`Invalid image filename for team ${id}`);
    return { ...member, id, name, role, image };
  });

  if (team.length > MAX_TEAM_MEMBERS) {
    throw new BackupValidationError(`Backup contains too many team members (max ${MAX_TEAM_MEMBERS})`);
  }

  const seenPopupIds = new Set<string>();
  const popup = (backup.popup || []).map((item) => {
    const id = String(item.id || "").trim();
    if (!isSafeComponent(id)) throw new BackupValidationError(`Invalid popup id: ${id}`);
    if (seenPopupIds.has(id)) throw new BackupValidationError(`Duplicate popup id: ${id}`);
    seenPopupIds.add(id);
    return { ...item, id };
  });

  const seenEmails = new Set<string>();
  const subscribers: BackupSubscriber[] = [];
  for (const subscriber of backup.subscribers || []) {
    const email = String(subscriber.email || "").trim().toLowerCase();
    if (!isValidEmail(email)) throw new BackupValidationError(`Invalid subscriber email: ${email}`);
    if (seenEmails.has(email)) continue;
    seenEmails.add(email);
    subscribers.push({ ...subscriber, email });
  }

  if (subscribers.length > MAX_SUBSCRIBERS) {
    throw new BackupValidationError(`Backup contains too many subscribers (max ${MAX_SUBSCRIBERS})`);
  }

  const newsletter = backup.newsletter_settings || null;
  if (newsletter) {
    if (
      !String(newsletter.subject || "").trim() ||
      !String(newsletter.from_name || "").trim() ||
      !isValidEmail(newsletter.from_email) ||
      !String(newsletter.template_html || "").trim()
    ) {
      throw new BackupValidationError("Invalid newsletter settings in backup");
    }
  }

  let nextAdminPassword: string | null = null;
  let nextCookieSecure: boolean | null = null;
  if (backup.config) {
    if (!String(backup.config.admin_password || "").trim()) {
      throw new BackupValidationError("Backup contains an empty admin password");
    }
    nextAdminPassword = String(backup.config.admin_password).trim();
    if (typeof backup.config.cookie_secure_force === "boolean") {
      nextCookieSecure = backup.config.cookie_secure_force;
    }
  }

  const oldSettings = getSettings();
  const finalAdminPassword = nextAdminPassword || oldSettings.adminPassword;
  const finalCookieSecure = nextCookieSecure ?? oldSettings.cookieSecureForce;
  const newSessionSecret = generateSecretHex(32);

  const uploadDirExisted = fs.existsSync(UPLOAD_DIR);
  const oldUploads = path.join(staging, "old_uploads");
  try {
    if (uploadDirExisted) fs.renameSync(UPLOAD_DIR, oldUploads);
    try {
      fs.renameSync(newUploads, UPLOAD_DIR);
    } catch (error) {
      if (uploadDirExisted) fs.renameSync(oldUploads, UPLOAD_DIR);
      throw error;
    }

    try {
      transaction(() => {
        run("DELETE FROM events");
        run("DELETE FROM team");
        run("DELETE FROM popup");
        run("DELETE FROM subscribers");

        for (const event of events) {
          const now = nowPb();
          const created = event.created || now;
          const updated = event.updated || created;
          run(
            `INSERT INTO events (id, title, slug, url, content, date, highlighted, images, created, updated)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            event.id,
            event.title,
            event.slug,
            event.url ?? "",
            event.content ?? "",
            event.date,
            event.highlighted ? 1 : 0,
            JSON.stringify(event.images || []),
            created,
            updated
          );
        }

        for (const member of team) {
          const now = nowPb();
          const created = member.created || now;
          const updated = member.updated || created;
          run(
            `INSERT INTO team (id, name, role, image, sort_order, created, updated)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            member.id,
            member.name,
            member.role,
            member.image,
            Number(member.sort_order ?? 0),
            created,
            updated
          );
        }

        for (const item of popup) {
          const now = nowPb();
          const created = item.created || now;
          const updated = item.updated || created;
          run(
            `INSERT INTO popup (id, title, content, button_text, button_link, enabled, created, updated)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            item.id,
            item.title ?? "",
            item.content ?? "",
            item.button_text ?? "",
            item.button_link ?? "",
            item.enabled ? 1 : 0,
            created,
            updated
          );
        }

        for (const subscriber of subscribers) {
          const now = nowPb();
          const created = subscriber.created || now;
          const updated = subscriber.updated || created;
          run(
            "INSERT INTO subscribers (id, email, created, updated) VALUES (?, ?, ?, ?)",
            subscriber.id && String(subscriber.id).trim() ? subscriber.id : generateId(),
            subscriber.email,
            created,
            updated
          );
        }

        if (newsletter) {
          run(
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
               resend_api_key = excluded.resend_api_key`,
            newsletter.enabled ? 1 : 0,
            newsletter.collection_name || "events",
            newsletter.trigger || "create",
            String(newsletter.subject).trim(),
            String(newsletter.from_name).trim(),
            String(newsletter.from_email).trim(),
            newsletter.template_html,
            newsletter.resend_api_key && String(newsletter.resend_api_key).trim()
              ? String(newsletter.resend_api_key)
              : null
          );
        }

        saveSettings({
          adminPassword: finalAdminPassword,
          sessionSecret: newSessionSecret,
          cookieSecureForce: finalCookieSecure,
        });
      });
    } catch (error) {
      fs.rmSync(UPLOAD_DIR, { recursive: true, force: true });
      if (uploadDirExisted) fs.renameSync(oldUploads, UPLOAD_DIR);
      throw error;
    }
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
  }

  return {
    success: true,
    logout_required: true,
    imported: {
      events: events.length,
      team: team.length,
      popup: popup.length,
      subscribers: subscribers.length,
      uploads: uploadCount,
      newsletter_settings: Boolean(newsletter),
      resend_api_key_imported: Boolean(newsletter?.resend_api_key),
      config_imported: Boolean(backup.config),
    },
  };
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
  }
}
