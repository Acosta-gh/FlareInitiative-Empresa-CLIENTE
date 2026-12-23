import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { all, get, run } from "@/lib/db";
import { getSettings, saveSettings, type AppSettings } from "@/lib/settings";
import {
  clearCookieHeader,
  isAdminRequest,
  passwordMatches,
  secureForRequest,
  sessionCookieHeader,
  createSessionToken,
  SESSION_TTL_SECONDS,
} from "@/lib/auth";
import {
  getEventByIdAdmin,
  getPopup,
  getTeamById,
  listEventsAdminPage,
  listSubscribers,
  listTeamAdminPage,
} from "@/lib/content";
import {
  addSubscriber,
  loadNewsletterSettings,
  saveNewsletterSettings,
  sendEventNewsletter,
} from "@/lib/newsletter";
import { removeFiles, removeRecordDir, saveImageFile, storageUsageBytes, StorageValidationError } from "@/lib/storage";
import { BackupValidationError, exportBackup, importBackup } from "@/lib/backup";
import { LimitError, MAX_EVENTS, MAX_EVENT_CONTENT_CHARS, MAX_STORAGE_BYTES, MAX_SUBSCRIBERS, MAX_TEAM_MEMBERS } from "@/lib/limits";
import {
  generateId,
  generateSecretHex,
  isSafeComponent,
  isValidEmail,
  normalizePbDate,
  nowPb,
  slugify,
} from "@/lib/util";

const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const LOGIN_MAX_ATTEMPTS = 10;
const LOGIN_WINDOW_MS = 10 * 60 * 1000;

function loginAttemptKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return (
    forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

function checkLoginRateLimit(request: Request) {
  const key = loginAttemptKey(request);
  const record = loginAttempts.get(key);
  if (!record) return;
  if (Date.now() > record.resetAt) {
    loginAttempts.delete(key);
    return;
  }
  if (record.count >= LOGIN_MAX_ATTEMPTS) {
    fail(429, "Too many login attempts. Please wait before trying again.");
  }
}

function recordLoginFailure(request: Request) {
  const key = loginAttemptKey(request);
  const now = Date.now();
  const record = loginAttempts.get(key);
  if (!record || now > record.resetAt) {
    loginAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    record.count += 1;
  }
}

function clearLoginFailures(request: Request) {
  loginAttempts.delete(loginAttemptKey(request));
  if (loginAttempts.size > 5000) {
    const now = Date.now();
    for (const [key, value] of loginAttempts) {
      if (now > value.resetAt) loginAttempts.delete(key);
    }
  }
}

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const fail = (status: number, message: string): never => {
  throw new HttpError(status, message);
};

function errorResponse(error: unknown) {
  if (error instanceof HttpError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  if (
    error instanceof BackupValidationError ||
    error instanceof StorageValidationError ||
    error instanceof LimitError
  ) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  const message = String((error as Error)?.message || error);
  if (message.includes("ADMIN_PASSWORD is required") || message.includes("SESSION_SECRET must be")) {
    return NextResponse.json({ error: message }, { status: 500 });
  }
  if (/UNIQUE constraint failed/i.test(message)) {
    if (/slug/i.test(message)) {
      return NextResponse.json({ error: "A record with that slug already exists" }, { status: 409 });
    }
    if (/email/i.test(message)) {
      return NextResponse.json({ error: "That email is already subscribed" }, { status: 409 });
    }
    return NextResponse.json({ error: "A record with that value already exists" }, { status: 409 });
  }
  console.error("[admin api] error:", error);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}

function requireAdmin(request: Request): AppSettings {
  const settings = getSettings();
  if (!isAdminRequest(request, settings)) {
    fail(401, "Authentication required");
  }
  return settings;
}

function withCookie(status: number, cookie: string, body: unknown) {
  return NextResponse.json(body, {
    status,
    headers: { "Set-Cookie": cookie },
  });
}

async function readJson(request: Request): Promise<any> {
  try {
    return await request.json();
  } catch (error) {
    fail(400, `Invalid JSON: ${(error as Error).message}`);
  }
}

async function readMultipartFiles(request: Request, field = "file"): Promise<{ originalName: string; bytes: Buffer }[]> {
  let form: FormData;
  try {
    form = await request.formData();
  } catch (error) {
    fail(400, `Invalid upload: ${(error as Error).message}`);
  }
  const files = form.getAll(field).filter((value): value is File => typeof value !== "string");
  if (files.length === 0) fail(400, "No file provided");
  if (files.length > 10) fail(400, "Too many files (max 10 per upload)");
  const output: { originalName: string; bytes: Buffer }[] = [];
  for (const file of files) {
    if (file.size === 0) fail(400, "Uploaded file is empty");
    if (file.size > 12 * 1024 * 1024) fail(400, "Image too large (max 12 MB)");
    output.push({
      originalName: file.name || "file",
      bytes: Buffer.from(await file.arrayBuffer()),
    });
  }
  return output;
}

function normalizeEventInput(input: any) {
  const title = String(input?.title || "").trim();
  if (!title) fail(400, "Title is required");
  if (title.length > 200) fail(400, "Title is too long (max 200 characters)");

  const rawSlug = String(input?.slug || "").trim();
  let slug = rawSlug || slugify(title);
  if (!slug) fail(400, "Slug is required");
  if (slug.length > 99) fail(400, "Slug is too long (max 99 characters)");
  slug = slug.toLowerCase();
  if (!/^[a-z0-9_-]+$/.test(slug)) {
    fail(400, "Slug can only contain letters, numbers, dashes and underscores");
  }

  const url = String(input?.url || "").trim();
  const content = String(input?.content || "");
  if (content.length > MAX_EVENT_CONTENT_CHARS) {
    fail(400, `Content is too long (max ${MAX_EVENT_CONTENT_CHARS} characters)`);
  }
  let date: string;
  try {
    date = normalizePbDate(String(input?.date || ""));
  } catch (error) {
    fail(400, (error as Error).message);
  }
  const highlighted = Boolean(input?.highlighted);
  return { title, slug, url, content, date, highlighted };
}

function invalidateEvents() {
  revalidateTag("events", { expire: 0 });
  revalidateTag("event", { expire: 0 });
  revalidatePath("/calendar");
  revalidatePath("/event/[slug]", "page");
}

function invalidateTeam() {
  revalidateTag("team", { expire: 0 });
  revalidatePath("/about");
}

function invalidatePopup() {
  revalidateTag("popup", { expire: 0 });
}

function invalidateAllContent() {
  invalidateEvents();
  invalidateTeam();
  invalidatePopup();
}

function adminEventFromId(id: string) {
  const event = getEventByIdAdmin(id);
  if (!event) fail(404, "Event not found");
  return event;
}

function adminTeamFromId(id: string) {
  const member = getTeamById(id);
  if (!member) fail(404, "Team member not found");
  return member;
}

function newsletterResponse(settings: AppSettings) {
  const nl = loadNewsletterSettings();
  const source = nl.resend_api_key
    ? "database"
    : process.env.RESEND_API_KEY
      ? "environment"
      : "none";
  return {
    enabled: nl.enabled,
    subject: nl.subject,
    from_name: nl.from_name,
    from_email: nl.from_email,
    template_html: nl.template_html,
    resend_configured: source !== "none",
    resend_api_key_source: source,
  };
}

function csvEscape(value: string) {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

async function handle(request: Request, rawPath: string[]) {
  const path = rawPath.map((segment) => {
    try {
      return decodeURIComponent(segment);
    } catch {
      return segment;
    }
  });
  const method = request.method.toUpperCase();
  const [a, b, c, d, e] = path;

  if (a === "login" && b === undefined && method === "POST") {
    checkLoginRateLimit(request);
    const input = await readJson(request);
    const settings = getSettings();
    if (!passwordMatches(String(input?.password || ""), settings.adminPassword)) {
      recordLoginFailure(request);
      fail(401, "Invalid password");
    }
    clearLoginFailures(request);
    const token = createSessionToken(settings.sessionSecret, SESSION_TTL_SECONDS);
    const secure = secureForRequest(request, settings);
    return withCookie(200, sessionCookieHeader(token, secure), { ok: true });
  }

  if (a === "logout" && b === undefined && method === "POST") {
    const settings = getSettings();
    return withCookie(200, clearCookieHeader(secureForRequest(request, settings)), { ok: true });
  }

  if (a === "me" && b === undefined && method === "GET") {
    const settings = getSettings();
    return NextResponse.json({ authenticated: isAdminRequest(request, settings) });
  }

  if (a === "settings" && b === undefined) {
    if (method === "GET") {
      requireAdmin(request);
      const settings = getSettings();
      return NextResponse.json({
        admin_password_set: Boolean(settings.adminPassword),
        session_secret_set: Boolean(settings.sessionSecret),
        cookie_secure_force: settings.cookieSecureForce,
      });
    }
    if (method === "PUT") {
      requireAdmin(request);
      const input = await readJson(request);
      const current = getSettings();
      let sessionSecret = current.sessionSecret;
      if (typeof input?.session_secret === "string" && input.session_secret.trim()) {
        sessionSecret = input.session_secret.trim();
        if (sessionSecret.length < 16) fail(400, "Session secret must be at least 16 characters");
      }
      const cookieSecureForce =
        typeof input?.cookie_secure_force === "boolean"
          ? input.cookie_secure_force
          : current.cookieSecureForce;
      const updated = { ...current, sessionSecret, cookieSecureForce };
      saveSettings(updated);
      const token = createSessionToken(updated.sessionSecret, SESSION_TTL_SECONDS);
      const body = {
        success: true,
        admin_password_set: true,
        session_secret_set: true,
        cookie_secure_force: updated.cookieSecureForce,
      };
      return withCookie(200, sessionCookieHeader(token, secureForRequest(request, updated)), body);
    }
  }

  if (a === "password" && b === undefined && method === "POST") {
    requireAdmin(request);
    const input = await readJson(request);
    const current = getSettings();
    if (!passwordMatches(String(input?.current_password || ""), current.adminPassword)) {
      fail(400, "Current password is incorrect");
    }
    const newPassword = String(input?.new_password || "").trim();
    if (newPassword.length < 8) fail(400, "New password must be at least 8 characters");
    if (newPassword === current.adminPassword) {
      fail(400, "New password must be different from the current password");
    }
    const updated: AppSettings = {
      adminPassword: newPassword,
      sessionSecret: generateSecretHex(32),
      cookieSecureForce: current.cookieSecureForce,
    };
    saveSettings(updated);
    const token = createSessionToken(updated.sessionSecret, SESSION_TTL_SECONDS);
    return withCookie(
      200,
      sessionCookieHeader(token, secureForRequest(request, updated)),
      {
        success: true,
        message: "Password changed. New backups will be encrypted with the new password.",
      }
    );
  }

  if (a === "limits" && b === undefined && method === "GET") {
    requireAdmin(request);
    const eventsUsed = Number(get<{ count: number }>("SELECT COUNT(*) as count FROM events")?.count || 0);
    const teamUsed = Number(get<{ count: number }>("SELECT COUNT(*) as count FROM team")?.count || 0);
    const subscribersUsed = Number(get<{ count: number }>("SELECT COUNT(*) as count FROM subscribers")?.count || 0);
    return NextResponse.json({
      storage: { usedBytes: storageUsageBytes(), maxBytes: MAX_STORAGE_BYTES },
      events: { used: eventsUsed, max: MAX_EVENTS },
      team: { used: teamUsed, max: MAX_TEAM_MEMBERS },
      subscribers: { used: subscribersUsed, max: MAX_SUBSCRIBERS },
    });
  }

  if (a === "newsletter" && b === undefined) {
    requireAdmin(request);
    if (method === "GET") {
      return NextResponse.json(newsletterResponse(getSettings()));
    }
    if (method === "PUT") {
      const input = await readJson(request);
      const current = loadNewsletterSettings();
      const enabled = typeof input?.enabled === "boolean" ? input.enabled : current.enabled;
      const subject = typeof input?.subject === "string" ? input.subject.trim() : current.subject;
      const fromName = typeof input?.from_name === "string" ? input.from_name.trim() : current.from_name;
      const fromEmail = typeof input?.from_email === "string" ? input.from_email.trim() : current.from_email;
      const template = typeof input?.template_html === "string" ? input.template_html : current.template_html;
      let resendKey = current.resend_api_key;
      if (input?.clear_resend_api_key === true) {
        resendKey = null;
      } else if (typeof input?.resend_api_key === "string" && input.resend_api_key.trim()) {
        resendKey = input.resend_api_key.trim();
      }
      if (!subject) fail(400, "Subject is required");
      if (!fromName) fail(400, "From name is required");
      if (!isValidEmail(fromEmail)) fail(400, "From email is invalid");
      if (!template.trim()) fail(400, "Template HTML is required");
      saveNewsletterSettings({
        enabled,
        collection_name: current.collection_name,
        trigger: current.trigger,
        subject,
        from_name: fromName,
        from_email: fromEmail,
        template_html: template,
        resend_api_key: resendKey,
      });
      return NextResponse.json(newsletterResponse(getSettings()));
    }
  }

  if (a === "subscribers" && b === undefined) {
    requireAdmin(request);
    if (method === "GET") {
      const url = new URL(request.url);
      const page = Number(url.searchParams.get("page") || "1");
      const perPage = Number(url.searchParams.get("perPage") || "50");
      const q = url.searchParams.get("q") || "";
      return NextResponse.json(listSubscribers(page, perPage, q));
    }
    if (method === "POST") {
      const input = await readJson(request);
      const email = String(input?.email || "").trim().toLowerCase();
      if (!isValidEmail(email)) fail(400, "Invalid email");
      const created = addSubscriber(email);
      return NextResponse.json({ success: true, created });
    }
  }

  if (a === "subscribers" && b === "export.csv" && method === "GET") {
    requireAdmin(request);
    const rows = all<{ email: string; created: string }>(
      "SELECT email, created FROM subscribers ORDER BY created ASC"
    );
    let csv = "email,created\n";
    for (const row of rows) csv += `${csvEscape(row.email)},${csvEscape(row.created)}\n`;
    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="subscribers.csv"',
      },
    });
  }

  if (a === "subscribers" && b && c === undefined && method === "DELETE") {
    requireAdmin(request);
    const result = run("DELETE FROM subscribers WHERE id = ?", b);
    if (result.changes === 0) fail(404, "Subscriber not found");
    return NextResponse.json({ success: true });
  }

  if (a === "events" && b === undefined) {
    requireAdmin(request);
    if (method === "GET") {
      const url = new URL(request.url);
      const page = Number(url.searchParams.get("page") || "1");
      const perPage = Number(url.searchParams.get("perPage") || "10");
      return NextResponse.json(listEventsAdminPage(page, perPage));
    }
    if (method === "POST") {
      const count = Number(get<{ count: number }>("SELECT COUNT(*) as count FROM events")?.count || 0);
      if (count >= MAX_EVENTS) fail(400, `Event limit reached (max ${MAX_EVENTS}).`);
      const input = normalizeEventInput(await readJson(request));
      const id = generateId();
      const now = nowPb();
      run(
        `INSERT INTO events (id, title, slug, url, content, date, highlighted, images, created, updated)
         VALUES (?, ?, ?, ?, ?, ?, ?, '[]', ?, ?)`,
        id,
        input.title,
        input.slug,
        input.url,
        input.content,
        input.date,
        input.highlighted ? 1 : 0,
        now,
        now
      );
      invalidateEvents();
      void sendEventNewsletter({ title: input.title, date: input.date, slug: input.slug }).catch(
        (error) => console.error("[newsletter] send failed:", error)
      );
      return NextResponse.json(adminEventFromId(id), { status: 201 });
    }
  }

  if (a === "events" && b && c === undefined) {
    requireAdmin(request);
    if (method === "GET") {
      return NextResponse.json(adminEventFromId(b));
    }
    if (method === "PUT") {
      const input = normalizeEventInput(await readJson(request));
      const result = run(
        `UPDATE events
         SET title = ?, slug = ?, url = ?, content = ?, date = ?, highlighted = ?, updated = ?
         WHERE id = ?`,
        input.title,
        input.slug,
        input.url,
        input.content,
        input.date,
        input.highlighted ? 1 : 0,
        nowPb(),
        b
      );
      if (result.changes === 0) fail(404, "Event not found");
      invalidateEvents();
      return NextResponse.json(adminEventFromId(b));
    }
    if (method === "DELETE") {
      const result = run("DELETE FROM events WHERE id = ?", b);
      if (result.changes === 0) fail(404, "Event not found");
      removeRecordDir("events", b);
      invalidateEvents();
      return NextResponse.json({ success: true });
    }
  }

  if (a === "events" && b && c === "images" && d === undefined && method === "POST") {
    requireAdmin(request);
    const event = adminEventFromId(b);
    const uploads = await readMultipartFiles(request);
    const saved: string[] = [];
    try {
      for (const upload of uploads) {
        saved.push(await saveImageFile("events", b, upload.originalName, upload.bytes));
      }
      const images = [...(event.image_files || []), ...saved];
      run("UPDATE events SET images = ?, updated = ? WHERE id = ?", JSON.stringify(images), nowPb(), b);
    } catch (error) {
      removeFiles("events", b, saved);
      throw error;
    }
    invalidateEvents();
    return NextResponse.json(adminEventFromId(b));
  }

  if (a === "events" && b && c === "images" && d === "order" && e === undefined && method === "PUT") {
    requireAdmin(request);
    const event = adminEventFromId(b);
    const input = await readJson(request);
    const nextImages = Array.isArray(input?.images) ? input.images.map(String) : [];
    const current = [...(event.image_files || [])];
    if (
      nextImages.length !== current.length ||
      new Set(nextImages).size !== current.length ||
      !current.every((item) => nextImages.includes(item))
    ) {
      fail(400, "Image list does not match the current images");
    }
    run("UPDATE events SET images = ?, updated = ? WHERE id = ?", JSON.stringify(nextImages), nowPb(), b);
    invalidateEvents();
    return NextResponse.json(adminEventFromId(b));
  }

  if (a === "events" && b && c === "images" && d && e === undefined && method === "DELETE") {
    requireAdmin(request);
    if (!isSafeComponent(d)) fail(400, "Invalid filename");
    const event = adminEventFromId(b);
    const current = [...(event.image_files || [])];
    if (!current.includes(d)) fail(404, "Image not found");
    const next = current.filter((item) => item !== d);
    run("UPDATE events SET images = ?, updated = ? WHERE id = ?", JSON.stringify(next), nowPb(), b);
    removeFiles("events", b, [d]);
    invalidateEvents();
    return NextResponse.json(adminEventFromId(b));
  }

  if (a === "team" && b === undefined) {
    requireAdmin(request);
    if (method === "GET") {
      const url = new URL(request.url);
      const page = Number(url.searchParams.get("page") || "1");
      const perPage = Number(url.searchParams.get("perPage") || "12");
      return NextResponse.json(listTeamAdminPage(page, perPage));
    }
    if (method === "POST") {
      const count = Number(get<{ count: number }>("SELECT COUNT(*) as count FROM team")?.count || 0);
      if (count >= MAX_TEAM_MEMBERS) fail(400, `Team member limit reached (max ${MAX_TEAM_MEMBERS}).`);
      const input = await readJson(request);
      const name = String(input?.name || "").trim();
      const role = String(input?.role || "").trim();
      if (!name || !role) fail(400, "Name and role are required");
      if (name.length > 200 || role.length > 200) fail(400, "Name or role is too long");
      const sortRow = get<{ next: number }>(
        "SELECT COALESCE(MAX(sort_order) + 1, 0) as next FROM team"
      );
      const sortOrder = Number.isFinite(Number(input?.sort_order))
        ? Number(input.sort_order)
        : Number(sortRow?.next || 0);
      const id = generateId();
      const now = nowPb();
      run(
        "INSERT INTO team (id, name, role, image, sort_order, created, updated) VALUES (?, ?, ?, NULL, ?, ?, ?)",
        id,
        name,
        role,
        sortOrder,
        now,
        now
      );
      invalidateTeam();
      return NextResponse.json(adminTeamFromId(id), { status: 201 });
    }
  }

  if (a === "team" && b && c === undefined) {
    requireAdmin(request);
    if (method === "GET") {
      return NextResponse.json(adminTeamFromId(b));
    }
    if (method === "PUT") {
      const existing = adminTeamFromId(b);
      const input = await readJson(request);
      const name = String(input?.name || "").trim();
      const role = String(input?.role || "").trim();
      if (!name || !role) fail(400, "Name and role are required");
      const sortOrder = Number.isFinite(Number(input?.sort_order))
        ? Number(input.sort_order)
        : existing.sort_order;
      run(
        "UPDATE team SET name = ?, role = ?, sort_order = ?, updated = ? WHERE id = ?",
        name,
        role,
        sortOrder,
        nowPb(),
        b
      );
      invalidateTeam();
      return NextResponse.json(adminTeamFromId(b));
    }
    if (method === "DELETE") {
      const result = run("DELETE FROM team WHERE id = ?", b);
      if (result.changes === 0) fail(404, "Team member not found");
      removeRecordDir("team", b);
      invalidateTeam();
      return NextResponse.json({ success: true });
    }
  }

  if (a === "team" && b && c === "image" && d === undefined) {
    requireAdmin(request);
    const existing = adminTeamFromId(b);
    if (method === "POST") {
      const uploads = await readMultipartFiles(request);
      if (uploads.length !== 1) fail(400, "Upload exactly one image");
      const filename = await saveImageFile("team", b, uploads[0].originalName, uploads[0].bytes);
      try {
        run("UPDATE team SET image = ?, updated = ? WHERE id = ?", filename, nowPb(), b);
      } catch (error) {
        removeFiles("team", b, [filename]);
        throw error;
      }
      if (existing.image_file && existing.image_file !== filename) {
        removeFiles("team", b, [existing.image_file]);
      }
      invalidateTeam();
      return NextResponse.json(adminTeamFromId(b));
    }
    if (method === "DELETE") {
      run("UPDATE team SET image = NULL, updated = ? WHERE id = ?", nowPb(), b);
      if (existing.image_file) removeFiles("team", b, [existing.image_file]);
      invalidateTeam();
      return NextResponse.json(adminTeamFromId(b));
    }
  }

  if (a === "popup" && b === undefined) {
    requireAdmin(request);
    if (method === "GET") {
      invalidatePopup();
      return NextResponse.json({ item: getPopup() });
    }
    if (method === "PUT") {
      const input = await readJson(request);
      const current = getPopup();
      if (current) {
        run(
          `UPDATE popup SET
             title = COALESCE(?, title),
             content = COALESCE(?, content),
             button_text = COALESCE(?, button_text),
             button_link = COALESCE(?, button_link),
             enabled = COALESCE(?, enabled),
             updated = ?
           WHERE id = ?`,
          typeof input?.title === "string" ? input.title : null,
          typeof input?.content === "string" ? input.content : null,
          typeof input?.button_text === "string" ? input.button_text : null,
          typeof input?.button_link === "string" ? input.button_link : null,
          typeof input?.enabled === "boolean" ? (input.enabled ? 1 : 0) : null,
          nowPb(),
          current.id
        );
      } else {
        const id = generateId();
        const now = nowPb();
        run(
          `INSERT INTO popup (id, title, content, button_text, button_link, enabled, created, updated)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          id,
          String(input?.title || ""),
          String(input?.content || ""),
          String(input?.button_text || ""),
          String(input?.button_link || ""),
          input?.enabled ? 1 : 0,
          now,
          now
        );
      }
      invalidatePopup();
      return NextResponse.json({ item: getPopup() });
    }
  }

  if (a === "content-images" && b === undefined && method === "POST") {
    requireAdmin(request);
    const uploads = await readMultipartFiles(request);
    if (uploads.length !== 1) fail(400, "Upload exactly one image");
    const filename = await saveImageFile("content", "inline", uploads[0].originalName, uploads[0].bytes);
    return NextResponse.json({
      url: `/api/files/content/inline/${filename}`,
      filename,
    });
  }

  if (a === "export" && b === undefined && method === "GET") {
    requireAdmin(request);
    const { buffer, filename } = exportBackup();
    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "x-backup-encrypted": "true",
      },
    });
  }

  if (a === "import" && b === undefined && method === "POST") {
    requireAdmin(request);
    let form: FormData;
    try {
      form = await request.formData();
    } catch (error) {
      fail(400, `Invalid upload: ${(error as Error).message}`);
    }
    const fileEntry = form.get("file");
    if (!(fileEntry instanceof File)) {
      throw new HttpError(400, "No backup file provided");
    }
    const file: File = fileEntry;
    if (file.size === 0) fail(400, "Backup file is empty");
    if (file.size > 100 * 1024 * 1024) fail(400, "Backup too large (max 100 MB)");
    const passwordValue = form.get("password");
    const password = typeof passwordValue === "string" ? passwordValue.trim() : "";
    if (!password) fail(400, "Enter the password used when the backup was exported.");
    const result = importBackup(Buffer.from(await file.arrayBuffer()), password);
    invalidateAllContent();
    const active = getSettings();
    return withCookie(
      200,
      clearCookieHeader(secureForRequest(request, active)),
      result
    );
  }

  fail(404, "Not found");
}

type RouteContext = { params: Promise<{ path: string[] }> };

async function invoke(request: Request, context: RouteContext) {
  try {
    const { path } = await context.params;
    return await handle(request, path);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function GET(request: Request, context: RouteContext) {
  return invoke(request, context);
}

export async function POST(request: Request, context: RouteContext) {
  return invoke(request, context);
}

export async function PUT(request: Request, context: RouteContext) {
  return invoke(request, context);
}

export async function DELETE(request: Request, context: RouteContext) {
  return invoke(request, context);
}
