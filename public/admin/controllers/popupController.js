import { state } from "../models/state.js";
import * as popupModel from "../models/popup.js";
import { $, toast } from "../views/dom.js";
import { fillPopupForm, readPopupForm } from "../views/popupView.js";

export async function loadPopup() {
  try {
    const data = await popupModel.getPopup();
    state.popup = data.item || null;
    fillPopupForm(state.popup);
  } catch (error) {
    toast(error.message, true);
  }
}

async function savePopup(formEvent) {
  formEvent.preventDefault();
  const payload = readPopupForm();
  try {
    const data = await popupModel.updatePopup(payload);
    state.popup = data.item;
    toast("Popup saved");
  } catch (error) {
    toast(error.message, true);
  }
}

export function initPopupController() {
  $("#popup-form").addEventListener("submit", savePopup);
}
