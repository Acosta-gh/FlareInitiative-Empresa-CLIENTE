const state = {
  tab: "events",
  events: [],
  editingEvent: null,
  team: [],
  editingTeam: null,
  popup: null,
  subscribers: { items: [], page: 1, perPage: 25, totalPages: 0, totalItems: 0, q: "" },
};

const $ = (selector) => document.querySelector(selector);

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);
}

let toastTimer = null;
function toast(message, isError = false) {
  const element = $("#toast");
  element.textContent = message;
  element.classList.toggle("error", isError);
  element.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => element.classList.remove("show"), 3200);
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: "same-origin",
    ...options,
  });

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (response.status === 401 && path !== "/api/admin/login") {
    showLogin();
    throw new Error("Session expired. Please sign in again.");
  }

  if (!response.ok) {
    const message = typeof data === "object" && data?.error ? data.error : "Error en la solicitud";
    throw new Error(message);
  }
  return data;
}

function jsonRequest(method, body) {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

const richEditors = new Map();

function createRichEditor(containerId, options = {}) {
  const container = document.getElementById(containerId);
  if (!container) return null;

  const toolbar = document.createElement("div");
  toolbar.className = "rich-toolbar";
  const area = document.createElement("div");
  area.className = "rich-area";
  area.contentEditable = "true";
  area.setAttribute("role", "textbox");
  area.setAttribute("aria-multiline", "true");
  area.dataset.placeholder = options.placeholder || "Write here...";
  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.className = "hidden";
  fileInput.accept = "image/webp,image/jpeg,image/png,image/gif,image/avif";

  container.appendChild(toolbar);
  container.appendChild(area);
  container.appendChild(fileInput);

  let savedRange = null;

  const saveSelection = () => {
    const selection = window.getSelection();
    if (selection && selection.rangeCount && area.contains(selection.anchorNode)) {
      savedRange = selection.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    area.focus();
    if (savedRange) {
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(savedRange);
    }
  };

  const notifyInput = () => {
    if (typeof options.onInput === "function") options.onInput(editor);
  };

  const exec = (command, value = null) => {
    restoreSelection();
    document.execCommand(command, false, value);
    saveSelection();
    notifyInput();
  };

  const insertHtml = (html) => {
    restoreSelection();
    document.execCommand("insertHTML", false, html);
    saveSelection();
    notifyInput();
  };

  const addButton = (label, title, handler) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "rich-btn";
    button.title = title;
    button.innerHTML = label;
    button.addEventListener("mousedown", (event) => event.preventDefault());
    button.addEventListener("click", handler);
    toolbar.appendChild(button);
    return button;
  };

  const addSeparator = () => {
    const separator = document.createElement("span");
    separator.className = "rich-btn-sep";
    toolbar.appendChild(separator);
  };

  addButton("<b>B</b>", "Bold", () => exec("bold"));
  addButton("<i>I</i>", "Italic", () => exec("italic"));
  addButton("<u>U</u>", "Underline", () => exec("underline"));
  addSeparator();
  addButton("H2", "Heading 2", () => exec("formatBlock", "h2"));
  addButton("H3", "Heading 3", () => exec("formatBlock", "h3"));
  addButton("P", "Paragraph", () => exec("formatBlock", "p"));
  addSeparator();
  addButton("• List", "Bullet list", () => exec("insertUnorderedList"));
  addButton("1. List", "Numbered list", () => exec("insertOrderedList"));
  addSeparator();
  addButton("Link", "Insert link", () => {
    saveSelection();
    const url = prompt("Link URL (https://...):", "https://");
    if (!url) return;
    let href = url.trim();
    if (!/^[a-z][a-z0-9+.-]*:/i.test(href)) href = `https://${href}`;
    const selection = window.getSelection();
    restoreSelection();
    if (selection && !selection.isCollapsed) {
      document.execCommand("createLink", false, href);
    } else {
      insertHtml(`<a href="${escapeHtml(href)}" target="_blank" rel="noopener">${escapeHtml(href)}</a>`);
    }
    saveSelection();
    notifyInput();
  });
  addButton("Image", "Upload and insert image", () => {
    saveSelection();
    fileInput.value = "";
    fileInput.click();
  });
  addButton("Clear", "Clear formatting", () => exec("removeFormat"));

  for (const extra of options.buttons || []) {
    addSeparator();
    addButton(extra.label, extra.title || extra.label, () => {
      saveSelection();
      if (extra.text) {
        restoreSelection();
        document.execCommand("insertText", false, extra.text);
      } else if (extra.html) {
        insertHtml(extra.html);
      } else if (typeof extra.action === "function") {
        extra.action(editor);
      }
      saveSelection();
      notifyInput();
    });
  }

  fileInput.addEventListener("change", async () => {
    const file = fileInput.files[0];
    if (!file) return;
    try {
      const formData = new FormData();
      formData.append("file", file);
      const result = await api("/api/admin/content-images", { method: "POST", body: formData });
      restoreSelection();
      insertHtml(`<img src="${escapeHtml(result.url)}" alt="">`);
      saveSelection();
      notifyInput();
      toast("Image inserted");
    } catch (error) {
      toast(error.message, true);
    } finally {
      fileInput.value = "";
    }
  });

  area.addEventListener("keyup", saveSelection);
  area.addEventListener("mouseup", saveSelection);
  area.addEventListener("input", () => {
    saveSelection();
    notifyInput();
  });

  const editor = {
    area,
    getHtml: () => area.innerHTML.trim(),
    setHtml: (html) => {
      area.innerHTML = html || "";
      savedRange = null;
    },
    insertText: (text) => {
      restoreSelection();
      document.execCommand("insertText", false, text);
      saveSelection();
      notifyInput();
    },
  };

  richEditors.set(containerId, editor);
  return editor;
}

function getEditorHtml(id) {
  return richEditors.get(id)?.getHtml() || "";
}

function setEditorHtml(id, html) {
  richEditors.get(id)?.setHtml(html || "");
}

function showLogin(message = "") {
  closeImportBackupModal();
  $("#app-view").classList.add("hidden");
  $("#login-view").classList.remove("hidden");
  $("#login-error").classList.add("hidden");
  const messageElement = $("#login-message");
  messageElement.textContent = message;
  messageElement.classList.toggle("hidden", !message);
  $("#login-password").value = "";
  $("#login-password").focus();
}

function showApp() {
  $("#login-view").classList.add("hidden");
  $("#app-view").classList.remove("hidden");
  switchTab(state.tab);
}

function switchTab(tab) {
  state.tab = tab;
  document.querySelectorAll(".tab").forEach((button) => {
    button.classList.toggle("active", button.dataset.tab === tab);
  });
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("hidden", panel.id !== `tab-${tab}`);
  });

  if (tab === "events") loadEvents();
  if (tab === "team") loadTeam();
  if (tab === "popup") loadPopup();
  if (tab === "subscribers") loadSubscribers();
  if (tab === "newsletter") loadNewsletter();
  if (tab === "settings") loadSettings();
}

