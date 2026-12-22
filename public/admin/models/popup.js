import { api, jsonRequest } from "./api.js";

export function getPopup() {
  return api("/api/admin/popup");
}

export function updatePopup(payload) {
  return api("/api/admin/popup", jsonRequest("PUT", payload));
}
