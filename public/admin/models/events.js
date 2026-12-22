import { api, jsonRequest } from "./api.js";

export function listEvents() {
  return api("/api/admin/events");
}

export function getEvent(id) {
  return api(`/api/admin/events/${encodeURIComponent(id)}`);
}

export function createEvent(payload) {
  return api("/api/admin/events", jsonRequest("POST", payload));
}

export function updateEvent(id, payload) {
  return api(`/api/admin/events/${encodeURIComponent(id)}`, jsonRequest("PUT", payload));
}

export function deleteEvent(id) {
  return api(`/api/admin/events/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export function uploadEventImages(id, files) {
  const formData = new FormData();
  files.forEach((file) => formData.append("file", file));
  return api(`/api/admin/events/${encodeURIComponent(id)}/images`, {
    method: "POST",
    body: formData,
  });
}

export function reorderEventImages(id, images) {
  return api(
    `/api/admin/events/${encodeURIComponent(id)}/images/order`,
    jsonRequest("PUT", { images })
  );
}

export function deleteEventImage(id, filename) {
  return api(
    `/api/admin/events/${encodeURIComponent(id)}/images/${encodeURIComponent(filename)}`,
    { method: "DELETE" }
  );
}
