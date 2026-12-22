import { state } from "../models/state.js";
import * as eventsModel from "../models/events.js";
import { $, toast } from "../views/dom.js";
import {
  clearEventImageInput,
  getSelectedEventImageFiles,
  hideEventEditor,
  openEventEditor,
  readEventForm,
  renderEventImages,
  renderEvents,
  setEventSaveBusy,
} from "../views/eventsView.js";

export async function loadEvents() {
  try {
    const data = await eventsModel.listEvents();
    state.events = data.items || [];
    renderEvents(state.events);
  } catch (error) {
    toast(error.message, true);
  }
}

function openEditor(event = null) {
  state.editingEvent = event;
  openEventEditor(event);
}

export function closeEventEditor() {
  state.editingEvent = null;
  hideEventEditor();
}

async function saveEvent(formEvent) {
  formEvent.preventDefault();
  const payload = readEventForm();
  setEventSaveBusy(true);
  try {
    const isEdit = Boolean(state.editingEvent);
    const saved = isEdit
      ? await eventsModel.updateEvent(state.editingEvent.id, payload)
      : await eventsModel.createEvent(payload);
    state.editingEvent = saved;
    toast(isEdit ? "Event updated" : "Event created");
    await loadEvents();
    openEditor(saved);
  } catch (error) {
    toast(error.message, true);
  } finally {
    setEventSaveBusy(false);
  }
}

async function uploadEventImages() {
  const files = getSelectedEventImageFiles();
  if (!state.editingEvent || !files.length) {
    toast("Choose one or more images first", true);
    return;
  }
  try {
    const updated = await eventsModel.uploadEventImages(state.editingEvent.id, files);
    state.editingEvent = updated;
    clearEventImageInput();
    toast("Images uploaded");
    await loadEvents();
    renderEventImages(state.editingEvent);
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
    const updated = await eventsModel.reorderEventImages(id, files);
    state.editingEvent = updated;
    renderEventImages(state.editingEvent);
  } catch (error) {
    toast(error.message, true);
  }
}

async function deleteEventImage(id, filename) {
  if (!confirm("Remove this image from the event?")) return;
  try {
    const updated = await eventsModel.deleteEventImage(id, filename);
    state.editingEvent = updated;
    toast("Image deleted");
    await loadEvents();
    renderEventImages(state.editingEvent);
  } catch (error) {
    toast(error.message, true);
  }
}

async function deleteEvent(id) {
  if (!confirm("Delete this event and all its images?")) return;
  try {
    await eventsModel.deleteEvent(id);
    if (state.editingEvent?.id === id) closeEventEditor();
    toast("Event deleted");
    await loadEvents();
  } catch (error) {
    toast(error.message, true);
  }
}

export function initEventsController() {
  $("#new-event-btn").addEventListener("click", () => openEditor(null));
  $("#cancel-event-btn").addEventListener("click", closeEventEditor);
  $("#event-form").addEventListener("submit", saveEvent);
  $("#upload-event-images-btn").addEventListener("click", uploadEventImages);

  document.addEventListener("click", (event) => {
    const target = event.target.closest("[data-action]");
    if (!target) return;
    const { action, id, index, filename, dir } = target.dataset;
    if (action === "edit-event") {
      const found = state.events.find((item) => item.id === id);
      if (found) openEditor(found);
    }
    if (action === "delete-event") deleteEvent(id);
    if (action === "move-image") moveEventImage(id, Number(index), Number(dir));
    if (action === "delete-image") deleteEventImage(id, filename);
  });
}
