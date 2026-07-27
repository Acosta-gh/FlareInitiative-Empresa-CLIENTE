import { unstable_cache } from "next/cache";

import pb from "./pocketbase";

export const fetchTeam = unstable_cache(
  async () => {
    try {
      const result = await pb.collection("team").getList(1, 50);

      return result.items.map((e) => ({
        ...e,
        image: e.image
          ? `${process.env.POCKETBASE_URL}/api/files/team/${e.id}/${e.image}`
          : null,
      }));
    } catch (error) {
      console.error("Error fetching team:", error);
      return [];
    }
  },
  ["team"],
  {
        revalidate: 604800,
  }
);
