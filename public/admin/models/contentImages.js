import { api } from "./api.js";

export function uploadContentImage(file) {
  const formData = new FormData();
  formData.append("file", file);
  return api("/api/admin/content-images", { method: "POST", body: formData });
}
