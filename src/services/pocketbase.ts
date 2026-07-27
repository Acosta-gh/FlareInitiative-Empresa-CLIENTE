import PocketBase from "pocketbase"

const url = process.env.POCKETBASE_URL;
console.log("[PocketBase] Initializing with URL:", url);

if (!url) {
  console.error("[PocketBase] ERROR: POCKETBASE_URL is not defined in environment variables");
}

const pb = new PocketBase(url);

export default pb;
