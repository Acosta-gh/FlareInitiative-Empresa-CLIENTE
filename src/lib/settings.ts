import { get, initDefaultSettings, run } from "./db";
import { generateSecretHex } from "./util";

export type AppSettings = {
  adminPassword: string;
  sessionSecret: string;
  cookieSecureForce: boolean;
};

type AppSettingsRow = {
  admin_password: string;
  session_secret: string;
  cookie_secure_force: number;
};

function seedSettings(): AppSettings {
  const adminPassword = (process.env.ADMIN_PASSWORD || "").trim();
  if (!adminPassword) {
    throw new Error("ADMIN_PASSWORD is required on first run (or restore an existing /data volume)");
  }

  let sessionSecret = (process.env.SESSION_SECRET || "").trim();
  if (!sessionSecret) {
    sessionSecret = generateSecretHex(32);
  } else if (sessionSecret.length < 16) {
    throw new Error("SESSION_SECRET must be at least 16 characters on first run");
  }

  const cookieSecureForce = ["true", "1", "yes"].includes(
    String(process.env.COOKIE_SECURE || "").trim().toLowerCase()
  );

  initDefaultSettings(adminPassword, sessionSecret, cookieSecureForce);
  return { adminPassword, sessionSecret, cookieSecureForce };
}

export function getSettings(): AppSettings {
  const row = get<AppSettingsRow>(
    "SELECT admin_password, session_secret, cookie_secure_force FROM app_settings WHERE id = 1"
  );
  if (!row) return seedSettings();
  return {
    adminPassword: row.admin_password,
    sessionSecret: row.session_secret,
    cookieSecureForce: Boolean(row.cookie_secure_force),
  };
}

export function saveSettings(settings: AppSettings) {
  run(
    `INSERT INTO app_settings (id, admin_password, session_secret, cookie_secure_force, updated_at)
     VALUES (1, ?, ?, ?, datetime('now'))
     ON CONFLICT(id) DO UPDATE SET
       admin_password = excluded.admin_password,
       session_secret = excluded.session_secret,
       cookie_secure_force = excluded.cookie_secure_force,
       updated_at = excluded.updated_at`,
    settings.adminPassword,
    settings.sessionSecret,
    settings.cookieSecureForce ? 1 : 0
  );
}
