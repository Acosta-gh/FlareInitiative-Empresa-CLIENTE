import { unstable_cache } from "next/cache";

import { listTeam } from "@/lib/content";

export type TeamMember = {
  id: string;
  name: string;
  role: string;
  image: string | null;
  sort_order?: number;
};

export const fetchTeam = unstable_cache(
  async (): Promise<TeamMember[]> => {
    try {
      return listTeam();
    } catch (error) {
      console.error("[TeamService] Error fetching team:", error);
      return [];
    }
  },
  ["team"],
  {
    revalidate: 3600,
    tags: ["team"],
  }
);
