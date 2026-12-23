import { all, get, run } from "./db";
import { LimitError, MAX_SUBSCRIBERS } from "./limits";
import { generateId, htmlEscape, nowPb } from "./util";

export type NewsletterSettings = {
  enabled: boolean;
  collection_name: string;
  trigger: string;
  subject: string;
  from_name: string;
  from_email: string;
  template_html: string;
  resend_api_key: string | null;
};

export function loadNewsletterSettings(): NewsletterSettings {
  const row = get<any>(
    `SELECT enabled, collection_name, trigger, subject, from_name, from_email, template_html, resend_api_key
     FROM newsletter_settings WHERE id = 1`
  );
  if (!row) {
    throw new Error("Newsletter settings are not initialized");
  }
  return {
    enabled: Boolean(row.enabled),
    collection_name: row.collection_name || "events",
    trigger: row.trigger || "create",
    subject: row.subject || "Newsletter",
    from_name: row.from_name || "The Flare Initiative",
    from_email: row.from_email || "info@mail.flareinitiative.org",
    template_html: row.template_html || "",
    resend_api_key: row.resend_api_key && String(row.resend_api_key).trim() ? String(row.resend_api_key) : null,
  };
}

export function saveNewsletterSettings(settings: NewsletterSettings) {
  run(
    `UPDATE newsletter_settings
     SET enabled = ?, subject = ?, from_name = ?, from_email = ?, template_html = ?, resend_api_key = ?
     WHERE id = 1`,
    settings.enabled ? 1 : 0,
    settings.subject,
    settings.from_name,
    settings.from_email,
    settings.template_html,
    settings.resend_api_key
  );
}

export function renderTemplate(template: string, title: string, date: string, slug: string): string {
  const displayDate = String(date || "").split(/[ T]/)[0] || String(date || "");
  return template
    .replace(/\{\{title\}\}/g, htmlEscape(title))
    .replace(/\{\{date\}\}/g, htmlEscape(displayDate))
    .replace(/\{\{slug\}\}/g, htmlEscape(slug));
}

export function addSubscriber(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  const existing = get<{ id: string }>(
    "SELECT id FROM subscribers WHERE lower(email) = lower(?)",
    normalized
  );
  if (existing) return false;
  const count = Number(get<{ count: number }>("SELECT COUNT(*) as count FROM subscribers")?.count || 0);
  if (count >= MAX_SUBSCRIBERS) {
    throw new LimitError(`Subscriber limit reached (max ${MAX_SUBSCRIBERS}).`);
  }
  const now = nowPb();
  run(
    "INSERT INTO subscribers (id, email, created, updated) VALUES (?, ?, ?, ?)",
    generateId(),
    normalized,
    now,
    now
  );
  return true;
}

export async function sendEventNewsletter(event: { title: string; date: string; slug: string }) {
  const settings = loadNewsletterSettings();
  if (!settings.enabled) {
    console.log(`[newsletter] disabled, skipping send for '${event.title}'`);
    return;
  }

  const subscribers = all<{ email: string }>("SELECT email FROM subscribers ORDER BY created ASC").map(
    (row) => row.email
  );
  if (subscribers.length === 0) {
    console.log(`[newsletter] no subscribers, skipping newsletter for '${event.title}'`);
    return;
  }

  const apiKey = settings.resend_api_key || process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn(`[newsletter] Resend API key is not configured, skipping newsletter for '${event.title}'`);
    return;
  }

  const html = renderTemplate(settings.template_html, event.title, event.date, event.slug);
  const from = `${settings.from_name} <${settings.from_email}>`;
  let sent = 0;

  for (let i = 0; i < subscribers.length; i += 100) {
    const chunk = subscribers.slice(i, i + 100);
    const payload = chunk.map((email) => ({
      from,
      to: [email],
      subject: settings.subject,
      html,
    }));

    const response = await fetch("https://api.resend.com/emails/batch", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(20000),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new Error(`Resend batch failed (${response.status}): ${detail}`);
    }
    sent += chunk.length;
  }

  console.log(`[newsletter] newsletter for '${event.title}' sent to ${sent} subscriber(s)`);
}
