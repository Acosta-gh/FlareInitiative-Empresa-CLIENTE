import { state } from "../models/state.js";
import * as teamModel from "../models/team.js";
import { $, toast } from "../views/dom.js";
import {
  clearTeamImageInput,
  getSelectedTeamImageFile,
  hideTeamEditor,
  openTeamEditor,
  readTeamForm,
  renderTeam,
  renderTeamImage,
} from "../views/teamView.js";

export async function loadTeam() {
  try {
    const data = await teamModel.listTeam();
    state.team = data.items || [];
    renderTeam(state.team);
  } catch (error) {
    toast(error.message, true);
  }
}

function openEditor(member = null) {
  state.editingTeam = member;
  openTeamEditor(member, state.team.length);
}

export function closeTeamEditor() {
  state.editingTeam = null;
  hideTeamEditor();
}

async function saveTeam(formEvent) {
  formEvent.preventDefault();
  const payload = readTeamForm();
  try {
    const isEdit = Boolean(state.editingTeam);
    const saved = isEdit
      ? await teamModel.updateTeamMember(state.editingTeam.id, payload)
      : await teamModel.createTeamMember(payload);
    state.editingTeam = saved;
    toast(isEdit ? "Member updated" : "Member created");
    await loadTeam();
    openEditor(saved);
  } catch (error) {
    toast(error.message, true);
  }
}

async function uploadTeamImage() {
  const file = getSelectedTeamImageFile();
  if (!state.editingTeam || !file) {
    toast("Choose an image first", true);
    return;
  }
  try {
    const updated = await teamModel.uploadTeamImage(state.editingTeam.id, file);
    state.editingTeam = updated;
    clearTeamImageInput();
    toast("Photo updated");
    await loadTeam();
    renderTeamImage(state.editingTeam);
  } catch (error) {
    toast(error.message, true);
  }
}

async function deleteTeamImage() {
  if (!state.editingTeam) return;
  if (!confirm("Remove the member's photo?")) return;
  try {
    const updated = await teamModel.deleteTeamImage(state.editingTeam.id);
    state.editingTeam = updated;
    toast("Photo deleted");
    await loadTeam();
    renderTeamImage(state.editingTeam);
  } catch (error) {
    toast(error.message, true);
  }
}

async function deleteTeam(id) {
  if (!confirm("Delete this team member?")) return;
  try {
    await teamModel.deleteTeamMember(id);
    if (state.editingTeam?.id === id) closeTeamEditor();
    toast("Member deleted");
    await loadTeam();
  } catch (error) {
    toast(error.message, true);
  }
}

export function initTeamController() {
  $("#new-team-btn").addEventListener("click", () => openEditor(null));
  $("#cancel-team-btn").addEventListener("click", closeTeamEditor);
  $("#team-form").addEventListener("submit", saveTeam);
  $("#upload-team-image-btn").addEventListener("click", uploadTeamImage);
  $("#delete-team-image-btn").addEventListener("click", deleteTeamImage);

  document.addEventListener("click", (event) => {
    const target = event.target.closest("[data-action]");
    if (!target) return;
    const { action, id } = target.dataset;
    if (action === "edit-team") {
      const found = state.team.find((item) => item.id === id);
      if (found) openEditor(found);
    }
    if (action === "delete-team") deleteTeam(id);
  });
}
