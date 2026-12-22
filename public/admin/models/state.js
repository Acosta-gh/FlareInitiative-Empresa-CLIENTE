export const state = {
  tab: "events",
  events: [],
  editingEvent: null,
  team: [],
  editingTeam: null,
  popup: null,
  subscribers: {
    items: [],
    page: 1,
    perPage: 25,
    totalPages: 0,
    totalItems: 0,
    q: "",
  },
  newsletterTemplateSource: "",
};

export function resetContentState() {
  state.events = [];
  state.team = [];
}
