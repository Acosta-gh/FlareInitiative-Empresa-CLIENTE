import { $, toast } from "./dom.js";

export function updateImportButtonState() {
  const button = $("#import-backup-btn");
  if (!button) return;
  const hasFile = ($("#import-backup-input")?.files?.length || 0) > 0;
  button.disabled = !hasFile;
}

export function updateImportConfirmState() {
  const button = $("#confirm-import-backup");
  if (!button) return;
  const hasPassword = Boolean($("#import-backup-password")?.value.trim());
  button.disabled = !hasPassword;
}

export function setImportConfirmBusy(busy) {
  const button = $("#confirm-import-backup");
  if (!button) return;
  if (busy) button.disabled = true;
  else updateImportConfirmState();
}

export function openImportBackupModal() {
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

export function closeImportBackupModal() {
  const modal = $("#import-backup-modal");
  if (!modal) return;
  modal.classList.add("hidden");
  document.body.style.overflow = "";
}

export function isImportModalOpen() {
  return !$("#import-backup-modal").classList.contains("hidden");
}

export function setImportError(message) {
  const errorElement = $("#import-backup-error");
  errorElement.textContent = message || "";
  errorElement.classList.toggle("hidden", !message);
}

export function getSelectedBackupFile() {
  return $("#import-backup-input").files[0] || null;
}

export function getImportPassword() {
  return $("#import-backup-password").value.trim();
}

export function clearImportForm() {
  $("#import-backup-input").value = "";
  $("#import-backup-password").value = "";
  $("#import-backup-password").type = "password";
  $("#toggle-import-password").textContent = "Show";
  $("#toggle-import-password").setAttribute("aria-label", "Show password");
  updateImportButtonState();
}

export function toggleImportPasswordVisibility() {
  const input = $("#import-backup-password");
  const button = $("#toggle-import-password");
  const show = input.type === "password";
  input.type = show ? "text" : "password";
  button.textContent = show ? "Hide" : "Show";
  button.setAttribute("aria-label", show ? "Hide password" : "Show password");
}
