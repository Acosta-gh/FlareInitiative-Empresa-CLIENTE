import { api, jsonRequest } from "./api.js";
import { $, escapeHtml, toast } from "./ui.js";
import { loadLimits } from "./limits.js";

const subscribersState = {
  items: [],
  page: 1,
  perPage: 25,
  totalPages: 0,
  totalItems: 0,
  q: "",
};
let searchTimer = null;

function renderSubscribers() {
  const { items, page, totalPages, totalItems } = subscribersState;
  $("#subscribers-count").textContent = `${totalItems} subscriber(s) total.`;
  const container = $("#subscribers-list");

  if (!items.length) {
    container.innerHTML = `<div class="empty-state">No subscribers to display.</div>`;
  } else {
    container.innerHTML = `
      <table>
        <thead><tr><th>Email</th><th>Date</th><th></th></tr></thead>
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

export async function loadSubscribers(page = subscribersState.page) {
  const params = new URLSearchParams({
    page: String(page || 1),
    perPage: String(subscribersState.perPage),
  });
  if (subscribersState.q) params.set("q", subscribersState.q);
  try {
    const data = await api(`/api/admin/subscribers?${params.toString()}`);
    if (data.totalPages > 0 && page > data.totalPages) return loadSubscribers(data.totalPages);
    if (data.totalPages === 0 && page !== 1) return loadSubscribers(1);
    Object.assign(subscribersState, data, { q: subscribersState.q });
    renderSubscribers();
  } catch (error) {
    toast(error.message, true);
  }
}

async function addSubscriber(formEvent) {
  formEvent.preventDefault();
  const input = $("#subscriber-add-email");
  try {
    const data = await api(
      "/api/admin/subscribers",
      jsonRequest("POST", { email: input.value.trim() })
    );
    toast(data.created ? "Subscriber added" : "That email is already subscribed");
    input.value = "";
    await loadSubscribers(1);
    loadLimits();
  } catch (error) {
    toast(error.message, true);
    loadLimits();
  }
}

async function deleteSubscriber(id) {
  if (!confirm("Delete this subscriber?")) return;
  try {
    await api(`/api/admin/subscribers/${encodeURIComponent(id)}`, { method: "DELETE" });
    toast("Subscriber deleted");
    await loadSubscribers();
    loadLimits();
  } catch (error) {
    toast(error.message, true);
    loadLimits();
  }
}

export function initSubscribers() {
  $("#subscriber-add-form").addEventListener("submit", addSubscriber);

  $("#subscribers-search").addEventListener("input", (event) => {
    subscribersState.q = event.target.value.trim();
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => loadSubscribers(1), 300);
  });
  $("#subscribers-prev").addEventListener("click", () => {
    if (subscribersState.page > 1) loadSubscribers(subscribersState.page - 1);
  });
  $("#subscribers-next").addEventListener("click", () => {
    if (subscribersState.page < subscribersState.totalPages) {
      loadSubscribers(subscribersState.page + 1);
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
