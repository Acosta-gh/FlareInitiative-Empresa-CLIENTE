import { api, jsonRequest } from "./api.js";

export function listTeam() {
  return api("/api/admin/team");
}

export function getTeamMember(id) {
  return api(`/api/admin/team/${encodeURIComponent(id)}`);
}

export function createTeamMember(payload) {
  return api("/api/admin/team", jsonRequest("POST", payload));
}

export function updateTeamMember(id, payload) {
  return api(`/api/admin/team/${encodeURIComponent(id)}`, jsonRequest("PUT", payload));
}

export function deleteTeamMember(id) {
  return api(`/api/admin/team/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export function uploadTeamImage(id, file) {
  const formData = new FormData();
  formData.append("file", file);
  return api(`/api/admin/team/${encodeURIComponent(id)}/image`, {
    method: "POST",
    body: formData,
  });
}

export function deleteTeamImage(id) {
  return api(`/api/admin/team/${encodeURIComponent(id)}/image`, { method: "DELETE" });
}
