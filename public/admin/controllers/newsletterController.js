import { state } from "../models/state.js";
import * as newsletterModel from "../models/newsletter.js";
import { $, toast } from "../views/dom.js";
import {
  fillNewsletterForm,
  readNewsletterForm,
} from "../views/newsletterView.js";

export async function loadNewsletter() {
  try {
    const data = await newsletterModel.getNewsletter();
    state.newsletterTemplateSource = data.template_html || "";
    fillNewsletterForm(data, state.newsletterTemplateSource);
  } catch (error) {
    toast(error.message, true);
  }
}

async function saveNewsletter(formEvent) {
  formEvent.preventDefault();
  const payload = readNewsletterForm(state.newsletterTemplateSource);
  try {
    await newsletterModel.updateNewsletter(payload);
    toast("Newsletter settings saved");
    await loadNewsletter();
  } catch (error) {
    toast(error.message, true);
  }
}

export function initNewsletterController() {
  $("#newsletter-form").addEventListener("submit", saveNewsletter);
}
