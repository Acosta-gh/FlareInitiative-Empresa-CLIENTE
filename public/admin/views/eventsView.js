import { $, escapeHtml } from "./dom.js";
import { getEditorHtml, setEditorHtml } from "./richEditor.js";

function eventImageUrl(event) {
  return event.images && event.images.length ? event.images[0] : "";
}

export function renderEvents(events) {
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

export function openEventEditor(event = null) {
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
  renderEventImages(event);
  editor.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function hideEventEditor() {
  $("#event-editor").classList.add("hidden");
  $("#event-form").reset();
  setEditorHtml("event-content-editor", "");
}

export function renderEventImages(event) {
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

export function readEventForm() {
  return {
    title: $("#event-title").value.trim(),
    slug: $("#event-slug").value.trim(),
    date: $("#event-date").value,
    url: $("#event-url").value.trim(),
    highlighted: $("#event-highlighted").checked,
    content: getEditorHtml("event-content-editor"),
  };
}

export function getSelectedEventImageFiles() {
  return Array.from($("#event-images-input").files || []);
}

export function clearEventImageInput() {
  $("#event-images-input").value = "";
}

export function setEventSaveBusy(busy) {
  const button = $("#save-event-btn");
  if (button) button.disabled = busy;
}
