import PocketBase from "pocketbase"

export const POCKETBASE_URL = (
  process.env.POCKETBASE_URL || "https://api.flareinitiative.org"
).replace(/\/$/, "");

const pb = new PocketBase(POCKETBASE_URL);

export default pb;
