import { api, jsonRequest } from "./api.js";
import { $, escapeHtml, toast } from "./ui.js";
import { loadLimits } from "./limits.js";

let team = [];
let editingTeam = null;
let teamPage = 1;
let teamTotalPages = 0;
let teamTotal = 0;
const TEAM_PER_PAGE = 12;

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

function renderTeamPagination(data) {
  teamTotalPages = data.totalPages || 0;
  $("#team-page-info").textContent =
    data.totalItems > 0 ? `Page ${data.page} of ${data.totalPages} (${data.totalItems} total)` : "No team members";
  $("#team-prev").disabled = data.page <= 1;
  $("#team-next").disabled = data.totalPages === 0 || data.page >= data.totalPages;
}

export async function loadTeam(page = teamPage) {
  try {
    const data = await api(`/api/admin/team?page=${page}&perPage=${TEAM_PER_PAGE}`);
    if (data.totalPages > 0 && page > data.totalPages) return loadTeam(data.totalPages);
    if (data.totalPages === 0 && page !== 1) return loadTeam(1);
    team = data.items || [];
    teamPage = data.page || page;
    teamTotal = data.totalItems || 0;
    renderTeam();
    renderTeamPagination(data);
  } catch (error) {
    toast(error.message, true);
  }
}

function renderTeamImage() {
  const section = $("#team-image-section");
  section.classList.remove("hidden");

  const input = $("#team-image-input");
  const selectedFile = input.files && input.files[0];
  const preview = $("#team-image-preview");
  const deleteButton = $("#delete-team-image-btn");
  const uploadButton = $("#upload-team-image-btn");

  if (editingTeam) {
    preview.innerHTML = selectedFile
      ? `<p class="muted">Selected: ${escapeHtml(selectedFile.name)} (click "Upload photo" or "Save member")</p>`
      : editingTeam.image
        ? `<img src="${escapeHtml(editingTeam.image)}" alt="${escapeHtml(editingTeam.name)}">`
        : `<p class="muted">No photo uploaded.</p>`;
    deleteButton.classList.toggle("hidden", !editingTeam.image);
    uploadButton.classList.remove("hidden");
  } else {
    preview.innerHTML = selectedFile
      ? `<p class="muted">Selected: ${escapeHtml(selectedFile.name)}. It will be uploaded when you save the member.</p>`
      : `<p class="muted">No photo selected. Choose a photo now and it will be uploaded when you save the member.</p>`;
    deleteButton.classList.add("hidden");
    uploadButton.classList.add("hidden");
  }
}

function openTeamEditor(member = null) {
  editingTeam = member;
  $("#team-editor").classList.remove("hidden");
  $("#team-editor-title").textContent = member ? "Edit member" : "New member";
  $("#team-name").value = member?.name || "";
  $("#team-role").value = member?.role || "";
  $("#team-sort-order").value = member?.sort_order ?? teamTotal;
  $("#team-image-input").value = "";
  renderTeamImage();
  $("#team-editor").scrollIntoView({ behavior: "smooth", block: "start" });
}

export function closeTeamEditor() {
  editingTeam = null;
  $("#team-editor").classList.add("hidden");
  $("#team-form").reset();
  $("#team-image-input").value = "";
}

async function uploadTeamImageFile(memberId, file) {
  const formData = new FormData();
  formData.append("file", file);
  return api(`/api/admin/team/${encodeURIComponent(memberId)}/image`, {
    method: "POST",
    body: formData,
  });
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
    let saved = isEdit
      ? await api(`/api/admin/team/${encodeURIComponent(editingTeam.id)}`, jsonRequest("PUT", payload))
      : await api("/api/admin/team", jsonRequest("POST", payload));

    const selectedFile = $("#team-image-input").files[0];
    if (selectedFile) {
      try {
        saved = await uploadTeamImageFile(saved.id, selectedFile);
      } catch (uploadError) {
        editingTeam = saved;
        await loadTeam();
        openTeamEditor(saved);
        loadLimits();
        toast(`Member saved, but photo upload failed: ${uploadError.message}`, true);
        return;
      }
    }

    editingTeam = saved;
    toast(`${isEdit ? "Member updated" : "Member created"}. The public site may take a moment to show changes.`);
    await loadTeam();
    openTeamEditor(saved);
    loadLimits();
  } catch (error) {
    toast(error.message, true);
    loadLimits();
  }
}

async function uploadTeamImage() {
  const input = $("#team-image-input");
  if (!editingTeam || !input.files.length) {
    toast("Choose an image first", true);
    return;
  }
  try {
    const updated = await uploadTeamImageFile(editingTeam.id, input.files[0]);
    editingTeam = updated;
    input.value = "";
    toast("Photo updated");
    await loadTeam();
    renderTeamImage();
    loadLimits();
  } catch (error) {
    toast(error.message, true);
    loadLimits();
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
    loadLimits();
  } catch (error) {
    toast(error.message, true);
    loadLimits();
  }
}

async function deleteTeam(id) {
  if (!confirm("Delete this team member?")) return;
  try {
    await api(`/api/admin/team/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (editingTeam?.id === id) closeTeamEditor();
    toast("Member deleted");
    await loadTeam();
    loadLimits();
  } catch (error) {
    toast(error.message, true);
    loadLimits();
  }
}

export function initTeam() {
  $("#new-team-btn").addEventListener("click", () => openTeamEditor(null));
  $("#cancel-team-btn").addEventListener("click", closeTeamEditor);
  $("#team-form").addEventListener("submit", saveTeam);
  $("#upload-team-image-btn").addEventListener("click", uploadTeamImage);
  $("#delete-team-image-btn").addEventListener("click", deleteTeamImage);
  $("#team-image-input").addEventListener("change", renderTeamImage);
  $("#team-prev").addEventListener("click", () => {
    if (teamPage > 1) loadTeam(teamPage - 1);
  });
  $("#team-next").addEventListener("click", () => {
    if (teamPage < teamTotalPages) loadTeam(teamPage + 1);
  });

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
