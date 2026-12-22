import { api, jsonRequest } from "./api.js";

export function listSubscribers({ page, perPage, q }) {
  const params = new URLSearchParams({
    page: String(page || 1),
    perPage: String(perPage),
  });
  if (q) params.set("q", q);
  return api(`/api/admin/subscribers?${params.toString()}`);
}

export function addSubscriber(email) {
  return api("/api/admin/subscribers", jsonRequest("POST", { email }));
}

export function deleteSubscriber(id) {
  return api(`/api/admin/subscribers/${encodeURIComponent(id)}`, { method: "DELETE" });
}
