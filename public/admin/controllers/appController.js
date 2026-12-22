import { setUnauthorizedHandler } from "../models/api.js";
import { getSession, login, logout } from "../models/auth.js";
import { state } from "../models/state.js";
import { $ } from "../views/dom.js";
import {
  hideLoginError,
  setActiveTab,
  setLoginError,
  showAppView,
  showLoginView,
} from "../views/shellView.js";
import { initializeRichEditors } from "../views/richEditor.js";
import {
  initEventsController,
  loadEvents,
} from "./eventsController.js";
import {
  initTeamController,
  loadTeam,
} from "./teamController.js";
import {
  initPopupController,
  loadPopup,
} from "./popupController.js";
import {
  initSubscribersController,
  loadSubscribers,
} from "./subscribersController.js";
import {
  initNewsletterController,
  loadNewsletter,
} from "./newsletterController.js";
import {
  initSettingsController,
  loadSettings,
} from "./settingsController.js";
import { initBackupController } from "./backupController.js";

function switchTab(tab) {
  state.tab = tab;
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
  initEventsController();
  initTeamController();
  initPopupController();
  initSubscribersController();
  initNewsletterController();
  initSettingsController();
  initBackupController();

  $("#login-form").addEventListener("submit", async (formEvent) => {
    formEvent.preventDefault();
    hideLoginError();
    try {
      await login($("#login-password").value);
      showAppView();
      switchTab(state.tab);
    } catch (error) {
      setLoginError(error.message);
    }
  });

  $("#logout-btn").addEventListener("click", async () => {
    try {
      await logout();
    } catch {}
    showLoginView();
  });

  document.querySelectorAll(".tab").forEach((button) => {
    button.addEventListener("click", () => switchTab(button.dataset.tab));
  });

  try {
    const session = await getSession();
    if (session.authenticated) {
      showAppView();
      switchTab(state.tab);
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
