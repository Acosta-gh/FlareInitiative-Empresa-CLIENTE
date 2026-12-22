import path from "node:path";

export const DATA_DIR = path.resolve(process.env.DATA_DIR || "./data");
export const UPLOAD_DIR = path.resolve(
  process.env.UPLOAD_DIR || path.join(DATA_DIR, "uploads")
);
export const DB_PATH = path.join(DATA_DIR, "flare.db");
