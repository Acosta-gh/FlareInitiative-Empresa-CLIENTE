import { $, escapeHtml } from "./dom.js";

export function renderSubscribers(subscribers) {
  const { items, page, totalPages, totalItems } = subscribers;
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

export function getNewSubscriberEmail() {
  return $("#subscriber-add-email").value.trim();
}

export function clearNewSubscriberInput() {
  $("#subscriber-add-email").value = "";
}
