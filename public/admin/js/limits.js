import { api } from "./api.js";
import { $ } from "./ui.js";

export const limitsState = {
  storage: { usedBytes: 0, maxBytes: 1024 * 1024 * 1024 },
  events: { used: 0, max: 250 },
  team: { used: 0, max: 100 },
  subscribers: { used: 0, max: 5000 },
};

export function formatBytes(bytes) {
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

export function isStorageFull() {
  return limitsState.storage.usedBytes >= limitsState.storage.maxBytes;
}

export function isStorageWarning() {
  return limitsState.storage.usedBytes >= limitsState.storage.maxBytes * 0.8;
}

function setDisabled(selector, disabled) {
  const element = $(selector);
  if (element) element.disabled = disabled;
}

function renderCounter(infoSelector, bannerSelector, label, itemName, used, max, fullMessage) {
  const info = $(infoSelector);
  if (info) {
    info.textContent = `${used} / ${max} ${label}`;
    info.classList.toggle("full", max > 0 && used >= max);
  }
  const banner = $(bannerSelector);
  const full = max > 0 && used >= max;
  if (banner) {
    banner.textContent = full ? fullMessage : "";
    banner.classList.toggle("hidden", !full);
  }
  return full;
}

export function renderLimits() {
  const { storage, events, team, subscribers } = limitsState;
  const percent = storage.maxBytes > 0 ? storage.usedBytes / storage.maxBytes : 0;
  const full = percent >= 1;
  const warn = percent >= 0.8 && !full;

  const status = $("#storage-status");
  if (status) {
    status.classList.remove("hidden", "warn", "full");
    status.textContent = `Storage: ${formatBytes(storage.usedBytes)} / ${formatBytes(storage.maxBytes)}`;
    status.title = `Total data and images: ${Math.round(percent * 100)}% used`;
    if (full) status.classList.add("full");
    else if (warn) status.classList.add("warn");
  }

  const eventsFull = renderCounter(
    "#events-limit-info",
    "#events-limit-banner",
    "events",
    "event",
    events.used,
    events.max,
    `Event limit reached (${events.max}/${events.max}). Delete an event before creating a new one.`
  );
  setDisabled("#new-event-btn", eventsFull);

  const teamFull = renderCounter(
    "#team-limit-info",
    "#team-limit-banner",
    "members",
    "member",
    team.used,
    team.max,
    `Team member limit reached (${team.max}/${team.max}). Delete a member before adding a new one.`
  );
  setDisabled("#new-team-btn", teamFull);

  const subscribersFull = renderCounter(
    "#subscribers-limit-info",
    "#subscribers-limit-banner",
    "subscribers",
    "subscriber",
    subscribers.used,
    subscribers.max,
    `Subscriber limit reached (${subscribers.max}/${subscribers.max}). Delete a subscriber before adding a new one.`
  );
  setDisabled("#subscriber-add-btn", subscribersFull);
  setDisabled("#subscriber-add-email", subscribersFull);

  const storageText = full
    ? `Storage full (${formatBytes(storage.usedBytes)} / ${formatBytes(storage.maxBytes)}). Delete some images before uploading more.`
    : `Storage: ${formatBytes(storage.usedBytes)} / ${formatBytes(storage.maxBytes)} used (${Math.round(percent * 100)}%).`;
  for (const selector of ["#events-storage-info", "#team-storage-info"]) {
    const element = $(selector);
    if (!element) continue;
    element.textContent = storageText;
    element.classList.toggle("full", full);
    element.classList.toggle("warn", warn);
  }

  setDisabled("#upload-event-images-btn", full);
  setDisabled("#upload-team-image-btn", full);
  const eventInput = $("#event-images-input");
  if (eventInput) eventInput.disabled = full;
  const teamInput = $("#team-image-input");
  if (teamInput) teamInput.disabled = full;
}

export async function loadLimits() {
  try {
    const data = await api("/api/admin/limits");
    limitsState.storage = data.storage;
    limitsState.events = data.events;
    limitsState.team = data.team;
    limitsState.subscribers = data.subscribers;
    renderLimits();
  } catch {
    // Keep previous values if the request fails.
  }
}
