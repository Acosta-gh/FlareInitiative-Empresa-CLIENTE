import { api, jsonRequest } from "./api.js";

export function getSession() {
  return api("/api/admin/me");
}

export function login(password) {
  return api("/api/admin/login", jsonRequest("POST", { password }));
}

export function logout() {
  return api("/api/admin/logout", { method: "POST" });
}
