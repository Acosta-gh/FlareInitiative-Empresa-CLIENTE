import { api, apiFetchRaw } from "./api.js";
import { $, downloadBlob, toast, showLoginView } from "./ui.js";
import { closeEventEditor } from "./events.js";
import { closeTeamEditor } from "./team.js";

function updateImportButtonState() {
  const button = $("#import-backup-btn");
  if (!button) return;
  button.disabled = ($("#import-backup-input")?.files?.length || 0) === 0;
}

function updateImportConfirmState() {
  const button = $("#confirm-import-backup");
  if (!button) return;
  button.disabled = !$("#import-backup-password")?.value.trim();
}

function setImportError(message) {
  const errorElement = $("#import-backup-error");
  errorElement.textContent = message || "";
  errorElement.classList.toggle("hidden", !message);
}

function openImportBackupModal() {
  const input = $("#import-backup-input");
  if (!input.files.length) {
    toast("Choose a backup file first", true);
    return;
  }
  $("#import-backup-password").value = "";
  $("#import-backup-password").type = "password";
  $("#toggle-import-password").textContent = "Show";
  $("#toggle-import-password").setAttribute("aria-label", "Show password");
  setImportError("");
  updateImportConfirmState();
  $("#import-backup-modal").classList.remove("hidden");
  document.body.style.overflow = "hidden";
  $("#import-backup-password").focus();
}

function closeImportModal() {
  const modal = $("#import-backup-modal");
  if (!modal) return;
  modal.classList.add("hidden");
  document.body.style.overflow = "";
}

async function exportBackup() {
  const button = $("#export-backup-btn");
  button.disabled = true;
  try {
    const response = await apiFetchRaw("/api/admin/export");
    if (!response.ok) throw new Error("Could not generate the backup");
    const blob = await response.blob();
    const disposition = response.headers.get("content-disposition") || "";
    const match = disposition.match(/filename="?([^";]+)"?/i);
    const filename = match ? match[1] : "flare-backup.zip.enc";
    downloadBlob(blob, filename);
    toast("Backup downloaded");
  } catch (error) {
    toast(error.message, true);
  } finally {
    button.disabled = false;
  }
}

async function submitImportBackup() {
  const input = $("#import-backup-input");
  if (!input.files.length) return;
  const backupPassword = $("#import-backup-password").value.trim();
  setImportError("");
  if (!backupPassword) {
    setImportError("Enter the password used when the backup was exported.");
    return;
  }

  const formData = new FormData();
  formData.append("file", input.files[0]);
  formData.append("password", backupPassword);
  const button = $("#confirm-import-backup");
  button.disabled = true;
  try {
    const result = await api("/api/admin/import", { method: "POST", body: formData });
    const imported = result.imported || {};
    const summary = `${imported.events || 0} events, ${imported.team || 0} team members, ${imported.subscribers || 0} subscribers, ${imported.uploads || 0} images`;
    input.value = "";
    closeImportModal();
    updateImportButtonState();
    closeEventEditor();
    closeTeamEditor();
    showLoginView(
      `Backup restored (${summary}). Sign in with the password used to create this backup (it is now the active admin password).`
    );
  } catch (error) {
    setImportError(error.message);
    toast(error.message, true);
    updateImportConfirmState();
  }
}

export function initBackup() {
  $("#export-backup-btn").addEventListener("click", exportBackup);
  $("#import-backup-btn").addEventListener("click", openImportBackupModal);
  $("#import-backup-input").addEventListener("change", updateImportButtonState);
  $("#cancel-import-backup").addEventListener("click", closeImportModal);
  $("#confirm-import-backup").addEventListener("click", submitImportBackup);
  $("#import-backup-password").addEventListener("input", updateImportConfirmState);
  $("#import-backup-modal").addEventListener("click", (event) => {
    if (event.target === $("#import-backup-modal")) closeImportModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !$("#import-backup-modal").classList.contains("hidden")) {
      closeImportModal();
    }
  });
  $("#toggle-import-password").addEventListener("click", () => {
    const input = $("#import-backup-password");
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    $("#toggle-import-password").textContent = show ? "Hide" : "Show";
    $("#toggle-import-password").setAttribute("aria-label", show ? "Hide password" : "Show password");
  });
}