/* ---------- EVENTOS ---------- */

function eventImageUrl(event) {
  return event.images && event.images.length ? event.images[0] : "";
}

function renderEvents() {
  const container = $("#events-list");
  if (!state.events.length) {
    container.innerHTML = `<div class="empty-state">No events loaded yet.</div>`;
    return;
  }

  container.innerHTML = state.events.map((event) => {
    const image = eventImageUrl(event);
    return `
      <article class="event-row ${event.highlighted ? "highlighted" : ""}">
        ${image
          ? `<img class="event-thumb" src="${escapeHtml(image)}" alt="">`
          : `<div class="event-thumb placeholder">No photo</div>`}
        <div class="event-info">
          <h3>${escapeHtml(event.title)}</h3>
          <div class="event-meta">
            <span>${escapeHtml(String(event.date || "").slice(0, 10))}</span>
            <span>/${escapeHtml(event.slug || "")}</span>
            ${event.highlighted ? `<span class="badge">Featured</span>` : ""}
            <span>${(event.image_files || []).length} image(s)</span>
          </div>
        </div>
        <div class="row-actions">
          <button class="btn btn-secondary btn-sm" data-action="edit-event" data-id="${escapeHtml(event.id)}">Edit</button>
          <button class="btn btn-danger-ghost btn-sm" data-action="delete-event" data-id="${escapeHtml(event.id)}">Delete</button>
        </div>
      </article>`;
  }).join("");
}

async function loadEvents() {
  try {
    const data = await api("/api/admin/events");
    state.events = data.items || [];
    renderEvents();
  } catch (error) {
    toast(error.message, true);
  }
}

