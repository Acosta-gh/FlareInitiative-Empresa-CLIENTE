import { api, jsonRequest } from "./api.js";
import { $, toast } from "./ui.js";

export async function loadSettings() {
  try {
    const data = await api("/api/admin/settings");
    $("#settings-session-secret").value = "";
    $("#settings-cookie-secure").checked = Boolean(data.cookie_secure_force);
  } catch (error) {
    toast(error.message, true);
  }
}

async function saveSettings(formEvent) {
  formEvent.preventDefault();
  const payload = {
    cookie_secure_force: $("#settings-cookie-secure").checked,
  };
  const sessionSecret = $("#settings-session-secret").value.trim();
  if (sessionSecret) payload.session_secret = sessionSecret;

  try {
    await api("/api/admin/settings", jsonRequest("PUT", payload));
    toast("Settings saved");
    await loadSettings();
  } catch (error) {
    toast(error.message, true);
  }
}

async function changePassword(formEvent) {
  formEvent.preventDefault();
  const currentPassword = $("#change-current-password").value;
  const newPassword = $("#change-new-password").value;
  const confirmPassword = $("#change-confirm-password").value;

  if (newPassword.length < 8) {
    toast("New password must be at least 8 characters", true);
    return;
  }
  if (newPassword !== confirmPassword) {
    toast("New passwords do not match", true);
    return;
  }

  try {
    await api(
      "/api/admin/password",
      jsonRequest("POST", {
        current_password: currentPassword,
        new_password: newPassword,
      })
    );
    $("#change-password-form").reset();
    toast("Password changed. New backups will be encrypted with the new password.");
  } catch (error) {
    toast(error.message, true);
  }
}

export function initSettings() {
  $("#settings-form").addEventListener("submit", saveSettings);
  $("#change-password-form").addEventListener("submit", changePassword);
}
