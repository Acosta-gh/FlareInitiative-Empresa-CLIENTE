import { $ } from "./dom.js";

export function fillSettingsForm(data) {
  $("#settings-session-secret").value = "";
  $("#settings-cookie-secure").checked = Boolean(data.cookie_secure_force);
}

export function readSettingsForm() {
  const payload = {
    cookie_secure_force: $("#settings-cookie-secure").checked,
  };
  const sessionSecret = $("#settings-session-secret").value.trim();
  if (sessionSecret) payload.session_secret = sessionSecret;
  return payload;
}

export function readChangePasswordForm() {
  return {
    currentPassword: $("#change-current-password").value,
    newPassword: $("#change-new-password").value,
    confirmPassword: $("#change-confirm-password").value,
  };
}

export function resetChangePasswordForm() {
  $("#change-password-form").reset();
}