function openEventEditor(event = null) {
  state.editingEvent = event;
  const editor = $("#event-editor");
  editor.classList.remove("hidden");
  $("#event-editor-title").textContent = event ? "Edit event" : "New event";
  $("#event-title").value = event?.title || "";
  $("#event-slug").value = event?.slug || "";
  $("#event-date").value = event?.date ? String(event.date).slice(0, 10) : "";
  $("#event-url").value = event?.url || "";
  $("#event-highlighted").checked = Boolean(event?.highlighted);
  setEditorHtml("event-content-editor", event?.content || "");
  $("#event-images-input").value = "";
  renderEventImages();
  editor.scrollIntoView({ behavior: "smooth", block: "start" });
}

function closeEventEditor() {
  state.editingEvent = null;
  $("#event-editor").classList.add("hidden");
  $("#event-form").reset();
  setEditorHtml("event-content-editor", "");
}

function renderEventImages() {
  const event = state.editingEvent;
  const section = $("#event-images-section");
  if (!event) {
    section.classList.add("hidden");
    return;
  }
  section.classList.remove("hidden");
  const files = event.image_files || [];
  const urls = event.images || [];
  const grid = $("#event-images-grid");

  if (!files.length) {
    grid.innerHTML = `<div class="empty-state">This event has no images yet.</div>`;
    return;
  }

  grid.innerHTML = files.map((filename, index) => `
    <div class="image-card">
      <img src="${escapeHtml(urls[index] || "")}" alt="">
      <div class="image-name" title="${escapeHtml(filename)}">${escapeHtml(filename)}</div>
      <div class="image-actions">
        <button class="btn btn-ghost btn-sm" type="button" data-action="move-image" data-id="${escapeHtml(event.id)}" data-index="${index}" data-dir="-1" ${index === 0 ? "disabled" : ""}>←</button>
        <button class="btn btn-ghost btn-sm" type="button" data-action="move-image" data-id="${escapeHtml(event.id)}" data-index="${index}" data-dir="1" ${index === files.length - 1 ? "disabled" : ""}>→</button>
        <button class="btn btn-danger-ghost btn-sm" type="button" data-action="delete-image" data-id="${escapeHtml(event.id)}" data-filename="${escapeHtml(filename)}">Remove</button>
      </div>
    </div>`).join("");
}

async function saveEvent(formEvent) {
  formEvent.preventDefault();
  const payload = {
    title: $("#event-title").value.trim(),
    slug: $("#event-slug").value.trim(),
    date: $("#event-date").value,
    url: $("#event-url").value.trim(),
    highlighted: $("#event-highlighted").checked,
    content: getEditorHtml("event-content-editor"),
  };

  const saveButton = $("#save-event-btn");
  saveButton.disabled = true;
  try {
    const isEdit = Boolean(state.editingEvent);
    const saved = isEdit
      ? await api(`/api/admin/events/${encodeURIComponent(state.editingEvent.id)}`, jsonRequest("PUT", payload))
      : await api("/api/admin/events", jsonRequest("POST", payload));
    state.editingEvent = saved;
    toast(isEdit ? "Event updated" : "Event created");
    await loadEvents();
    openEventEditor(saved);
  } catch (error) {
    toast(error.message, true);
  } finally {
    saveButton.disabled = false;
  }
}

async function uploadEventImages() {
  const input = $("#event-images-input");
  if (!state.editingEvent || !input.files.length) {
    toast("Choose one or more images first", true);
    return;
  }
  const formData = new FormData();
  Array.from(input.files).forEach((file) => formData.append("file", file));
  try {
    const updated = await api(`/api/admin/events/${encodeURIComponent(state.editingEvent.id)}/images`, {
      method: "POST",
      body: formData,
    });
    state.editingEvent = updated;
    input.value = "";
    toast("Images uploaded");
    await loadEvents();
    renderEventImages();
  } catch (error) {
    toast(error.message, true);
  }
}

async function moveEventImage(id, index, direction) {
  const event = state.editingEvent;
  if (!event || event.id !== id) return;
  const files = [...(event.image_files || [])];
  const target = index + direction;
  if (target < 0 || target >= files.length) return;
  [files[index], files[target]] = [files[target], files[index]];
  try {
    const updated = await api(`/api/admin/events/${encodeURIComponent(id)}/images/order`, jsonRequest("PUT", { images: files }));
    state.editingEvent = updated;
    renderEventImages();
  } catch (error) {
    toast(error.message, true);
  }
}

