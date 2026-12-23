import { all, get } from "./db";

export type PublicEvent = {
  id: string;
  title: string;
  slug: string | null;
  url: string | null;
  content: string | null;
  date: string;
  highlighted: boolean;
  images: string[];
  created: string;
  updated: string;
};

export type AdminEvent = PublicEvent & {
  image_files: string[];
};

export type PublicTeamMember = {
  id: string;
  name: string;
  role: string;
  image: string | null;
  image_file: string | null;
  sort_order: number;
  created: string;
  updated: string;
};

export type PopupRecord = {
  id: string;
  title: string | null;
  content: string | null;
  button_text: string | null;
  button_link: string | null;
  enabled: boolean;
  created: string;
  updated: string;
};

export function parseImages(raw: unknown): string[] {
  if (typeof raw !== "string" || !raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export function fileUrl(collection: string, recordId: string, filename: string): string {
  return `/api/files/${collection}/${recordId}/${filename}`;
}

function rowToEvent(row: any): PublicEvent {
  const files = parseImages(row.images);
  return {
    id: row.id,
    title: row.title,
    slug: row.slug || null,
    url: row.url || null,
    content: row.content || null,
    date: row.date,
    highlighted: Boolean(row.highlighted),
    images: files.map((filename) => fileUrl("events", row.id, filename)),
    created: row.created,
    updated: row.updated,
  };
}

export function rowToAdminEvent(row: any): AdminEvent {
  const base = rowToEvent(row);
  return { ...base, image_files: parseImages(row.images) };
}

export function rowToTeam(row: any): PublicTeamMember {
  const imageFile = row.image && String(row.image).trim() ? String(row.image) : null;
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    image: imageFile ? fileUrl("team", row.id, imageFile) : null,
    image_file: imageFile,
    sort_order: Number(row.sort_order || 0),
    created: row.created,
    updated: row.updated,
  };
}

export function rowToPopup(row: any): PopupRecord {
  return {
    id: row.id,
    title: row.title ?? "",
    content: row.content ?? "",
    button_text: row.button_text ?? "",
    button_link: row.button_link ?? "",
    enabled: Boolean(row.enabled),
    created: row.created,
    updated: row.updated,
  };
}

export function listEventsPage(page = 1, perPage = 33) {
  const safePage = Math.max(1, Math.floor(Number(page) || 1));
  const safePerPage = Math.min(100, Math.max(1, Math.floor(Number(perPage) || 33)));
  const offset = (safePage - 1) * safePerPage;
  const totalRow = get<{ count: number }>("SELECT COUNT(*) as count FROM events");
  const totalItems = Number(totalRow?.count || 0);
  const rows = all(
    `SELECT id, title, slug, url, content, date, highlighted, images, created, updated
     FROM events ORDER BY date ASC, created ASC LIMIT ? OFFSET ?`,
    safePerPage,
    offset
  );
  return {
    items: rows.map(rowToEvent),
    page: safePage,
    perPage: safePerPage,
    totalItems,
    totalPages: totalItems === 0 ? 0 : Math.ceil(totalItems / safePerPage),
  };
}

export function getEventBySlug(slug: string): PublicEvent | null {
  const row = get(
    `SELECT id, title, slug, url, content, date, highlighted, images, created, updated
     FROM events WHERE slug = ?`,
    slug
  );
  return row ? rowToEvent(row) : null;
}

export function getEventByIdAdmin(id: string): AdminEvent | null {
  const row = get(
    `SELECT id, title, slug, url, content, date, highlighted, images, created, updated
     FROM events WHERE id = ?`,
    id
  );
  return row ? rowToAdminEvent(row) : null;
}

export function listEventsAdminPage(page = 1, perPage = 10) {
  const safePage = Math.max(1, Math.floor(Number(page) || 1));
  const safePerPage = Math.min(100, Math.max(1, Math.floor(Number(perPage) || 10)));
  const offset = (safePage - 1) * safePerPage;
  const totalItems = Number(get<{ count: number }>("SELECT COUNT(*) as count FROM events")?.count || 0);
  const items = all(
    `SELECT id, title, slug, url, content, date, highlighted, images, created, updated
     FROM events ORDER BY date DESC, created DESC LIMIT ? OFFSET ?`,
    safePerPage,
    offset
  ).map(rowToAdminEvent);
  return {
    items,
    page: safePage,
    perPage: safePerPage,
    totalItems,
    totalPages: totalItems === 0 ? 0 : Math.ceil(totalItems / safePerPage),
  };
}

export function listTeam(): PublicTeamMember[] {
  return all(
    `SELECT id, name, role, image, sort_order, created, updated
     FROM team ORDER BY sort_order ASC, created ASC`
  ).map(rowToTeam);
}

export function listTeamAdminPage(page = 1, perPage = 12) {
  const safePage = Math.max(1, Math.floor(Number(page) || 1));
  const safePerPage = Math.min(100, Math.max(1, Math.floor(Number(perPage) || 12)));
  const offset = (safePage - 1) * safePerPage;
  const totalItems = Number(get<{ count: number }>("SELECT COUNT(*) as count FROM team")?.count || 0);
  const items = all(
    `SELECT id, name, role, image, sort_order, created, updated
     FROM team ORDER BY sort_order ASC, created ASC LIMIT ? OFFSET ?`,
    safePerPage,
    offset
  ).map(rowToTeam);
  return {
    items,
    page: safePage,
    perPage: safePerPage,
    totalItems,
    totalPages: totalItems === 0 ? 0 : Math.ceil(totalItems / safePerPage),
  };
}

export function getTeamById(id: string): PublicTeamMember | null {
  const row = get(
    "SELECT id, name, role, image, sort_order, created, updated FROM team WHERE id = ?",
    id
  );
  return row ? rowToTeam(row) : null;
}

export function getPopup(): PopupRecord | null {
  const row = get(
    "SELECT id, title, content, button_text, button_link, enabled, created, updated FROM popup ORDER BY created ASC LIMIT 1"
  );
  return row ? rowToPopup(row) : null;
}

export function listSubscribers(page = 1, perPage = 50, search = "") {
  const safePage = Math.max(1, Math.floor(Number(page) || 1));
  const safePerPage = Math.min(200, Math.max(1, Math.floor(Number(perPage) || 50)));
  const offset = (safePage - 1) * safePerPage;
  const q = String(search || "").trim();
  const pattern = `%${q.replace(/[%_]/g, "")}%`;

  const totalItems = q
    ? Number(get<{ count: number }>("SELECT COUNT(*) as count FROM subscribers WHERE lower(email) LIKE lower(?)", pattern)?.count || 0)
    : Number(get<{ count: number }>("SELECT COUNT(*) as count FROM subscribers")?.count || 0);

  const rows = q
    ? all(
        "SELECT id, email, created, updated FROM subscribers WHERE lower(email) LIKE lower(?) ORDER BY created DESC LIMIT ? OFFSET ?",
        pattern,
        safePerPage,
        offset
      )
    : all(
        "SELECT id, email, created, updated FROM subscribers ORDER BY created DESC LIMIT ? OFFSET ?",
        safePerPage,
        offset
      );

  return {
    items: rows.map((row) => ({
      id: row.id,
      email: row.email,
      created: row.created,
      updated: row.updated,
    })),
    page: safePage,
    perPage: safePerPage,
    totalItems,
    totalPages: totalItems === 0 ? 0 : Math.ceil(totalItems / safePerPage),
  };
}
