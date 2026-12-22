import * as settingsModel from "../models/settings.js";
import { $, toast } from "../views/dom.js";
import {
  fillSettingsForm,
  readChangePasswordForm,
  readSettingsForm,
  resetChangePasswordForm,
} from "../views/settingsView.js";

export async function loadSettings() {
  try {
    const data = await settingsModel.getSettings();
    fillSettingsForm(data);
  } catch (error) {
    toast(error.message, true);
  }
}

async function saveSettings(formEvent) {
  formEvent.preventDefault();
  const payload = readSettingsForm();
  try {
    await settingsModel.updateSettings(payload);
    toast("Settings saved");
    await loadSettings();
  } catch (error) {
    toast(error.message, true);
  }
}

async function changePassword(formEvent) {
  formEvent.preventDefault();
  const { currentPassword, newPassword, confirmPassword } = readChangePasswordForm();

  if (newPassword.length < 8) {
    toast("New password must be at least 8 characters", true);
    return;
  }
  if (newPassword !== confirmPassword) {
    toast("New passwords do not match", true);
    return;
  }

  try {
    await settingsModel.changePassword({
      current_password: currentPassword,
      new_password: newPassword,
    });
    resetChangePasswordForm();
    toast("Password changed. New backups will be encrypted with the new password.");
  } catch (error) {
    toast(error.message, true);
  }
}

export function initSettingsController() {
  $("#settings-form").addEventListener("submit", saveSettings);
  $("#change-password-form").addEventListener("submit", changePassword);
}