async function deleteEventImage(id, filename) {
  if (!confirm("Remove this image from the event?")) return;
  try {
    const updated = await api(
      `/api/admin/events/${encodeURIComponent(id)}/images/${encodeURIComponent(filename)}`,
      { method: "DELETE" }
    );
    state.editingEvent = updated;
    toast("Imagen eliminada");
    await loadEvents();
    renderEventImages();
  } catch (error) {
    toast(error.message, true);
  }
}

async function deleteEvent(id) {
  if (!confirm("Delete this event and all its images?")) return;
  try {
    await api(`/api/admin/events/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (state.editingEvent?.id === id) closeEventEditor();
    toast("Event deleted");
    await loadEvents();
  } catch (error) {
    toast(error.message, true);
  }
}

/* ---------- EQUIPO ---------- */

function renderTeam() {
  const container = $("#team-list");
  if (!state.team.length) {
    container.innerHTML = `<div class="empty-state">No team members yet.</div>`;
    return;
  }
  container.innerHTML = state.team.map((member) => `
    <article class="team-card">
      ${member.image
        ? `<img src="${escapeHtml(member.image)}" alt="${escapeHtml(member.name)}">`
        : `<div class="no-photo">No photo</div>`}
      <div class="team-card-body">
        <h3>${escapeHtml(member.name)}</h3>
        <span class="team-role">${escapeHtml(member.role)}</span>
        <div class="row-actions">
          <button class="btn btn-secondary btn-sm" data-action="edit-team" data-id="${escapeHtml(member.id)}">Edit</button>
          <button class="btn btn-danger-ghost btn-sm" data-action="delete-team" data-id="${escapeHtml(member.id)}">Delete</button>
        </div>
      </div>
    </article>`).join("");
}

async function loadTeam() {
  try {
    const data = await api("/api/admin/team");
    state.team = data.items || [];
    renderTeam();
  } catch (error) {
    toast(error.message, true);
  }
}

function openTeamEditor(member = null) {
  state.editingTeam = member;
  $("#team-editor").classList.remove("hidden");
  $("#team-editor-title").textContent = member ? "Edit member" : "New member";
  $("#team-name").value = member?.name || "";
  $("#team-role").value = member?.role || "";
  $("#team-sort-order").value = member?.sort_order ?? (state.team.length);
  $("#team-image-input").value = "";
  renderTeamImage();
  $("#team-editor").scrollIntoView({ behavior: "smooth", block: "start" });
}

function closeTeamEditor() {
  state.editingTeam = null;
  $("#team-editor").classList.add("hidden");
  $("#team-form").reset();
}

function renderTeamImage() {
  const member = state.editingTeam;
  const section = $("#team-image-section");
  if (!member) {
    section.classList.add("hidden");
    return;
  }
  section.classList.remove("hidden");
  $("#team-image-preview").innerHTML = member.image
    ? `<img src="${escapeHtml(member.image)}" alt="${escapeHtml(member.name)}">`
    : `<p class="muted">No photo uploaded.</p>`;
  $("#delete-team-image-btn").classList.toggle("hidden", !member.image);
}

async function saveTeam(formEvent) {
  formEvent.preventDefault();
  const payload = {
    name: $("#team-name").value.trim(),
    role: $("#team-role").value.trim(),
    sort_order: Number($("#team-sort-order").value || 0),
  };
  try {
    const isEdit = Boolean(state.editingTeam);
    const saved = isEdit
      ? await api(`/api/admin/team/${encodeURIComponent(state.editingTeam.id)}`, jsonRequest("PUT", payload))
      : await api("/api/admin/team", jsonRequest("POST", payload));
    state.editingTeam = saved;
    toast(isEdit ? "Member updated" : "Member created");
    await loadTeam();
    openTeamEditor(saved);
  } catch (error) {
    toast(error.message, true);
  }
}

async function uploadTeamImage() {
  const input = $("#team-image-input");
  if (!state.editingTeam || !input.files.length) {
    toast("Choose an image first", true);
    return;
  }
  const formData = new FormData();
  formData.append("file", input.files[0]);
  try {
    const updated = await api(`/api/admin/team/${encodeURIComponent(state.editingTeam.id)}/image`, {
      method: "POST",
      body: formData,
    });
    state.editingTeam = updated;
    input.value = "";
    toast("Photo updated");
    await loadTeam();
    renderTeamImage();
  } catch (error) {
    toast(error.message, true);
  }
}

async function deleteTeamImage() {
  if (!state.editingTeam) return;
  if (!confirm("Remove the member's photo?")) return;
  try {
    const updated = await api(`/api/admin/team/${encodeURIComponent(state.editingTeam.id)}/image`, { method: "DELETE" });
    state.editingTeam = updated;
    toast("Photo deleted");
    await loadTeam();
    renderTeamImage();
  } catch (error) {
    toast(error.message, true);
  }
}

async function deleteTeam(id) {
  if (!confirm("Delete this team member?")) return;
  try {
    await api(`/api/admin/team/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (state.editingTeam?.id === id) closeTeamEditor();
    toast("Member deleted");
    await loadTeam();
  } catch (error) {
    toast(error.message, true);
  }
}

/* ---------- POPUP ---------- */

async function loadPopup() {
  try {
    const data = await api("/api/admin/popup");
    state.popup = data.item;
    const popup = data.item || {};
    $("#popup-title").value = popup.title || "";
    setEditorHtml("popup-content-editor", popup.content || "");
    $("#popup-button-text").value = popup.button_text || "";
    $("#popup-button-link").value = popup.button_link || "";
    $("#popup-enabled").checked = Boolean(popup.enabled);
  } catch (error) {
    toast(error.message, true);
  }
}

async function savePopup(formEvent) {
  formEvent.preventDefault();
  const payload = {
    title: $("#popup-title").value,
    content: getEditorHtml("popup-content-editor"),
    button_text: $("#popup-button-text").value,
    button_link: $("#popup-button-link").value,
    enabled: $("#popup-enabled").checked,
  };
  try {
    const data = await api("/api/admin/popup", jsonRequest("PUT", payload));
    state.popup = data.item;
    toast("Popup saved");
  } catch (error) {
    toast(error.message, true);
  }
}

/* ---------- SUSCRIPTORES ---------- */

async function loadSubscribers(page = state.subscribers.page) {
  const params = new URLSearchParams({
    page: String(page || 1),
    perPage: String(state.subscribers.perPage),
  });
  if (state.subscribers.q) params.set("q", state.subscribers.q);
  try {
    const data = await api(`/api/admin/subscribers?${params.toString()}`);
    state.subscribers = {
      ...state.subscribers,
      ...data,
      q: state.subscribers.q,
    };
    renderSubscribers();
  } catch (error) {
    toast(error.message, true);
  }
}

function renderSubscribers() {
  const { items, page, totalPages, totalItems } = state.subscribers;
  $("#subscribers-count").textContent = `${totalItems} subscriber(s) total.`;
  const container = $("#subscribers-list");

  if (!items.length) {
    container.innerHTML = `<div class="empty-state">No subscribers to display.</div>`;
  } else {
    container.innerHTML = `
      <table>
        <thead><tr><th>Email</th><th>Fecha</th><th></th></tr></thead>
        <tbody>
          ${items.map((item) => `
            <tr>
              <td>${escapeHtml(item.email)}</td>
              <td>${escapeHtml(String(item.created || "").slice(0, 16))}</td>
              <td style="text-align:right">
                <button class="btn btn-danger-ghost btn-sm" data-action="delete-subscriber" data-id="${escapeHtml(item.id)}">Delete</button>
              </td>
            </tr>`).join("")}
        </tbody>
      </table>`;
  }

  $("#subscribers-page-info").textContent = totalPages > 0 ? `Page ${page} of ${totalPages}` : "Page 1 of 1";
  $("#subscribers-prev").disabled = page <= 1;
  $("#subscribers-next").disabled = page >= totalPages;
}

async function addSubscriber(formEvent) {
  formEvent.preventDefault();
  const input = $("#subscriber-add-email");
  try {
    const data = await api("/api/admin/subscribers", jsonRequest("POST", { email: input.value.trim() }));
    toast(data.created ? "Subscriber added" : "That email is already subscribed");
    input.value = "";
    await loadSubscribers(1);
  } catch (error) {
    toast(error.message, true);
  }
}

async function deleteSubscriber(id) {
  if (!confirm("Delete this subscriber?")) return;
  try {
    await api(`/api/admin/subscribers/${encodeURIComponent(id)}`, { method: "DELETE" });
    toast("Subscriber deleted");
    await loadSubscribers();
  } catch (error) {
    toast(error.message, true);
  }
}

/* ---------- NEWSLETTER ---------- */

function renderResendStatus(data) {
  const badge = $("#resend-status");
  const source = data.resend_api_key_source || "none";
  if (source === "database") badge.textContent = "Resend configured (key in database)";
  else if (source === "environment") badge.textContent = "Resend configured (environment variable)";
  else badge.textContent = "Resend not configured";
  badge.classList.toggle("off", source === "none");

  const hint = $("#newsletter-key-hint");
  if (source === "database") hint.textContent = "There is an API key stored in the database. Leave this field empty to keep it, or enter a new one to replace it.";
  else if (source === "environment") hint.textContent = "Using RESEND_API_KEY from the environment. You can save a key in the database to override it.";
  else hint.textContent = "No API key configured. You can save one here or set RESEND_API_KEY on the server.";
}

let newsletterTemplateSource = "";

function extractBodyHtml(fullHtml) {
  if (!fullHtml || !fullHtml.trim()) return "";
  const doc = new DOMParser().parseFromString(fullHtml, "text/html");
  return doc.body.innerHTML;
}

function buildTemplateHtml(bodyHtml) {
  const fallback = "<!DOCTYPE html><html><head><meta charset=\"UTF-8\"></head><body style=\"font-family: Arial, sans-serif; background:#f8f7f5; color:#181818; padding:20px;\"></body></html>";
  const source = newsletterTemplateSource && newsletterTemplateSource.includes("<body") ? newsletterTemplateSource : fallback;
  const doc = new DOMParser().parseFromString(source, "text/html");
  doc.body.innerHTML = bodyHtml;
  return `<!DOCTYPE html>\n${doc.documentElement.outerHTML}`;
}

async function loadNewsletter() {
  try {
    const data = await api("/api/admin/newsletter");
    $("#newsletter-enabled").checked = Boolean(data.enabled);
    $("#newsletter-subject").value = data.subject || "";
    $("#newsletter-from-name").value = data.from_name || "";
    $("#newsletter-from-email").value = data.from_email || "";
    newsletterTemplateSource = data.template_html || "";
    setEditorHtml("newsletter-template-editor", extractBodyHtml(newsletterTemplateSource));
    $("#newsletter-resend-key").value = "";
    $("#newsletter-clear-key").checked = false;
    renderResendStatus(data);
  } catch (error) {
    toast(error.message, true);
  }
}

async function saveNewsletter(formEvent) {
  formEvent.preventDefault();
  const payload = {
    enabled: $("#newsletter-enabled").checked,
    subject: $("#newsletter-subject").value,
    from_name: $("#newsletter-from-name").value,
    from_email: $("#newsletter-from-email").value,
    template_html: buildTemplateHtml(getEditorHtml("newsletter-template-editor")),
    clear_resend_api_key: $("#newsletter-clear-key").checked,
  };
  const newKey = $("#newsletter-resend-key").value.trim();
  if (newKey && !payload.clear_resend_api_key) payload.resend_api_key = newKey;

  try {
    await api("/api/admin/newsletter", jsonRequest("PUT", payload));
    toast("Newsletter settings saved");
    await loadNewsletter();
  } catch (error) {
    toast(error.message, true);
  }
}

/* ---------- SETTINGS ---------- */

async function loadSettings() {
  try {
    const data = await api("/api/admin/settings");
    $("#settings-session-secret").value = "";
    $("#settings-cookie-secure").checked = Boolean(data.cookie_secure_force);
  } catch (error) {
    toast(error.message, true);
  }
}

async function saveSettings(formEvent) {
  formEvent.preventDefault();
  const payload = {
    cookie_secure_force: $("#settings-cookie-secure").checked,
  };
  const sessionSecret = $("#settings-session-secret").value.trim();
  if (sessionSecret) payload.session_secret = sessionSecret;

  try {
    await api("/api/admin/settings", jsonRequest("PUT", payload));
    toast("Settings saved");
    await loadSettings();
  } catch (error) {
    toast(error.message, true);
  }
}

async function changePassword(formEvent) {
  formEvent.preventDefault();
  const currentPassword = $("#change-current-password").value;
  const newPassword = $("#change-new-password").value;
  const confirmPassword = $("#change-confirm-password").value;

  if (newPassword.length < 8) {
    toast("New password must be at least 8 characters", true);
    return;
  }
  if (newPassword !== confirmPassword) {
    toast("New passwords do not match", true);
    return;
  }

  try {
    await api("/api/admin/password", jsonRequest("POST", {
      current_password: currentPassword,
      new_password: newPassword,
    }));
    $("#change-password-form").reset();
    toast("Password changed. New backups will be encrypted with the new password.");
  } catch (error) {
    toast(error.message, true);
  }
}

/* ---------- BACKUP ---------- */

function updateImportButtonState() {
  const button = $("#import-backup-btn");
  if (!button) return;
  const hasFile = ($("#import-backup-input")?.files?.length || 0) > 0;
  button.disabled = !hasFile;
}

function updateImportConfirmState() {
  const button = $("#confirm-import-backup");
  if (!button) return;
  const hasPassword = Boolean($("#import-backup-password")?.value.trim());
  button.disabled = !hasPassword;
}

function openImportBackupModal() {
  const input = $("#import-backup-input");
  if (!input.files.length) {
    toast("Choose a backup file first", true);
    return;
  }
  $("#import-backup-password").value = "";
  $("#import-backup-password").type = "password";
  $("#toggle-import-password").textContent = "Show";
  $("#toggle-import-password").setAttribute("aria-label", "Show password");
  $("#import-backup-error").classList.add("hidden");
  $("#import-backup-error").textContent = "";
  updateImportConfirmState();
  $("#import-backup-modal").classList.remove("hidden");
  document.body.style.overflow = "hidden";
  $("#import-backup-password").focus();
}

function closeImportBackupModal() {
  const modal = $("#import-backup-modal");
  if (!modal) return;
  modal.classList.add("hidden");
  document.body.style.overflow = "";
}

async function submitImportBackup() {
  const input = $("#import-backup-input");
  if (!input.files.length) return;
  const backupPassword = $("#import-backup-password").value.trim();
  const errorElement = $("#import-backup-error");
  errorElement.classList.add("hidden");
  if (!backupPassword) {
    errorElement.textContent = "Enter the password used when the backup was exported.";
    errorElement.classList.remove("hidden");
    return;
  }

  const formData = new FormData();
  formData.append("file", input.files[0]);
  formData.append("password", backupPassword);
  const button = $("#confirm-import-backup");
  button.disabled = true;
  try {
    const result = await api("/api/admin/import", { method: "POST", body: formData });
    const imported = result.imported || {};
    const summary = `${imported.events || 0} events, ${imported.team || 0} team members, ${imported.subscribers || 0} subscribers, ${imported.uploads || 0} images`;
    input.value = "";
    closeImportBackupModal();
    updateImportButtonState();
    state.events = [];
    state.team = [];
    closeEventEditor();
    closeTeamEditor();
    showLogin(`Backup restored (${summary}). Sign in with the password used to create this backup (it is now the active admin password).`);
  } catch (error) {
    errorElement.textContent = error.message;
    errorElement.classList.remove("hidden");
    toast(error.message, true);
    updateImportConfirmState();
  }
}

async function exportBackup() {
  const button = $("#export-backup-btn");
  button.disabled = true;
  try {
    const response = await fetch("/api/admin/export", { credentials: "same-origin" });
    if (response.status === 401) {
      showLogin();
      throw new Error("Session expired. Please sign in again.");
    }
    if (!response.ok) throw new Error("Could not generate the backup");
    const blob = await response.blob();
    const disposition = response.headers.get("content-disposition") || "";
    const match = disposition.match(/filename="?([^";]+)"?/i);
    const filename = match ? match[1] : "flare-backup.zip.enc";
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast("Backup downloaded");
  } catch (error) {
    toast(error.message, true);
  } finally {
    button.disabled = false;
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  try {
    const session = await api("/api/admin/me");
    if (session.authenticated) showApp();
    else showLogin();
  } catch {
    showLogin();
  }

  $("#login-form").addEventListener("submit", async (formEvent) => {
    formEvent.preventDefault();
    const errorElement = $("#login-error");
    errorElement.classList.add("hidden");
    try {
      await api("/api/admin/login", jsonRequest("POST", { password: $("#login-password").value }));
      showApp();
    } catch (error) {
      errorElement.textContent = error.message;
      errorElement.classList.remove("hidden");
    }
  });

  $("#logout-btn").addEventListener("click", async () => {
    try {
      await api("/api/admin/logout", { method: "POST" });
    } catch {}
    showLogin();
  });

  document.querySelectorAll(".tab").forEach((button) => {
    button.addEventListener("click", () => switchTab(button.dataset.tab));
  });

  createRichEditor("event-content-editor", { placeholder: "Write the event description..." });
  createRichEditor("popup-content-editor", { placeholder: "Write the popup message..." });
  createRichEditor("newsletter-template-editor", {
    placeholder: "Write the newsletter content...",
    buttons: [
      { label: "{{title}}", title: "Insert event title", text: "{{title}}" },
      { label: "{{date}}", title: "Insert event date", text: "{{date}}" },
      { label: "{{slug}}", title: "Insert event slug", text: "{{slug}}" },
    ],
  });

  $("#new-event-btn").addEventListener("click", () => openEventEditor(null));
  $("#cancel-event-btn").addEventListener("click", closeEventEditor);
  $("#event-form").addEventListener("submit", saveEvent);
  $("#upload-event-images-btn").addEventListener("click", uploadEventImages);
  $("#new-team-btn").addEventListener("click", () => openTeamEditor(null));
  $("#cancel-team-btn").addEventListener("click", closeTeamEditor);
  $("#team-form").addEventListener("submit", saveTeam);
  $("#upload-team-image-btn").addEventListener("click", uploadTeamImage);
  $("#delete-team-image-btn").addEventListener("click", deleteTeamImage);
  $("#popup-form").addEventListener("submit", savePopup);
  $("#subscriber-add-form").addEventListener("submit", addSubscriber);
  $("#newsletter-form").addEventListener("submit", saveNewsletter);
  $("#settings-form").addEventListener("submit", saveSettings);
  $("#change-password-form").addEventListener("submit", changePassword);
  $("#export-backup-btn").addEventListener("click", exportBackup);
  $("#import-backup-btn").addEventListener("click", openImportBackupModal);
  $("#import-backup-input").addEventListener("change", updateImportButtonState);
  $("#cancel-import-backup").addEventListener("click", closeImportBackupModal);
  $("#confirm-import-backup").addEventListener("click", submitImportBackup);
  $("#import-backup-password").addEventListener("input", updateImportConfirmState);
  $("#import-backup-modal").addEventListener("click", (event) => {
    if (event.target === $("#import-backup-modal")) closeImportBackupModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !$("#import-backup-modal").classList.contains("hidden")) {
      closeImportBackupModal();
    }
  });
  $("#toggle-import-password").addEventListener("click", () => {
    const input = $("#import-backup-password");
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    $("#toggle-import-password").textContent = show ? "Hide" : "Show";
    $("#toggle-import-password").setAttribute("aria-label", show ? "Hide password" : "Show password");
  });

  let searchTimer = null;
  $("#subscribers-search").addEventListener("input", (event) => {
    state.subscribers.q = event.target.value.trim();
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => loadSubscribers(1), 300);
  });
  $("#subscribers-prev").addEventListener("click", () => {
    if (state.subscribers.page > 1) loadSubscribers(state.subscribers.page - 1);
  });
  $("#subscribers-next").addEventListener("click", () => {
    if (state.subscribers.page < state.subscribers.totalPages) loadSubscribers(state.subscribers.page + 1);
  });

  document.addEventListener("click", (event) => {
    const target = event.target.closest("[data-action]");
    if (!target) return;
    const { action, id, index, filename, dir } = target.dataset;
    if (action === "edit-event") {
      const found = state.events.find((item) => item.id === id);
      if (found) openEventEditor(found);
    }
    if (action === "delete-event") deleteEvent(id);
    if (action === "move-image") moveEventImage(id, Number(index), Number(dir));
    if (action === "delete-image") deleteEventImage(id, filename);
    if (action === "edit-team") {
      const found = state.team.find((item) => item.id === id);
      if (found) openTeamEditor(found);
    }
    if (action === "delete-team") deleteTeam(id);
    if (action === "delete-subscriber") deleteSubscriber(id);
  });
});
