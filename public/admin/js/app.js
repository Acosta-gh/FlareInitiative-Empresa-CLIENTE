import { api, setUnauthorizedHandler } from "./api.js";
import {
  $,
  hideLoginError,
  setActiveTab,
  setLoginError,
  showAppView,
  showLoginView,
} from "./ui.js";
import { initializeRichEditors } from "./richEditor.js";
import { initEvents, loadEvents } from "./events.js";
import { initTeam, loadTeam } from "./team.js";
import { initPopup, loadPopup } from "./popup.js";
import { initSubscribers, loadSubscribers } from "./subscribers.js";
import { initNewsletter, loadNewsletter } from "./newsletter.js";
import { initSettings, loadSettings } from "./settings.js";
import { initBackup } from "./backup.js";
import { loadLimits } from "./limits.js";

let currentTab = "events";

function switchTab(tab) {
  currentTab = tab;
  setActiveTab(tab);
  if (tab === "events") loadEvents();
  if (tab === "team") loadTeam();
  if (tab === "popup") loadPopup();
  if (tab === "subscribers") loadSubscribers();
  if (tab === "newsletter") loadNewsletter();
  if (tab === "settings") loadSettings();
}

async function init() {
  setUnauthorizedHandler(() => showLoginView());

  initializeRichEditors();
  initEvents();
  initTeam();
  initPopup();
  initSubscribers();
  initNewsletter();
  initSettings();
  initBackup();

  $("#login-form").addEventListener("submit", async (formEvent) => {
    formEvent.preventDefault();
    hideLoginError();
    try {
      await api("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: $("#login-password").value }),
      });
      showAppView();
      switchTab(currentTab);
      loadLimits();
    } catch (error) {
      setLoginError(error.message);
    }
  });

  $("#logout-btn").addEventListener("click", async () => {
    try {
      await api("/api/admin/logout", { method: "POST" });
    } catch {}
    showLoginView();
  });

  document.querySelectorAll(".tab").forEach((button) => {
    button.addEventListener("click", () => switchTab(button.dataset.tab));
  });

  try {
    const session = await api("/api/admin/me");
    if (session.authenticated) {
      showAppView();
      switchTab(currentTab);
      loadLimits();
    } else {
      showLoginView();
    }
  } catch {
    showLoginView();
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
