import { unstable_cache } from "next/cache";

import pb, { POCKETBASE_URL } from "./pocketbase";

export const fetchTeam = unstable_cache(
  async () => {
    console.log("[TeamService] Fetching team from PocketBase...");
    try {
      const result = await pb.collection("team").getList(1, 15);
      console.log("[TeamService] Success - items count:", result.items?.length);
      if (result.items?.length > 0) {
        console.log("[TeamService] First item:", JSON.stringify(result.items[0], null, 2));
      } else {
        console.warn("[TeamService] No items found in 'team' collection");
      }

      const mapped = result.items.map((e) => ({
        ...e,
        image: e.image
          ? `${POCKETBASE_URL}/api/files/team/${e.id}/${e.image}`
          : null,
      }));
      console.log("[TeamService] Mapped items with image URLs");
      return mapped;
    } catch (error) {
      console.error("[TeamService] Error fetching team:", error);
      if (error instanceof Error) {
        console.error("[TeamService] Error message:", error.message);
        console.error("[TeamService] Error stack:", error.stack);
      }
      return [];
    }
  },
  ["team"],
  {
        revalidate: 604800,
  }
);
