let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export function notifyUnauthorized() {
  if (typeof unauthorizedHandler === "function") unauthorizedHandler();
}

export async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: "same-origin",
    ...options,
  });

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (response.status === 401 && path !== "/api/admin/login") {
    notifyUnauthorized();
    throw new Error("Session expired. Please sign in again.");
  }

  if (!response.ok) {
    const message = typeof data === "object" && data?.error ? data.error : "Request failed";
    throw new Error(message);
  }
  return data;
}

export function jsonRequest(method, body) {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

export async function apiFetchRaw(path, options = {}) {
  const response = await fetch(path, {
    credentials: "same-origin",
    ...options,
  });
  if (response.status === 401) {
    notifyUnauthorized();
    throw new Error("Session expired. Please sign in again.");
  }
  return response;
}
