import { state } from "../models/state.js";
import * as subscribersModel from "../models/subscribers.js";
import { $, toast } from "../views/dom.js";
import {
  clearNewSubscriberInput,
  getNewSubscriberEmail,
  renderSubscribers,
} from "../views/subscribersView.js";

let searchTimer = null;

export async function loadSubscribers(page = state.subscribers.page) {
  try {
    const data = await subscribersModel.listSubscribers({
      page,
      perPage: state.subscribers.perPage,
      q: state.subscribers.q,
    });
    state.subscribers = {
      ...state.subscribers,
      ...data,
      q: state.subscribers.q,
    };
    renderSubscribers(state.subscribers);
  } catch (error) {
    toast(error.message, true);
  }
}

async function addSubscriber(formEvent) {
  formEvent.preventDefault();
  const email = getNewSubscriberEmail();
  try {
    const data = await subscribersModel.addSubscriber(email);
    toast(data.created ? "Subscriber added" : "That email is already subscribed");
    clearNewSubscriberInput();
    await loadSubscribers(1);
  } catch (error) {
    toast(error.message, true);
  }
}

async function deleteSubscriber(id) {
  if (!confirm("Delete this subscriber?")) return;
  try {
    await subscribersModel.deleteSubscriber(id);
    toast("Subscriber deleted");
    await loadSubscribers();
  } catch (error) {
    toast(error.message, true);
  }
}

export function initSubscribersController() {
  $("#subscriber-add-form").addEventListener("submit", addSubscriber);

  $("#subscribers-search").addEventListener("input", (event) => {
    state.subscribers.q = event.target.value.trim();
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => loadSubscribers(1), 300);
  });
  $("#subscribers-prev").addEventListener("click", () => {
    if (state.subscribers.page > 1) loadSubscribers(state.subscribers.page - 1);
  });
  $("#subscribers-next").addEventListener("click", () => {
    if (state.subscribers.page < state.subscribers.totalPages) {
      loadSubscribers(state.subscribers.page + 1);
    }
  });

  document.addEventListener("click", (event) => {
    const target = event.target.closest("[data-action]");
    if (!target) return;
    if (target.dataset.action === "delete-subscriber") {
      deleteSubscriber(target.dataset.id);
    }
  });
}
