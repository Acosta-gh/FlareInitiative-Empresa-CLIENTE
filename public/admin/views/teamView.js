import { $, escapeHtml } from "./dom.js";

export function renderTeam(team) {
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

export function openTeamEditor(member = null, teamCount = 0) {
  $("#team-editor").classList.remove("hidden");
  $("#team-editor-title").textContent = member ? "Edit member" : "New member";
  $("#team-name").value = member?.name || "";
  $("#team-role").value = member?.role || "";
  $("#team-sort-order").value = member?.sort_order ?? teamCount;
  $("#team-image-input").value = "";
  renderTeamImage(member);
  $("#team-editor").scrollIntoView({ behavior: "smooth", block: "start" });
}

export function hideTeamEditor() {
  $("#team-editor").classList.add("hidden");
  $("#team-form").reset();
}

export function renderTeamImage(member) {
  const section = $("#team-image-section");
  if (!member) {
    section.classList.add("hidden");
    return;
  }
  section.classList.remove("hidden");
  $("#team-image-preview").innerHTML = member.image
    ? `<img src="${escapeHtml(member.image)}" alt="${escapeHtml(member.name)}">`
    : `<p class="muted">No photo uploaded.</p>`;
  $("#delete-team-image-btn").classList.toggle("hidden", !member.image);
}

export function readTeamForm() {
  return {
    name: $("#team-name").value.trim(),
    role: $("#team-role").value.trim(),
    sort_order: Number($("#team-sort-order").value || 0),
  };
}

export function getSelectedTeamImageFile() {
  return $("#team-image-input").files[0] || null;
}

export function clearTeamImageInput() {
  $("#team-image-input").value = "";
}
