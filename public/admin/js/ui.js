export const $ = (selector) => document.querySelector(selector);

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);
}

let toastTimer = null;

export function toast(message, isError = false) {
  const element = $("#toast");
  if (!element) return;
  element.textContent = message;
  element.classList.toggle("error", isError);
  element.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => element.classList.remove("show"), 3200);
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function showLoginView(message = "") {
  const modal = $("#import-backup-modal");
  if (modal) {
    modal.classList.add("hidden");
    document.body.style.overflow = "";
  }
  $("#app-view").classList.add("hidden");
  $("#login-view").classList.remove("hidden");
  $("#login-error").classList.add("hidden");
  const messageElement = $("#login-message");
  messageElement.textContent = message;
  messageElement.classList.toggle("hidden", !message);
  $("#login-password").value = "";
  $("#login-password").focus();
}

export function showAppView() {
  $("#login-view").classList.add("hidden");
  $("#app-view").classList.remove("hidden");
}

export function setActiveTab(tab) {
  document.querySelectorAll(".tab").forEach((button) => {
    button.classList.toggle("active", button.dataset.tab === tab);
  });
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("hidden", panel.id !== `tab-${tab}`);
  });
}

export function setLoginError(message) {
  const errorElement = $("#login-error");
  errorElement.textContent = message || "";
  errorElement.classList.toggle("hidden", !message);
}

export function hideLoginError() {
  setLoginError("");
}
