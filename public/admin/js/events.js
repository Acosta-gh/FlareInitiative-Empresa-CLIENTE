import { api, jsonRequest } from "./api.js";
import { $, escapeHtml, toast } from "./ui.js";
import { getEditorHtml, setEditorHtml } from "./richEditor.js";
import { loadLimits } from "./limits.js";

let events = [];
let editingEvent = null;
let eventsPage = 1;
let eventsTotalPages = 0;
const EVENTS_PER_PAGE = 10;

function eventImageUrl(event) {
  return event.images && event.images.length ? event.images[0] : "";
}

function renderEvents() {
  const container = $("#events-list");
  if (!events.length) {
    container.innerHTML = `<div class="empty-state">No events loaded yet.</div>`;
    return;
  }

  container.innerHTML = events.map((event) => {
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

function renderEventsPagination(data) {
  eventsTotalPages = data.totalPages || 0;
  $("#events-page-info").textContent =
    data.totalItems > 0 ? `Page ${data.page} of ${data.totalPages} (${data.totalItems} total)` : "No events";
  $("#events-prev").disabled = data.page <= 1;
  $("#events-next").disabled = data.totalPages === 0 || data.page >= data.totalPages;
}

export async function loadEvents(page = eventsPage) {
  try {
    const data = await api(`/api/admin/events?page=${page}&perPage=${EVENTS_PER_PAGE}`);
    if (data.totalPages > 0 && page > data.totalPages) return loadEvents(data.totalPages);
    if (data.totalPages === 0 && page !== 1) return loadEvents(1);
    events = data.items || [];
    eventsPage = data.page || page;
    renderEvents();
    renderEventsPagination(data);
  } catch (error) {
    toast(error.message, true);
  }
}

function renderEventImages() {
  const section = $("#event-images-section");
  if (!editingEvent) {
    section.classList.add("hidden");
    return;
  }
  section.classList.remove("hidden");
  const files = editingEvent.image_files || [];
  const urls = editingEvent.images || [];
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
        <button class="btn btn-ghost btn-sm" type="button" data-action="move-image" data-id="${escapeHtml(editingEvent.id)}" data-index="${index}" data-dir="-1" ${index === 0 ? "disabled" : ""}>←</button>
        <button class="btn btn-ghost btn-sm" type="button" data-action="move-image" data-id="${escapeHtml(editingEvent.id)}" data-index="${index}" data-dir="1" ${index === files.length - 1 ? "disabled" : ""}>→</button>
        <button class="btn btn-danger-ghost btn-sm" type="button" data-action="delete-image" data-id="${escapeHtml(editingEvent.id)}" data-filename="${escapeHtml(filename)}">Remove</button>
      </div>
    </div>`).join("");
}

function openEventEditor(event = null) {
  editingEvent = event;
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

export function closeEventEditor() {
  editingEvent = null;
  $("#event-editor").classList.add("hidden");
  $("#event-form").reset();
  setEditorHtml("event-content-editor", "");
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
    const isEdit = Boolean(editingEvent);
    const saved = isEdit
      ? await api(`/api/admin/events/${encodeURIComponent(editingEvent.id)}`, jsonRequest("PUT", payload))
      : await api("/api/admin/events", jsonRequest("POST", payload));
    editingEvent = saved;
    toast(`${isEdit ? "Event updated" : "Event created"}. The public site may take a moment to show changes.`);
    if (!isEdit) eventsPage = 1;
    await loadEvents(eventsPage);
    openEventEditor(saved);
    loadLimits();
  } catch (error) {
    toast(error.message, true);
    loadLimits();
  } finally {
    saveButton.disabled = false;
  }
}

async function uploadEventImages() {
  const input = $("#event-images-input");
  if (!editingEvent || !input.files.length) {
    toast("Choose one or more images first", true);
    return;
  }
  const formData = new FormData();
  Array.from(input.files).forEach((file) => formData.append("file", file));
  try {
    const updated = await api(`/api/admin/events/${encodeURIComponent(editingEvent.id)}/images`, {
      method: "POST",
      body: formData,
    });
    editingEvent = updated;
    input.value = "";
    toast("Images uploaded");
    await loadEvents();
    renderEventImages();
    loadLimits();
  } catch (error) {
    toast(error.message, true);
    loadLimits();
  }
}

async function moveEventImage(id, index, direction) {
  if (!editingEvent || editingEvent.id !== id) return;
  const files = [...(editingEvent.image_files || [])];
  const target = index + direction;
  if (target < 0 || target >= files.length) return;
  [files[index], files[target]] = [files[target], files[index]];
  try {
    const updated = await api(
      `/api/admin/events/${encodeURIComponent(id)}/images/order`,
      jsonRequest("PUT", { images: files })
    );
    editingEvent = updated;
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
    editingEvent = updated;
    toast("Image deleted");
    await loadEvents();
    renderEventImages();
    loadLimits();
  } catch (error) {
    toast(error.message, true);
    loadLimits();
  }
}

async function deleteEvent(id) {
  if (!confirm("Delete this event and all its images?")) return;
  try {
    await api(`/api/admin/events/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (editingEvent?.id === id) closeEventEditor();
    toast("Event deleted");
    await loadEvents(eventsPage);
    loadLimits();
  } catch (error) {
    toast(error.message, true);
    loadLimits();
  }
}

export function initEvents() {
  $("#new-event-btn").addEventListener("click", () => openEventEditor(null));
  $("#cancel-event-btn").addEventListener("click", closeEventEditor);
  $("#event-form").addEventListener("submit", saveEvent);
  $("#upload-event-images-btn").addEventListener("click", uploadEventImages);
  $("#events-prev").addEventListener("click", () => {
    if (eventsPage > 1) loadEvents(eventsPage - 1);
  });
  $("#events-next").addEventListener("click", () => {
    if (eventsPage < eventsTotalPages) loadEvents(eventsPage + 1);
  });

  document.addEventListener("click", (event) => {
    const target = event.target.closest("[data-action]");
    if (!target) return;
    const { action, id, index, filename, dir } = target.dataset;
    if (action === "edit-event") {
      const found = events.find((item) => item.id === id);
      if (found) openEventEditor(found);
    }
    if (action === "delete-event") deleteEvent(id);
    if (action === "move-image") moveEventImage(id, Number(index), Number(dir));
    if (action === "delete-image") deleteEventImage(id, filename);
  });
}
