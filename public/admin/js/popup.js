import { api, jsonRequest } from "./api.js";
import { $, toast } from "./ui.js";
import { getEditorHtml, setEditorHtml } from "./richEditor.js";

export async function loadPopup() {
  try {
    const data = await api("/api/admin/popup");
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
    await api("/api/admin/popup", jsonRequest("PUT", payload));
    toast("Popup saved. The public site may take a moment to show changes.");
  } catch (error) {
    toast(error.message, true);
  }
}

export function initPopup() {
  $("#popup-form").addEventListener("submit", savePopup);
}
