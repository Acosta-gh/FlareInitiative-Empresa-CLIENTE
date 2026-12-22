import { api, jsonRequest } from "./api.js";

export function getNewsletter() {
  return api("/api/admin/newsletter");
}

export function updateNewsletter(payload) {
  return api("/api/admin/newsletter", jsonRequest("PUT", payload));
}
