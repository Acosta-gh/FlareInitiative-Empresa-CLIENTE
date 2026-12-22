import { $ } from "./dom.js";
import { getEditorHtml, setEditorHtml } from "./richEditor.js";

export function fillPopupForm(popup) {
  const data = popup || {};
  $("#popup-title").value = data.title || "";
  setEditorHtml("popup-content-editor", data.content || "");
  $("#popup-button-text").value = data.button_text || "";
  $("#popup-button-link").value = data.button_link || "";
  $("#popup-enabled").checked = Boolean(data.enabled);
}

export function readPopupForm() {
  return {
    title: $("#popup-title").value,
    content: getEditorHtml("popup-content-editor"),
    button_text: $("#popup-button-text").value,
    button_link: $("#popup-button-link").value,
    enabled: $("#popup-enabled").checked,
  };
}
