export const MAX_EVENTS = 250;
export const MAX_TEAM_MEMBERS = 100;
export const MAX_SUBSCRIBERS = 5000;
export const MAX_STORAGE_BYTES = 1024 * 1024 * 1024;
export const MAX_EVENT_CONTENT_CHARS = 500_000;

export class LimitError extends Error {}
