import { $ } from "./dom.js";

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
