import { api, jsonRequest } from "./api.js";

export function getSettings() {
  return api("/api/admin/settings");
}

export function updateSettings(payload) {
  return api("/api/admin/settings", jsonRequest("PUT", payload));
}

export function changePassword(payload) {
  return api("/api/admin/password", jsonRequest("POST", payload));
}
