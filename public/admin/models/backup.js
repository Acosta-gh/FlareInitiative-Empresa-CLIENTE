import { api, apiFetchRaw } from "./api.js";

export async function downloadBackup() {
  const response = await apiFetchRaw("/api/admin/export");
  if (!response.ok) throw new Error("Could not generate the backup");
  const blob = await response.blob();
  const disposition = response.headers.get("content-disposition") || "";
  const match = disposition.match(/filename="?([^";]+)"?/i);
  const filename = match ? match[1] : "flare-backup.zip.enc";
  return { blob, filename };
}

export function importBackup(file, password) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("password", password);
  return api("/api/admin/import", { method: "POST", body: formData });
}
