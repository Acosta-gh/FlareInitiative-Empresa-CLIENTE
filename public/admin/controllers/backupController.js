import { resetContentState } from "../models/state.js";
import * as backupModel from "../models/backup.js";
import { $, downloadBlob, toast } from "../views/dom.js";
import { showLoginView } from "../views/shellView.js";
import {
  clearImportForm,
  closeImportBackupModal,
  getImportPassword,
  getSelectedBackupFile,
  isImportModalOpen,
  openImportBackupModal,
  setImportConfirmBusy,
  setImportError,
  toggleImportPasswordVisibility,
  updateImportButtonState,
  updateImportConfirmState,
} from "../views/backupView.js";
import { closeEventEditor } from "./eventsController.js";
import { closeTeamEditor } from "./teamController.js";

async function exportBackup() {
  const button = $("#export-backup-btn");
  button.disabled = true;
  try {
    const { blob, filename } = await backupModel.downloadBackup();
    downloadBlob(blob, filename);
    toast("Backup downloaded");
  } catch (error) {
    toast(error.message, true);
  } finally {
    button.disabled = false;
  }
}

async function submitImportBackup() {
  const file = getSelectedBackupFile();
  if (!file) return;
  const backupPassword = getImportPassword();
  setImportError("");
  if (!backupPassword) {
    setImportError("Enter the password used when the backup was exported.");
    return;
  }

  setImportConfirmBusy(true);
  try {
    const result = await backupModel.importBackup(file, backupPassword);
    const imported = result.imported || {};
    const summary = `${imported.events || 0} events, ${imported.team || 0} team members, ${imported.subscribers || 0} subscribers, ${imported.uploads || 0} images`;
    clearImportForm();
    closeImportBackupModal();
    setImportConfirmBusy(false);
    resetContentState();
    closeEventEditor();
    closeTeamEditor();
    showLoginView(
      `Backup restored (${summary}). Sign in with the password used to create this backup (it is now the active admin password).`
    );
  } catch (error) {
    setImportError(error.message);
    toast(error.message, true);
    setImportConfirmBusy(false);
  }
}

export function initBackupController() {
  $("#export-backup-btn").addEventListener("click", exportBackup);
  $("#import-backup-btn").addEventListener("click", openImportBackupModal);
  $("#import-backup-input").addEventListener("change", updateImportButtonState);
  $("#cancel-import-backup").addEventListener("click", closeImportBackupModal);
  $("#confirm-import-backup").addEventListener("click", submitImportBackup);
  $("#import-backup-password").addEventListener("input", updateImportConfirmState);
  $("#import-backup-modal").addEventListener("click", (event) => {
    if (event.target === $("#import-backup-modal")) closeImportBackupModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isImportModalOpen()) closeImportBackupModal();
  });
  $("#toggle-import-password").addEventListener("click", toggleImportPasswordVisibility);
}
