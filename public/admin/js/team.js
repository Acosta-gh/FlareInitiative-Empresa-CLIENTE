import { api, jsonRequest } from "./api.js";
import { $, escapeHtml, toast } from "./ui.js";

let team = [];
let editingTeam = null;

function renderTeam() {
  const container = $("#team-list");
  if (!team.length) {
    container.innerHTML = `<div class="empty-state">No team members yet.</div>`;
    return;
  }
  container.innerHTML = team.map((member) => `
    <article class="team-card">
      ${member.image
        ? `<img src="${escapeHtml(member.image)}" alt="${escapeHtml(member.name)}">`
        : `<div class="no-photo">No photo</div>`}
      <div class="team-card-body">
        <h3>${escapeHtml(member.name)}</h3>
        <span class="team-role">${escapeHtml(member.role)}</span>
        <div class="row-actions">
          <button class="btn btn-secondary btn-sm" data-action="edit-team" data-id="${escapeHtml(member.id)}">Edit</button>
          <button class="btn btn-danger-ghost btn-sm" data-action="delete-team" data-id="${escapeHtml(member.id)}">Delete</button>
        </div>
      </div>
    </article>`).join("");
}

export async function loadTeam() {
  try {
    const data = await api("/api/admin/team");
    team = data.items || [];
    renderTeam();
  } catch (error) {
    toast(error.message, true);
  }
}

function renderTeamImage() {
  const section = $("#team-image-section");
  if (!editingTeam) {
    section.classList.add("hidden");
    return;
  }
  section.classList.remove("hidden");
  $("#team-image-preview").innerHTML = editingTeam.image
    ? `<img src="${escapeHtml(editingTeam.image)}" alt="${escapeHtml(editingTeam.name)}">`
    : `<p class="muted">No photo uploaded.</p>`;
  $("#delete-team-image-btn").classList.toggle("hidden", !editingTeam.image);
}

function openTeamEditor(member = null) {
  editingTeam = member;
  $("#team-editor").classList.remove("hidden");
  $("#team-editor-title").textContent = member ? "Edit member" : "New member";
  $("#team-name").value = member?.name || "";
  $("#team-role").value = member?.role || "";
  $("#team-sort-order").value = member?.sort_order ?? team.length;
  $("#team-image-input").value = "";
  renderTeamImage();
  $("#team-editor").scrollIntoView({ behavior: "smooth", block: "start" });
}

export function closeTeamEditor() {
  editingTeam = null;
  $("#team-editor").classList.add("hidden");
  $("#team-form").reset();
}

async function saveTeam(formEvent) {
  formEvent.preventDefault();
  const payload = {
    name: $("#team-name").value.trim(),
    role: $("#team-role").value.trim(),
    sort_order: Number($("#team-sort-order").value || 0),
  };
  try {
    const isEdit = Boolean(editingTeam);
    const saved = isEdit
      ? await api(`/api/admin/team/${encodeURIComponent(editingTeam.id)}`, jsonRequest("PUT", payload))
      : await api("/api/admin/team", jsonRequest("POST", payload));
    editingTeam = saved;
    toast(isEdit ? "Member updated" : "Member created");
    await loadTeam();
    openTeamEditor(saved);
  } catch (error) {
    toast(error.message, true);
  }
}

async function uploadTeamImage() {
  const input = $("#team-image-input");
  if (!editingTeam || !input.files.length) {
    toast("Choose an image first", true);
    return;
  }
  const formData = new FormData();
  formData.append("file", input.files[0]);
  try {
    const updated = await api(`/api/admin/team/${encodeURIComponent(editingTeam.id)}/image`, {
      method: "POST",
      body: formData,
    });
    editingTeam = updated;
    input.value = "";
    toast("Photo updated");
    await loadTeam();
    renderTeamImage();
  } catch (error) {
    toast(error.message, true);
  }
}

async function deleteTeamImage() {
  if (!editingTeam) return;
  if (!confirm("Remove the member's photo?")) return;
  try {
    const updated = await api(`/api/admin/team/${encodeURIComponent(editingTeam.id)}/image`, {
      method: "DELETE",
    });
    editingTeam = updated;
    toast("Photo deleted");
    await loadTeam();
    renderTeamImage();
  } catch (error) {
    toast(error.message, true);
  }
}

async function deleteTeam(id) {
  if (!confirm("Delete this team member?")) return;
  try {
    await api(`/api/admin/team/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (editingTeam?.id === id) closeTeamEditor();
    toast("Member deleted");
    await loadTeam();
  } catch (error) {
    toast(error.message, true);
  }
}

export function initTeam() {
  $("#new-team-btn").addEventListener("click", () => openTeamEditor(null));
  $("#cancel-team-btn").addEventListener("click", closeTeamEditor);
  $("#team-form").addEventListener("submit", saveTeam);
  $("#upload-team-image-btn").addEventListener("click", uploadTeamImage);
  $("#delete-team-image-btn").addEventListener("click", deleteTeamImage);

  document.addEventListener("click", (event) => {
    const target = event.target.closest("[data-action]");
    if (!target) return;
    const { action, id } = target.dataset;
    if (action === "edit-team") {
      const found = team.find((item) => item.id === id);
      if (found) openTeamEditor(found);
    }
    if (action === "delete-team") deleteTeam(id);
  });
}
