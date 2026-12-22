import { unstable_cache } from "next/cache";

import { apiFetch } from "./api";

export type TeamMember = {
  id: string;
  name: string;
  role: string;
  image: string | null;
  sort_order?: number;
};

type TeamResponse = {
  items: TeamMember[];
};

export const fetchTeam = unstable_cache(
  async (): Promise<TeamMember[]> => {
    try {
      const result = await apiFetch<TeamResponse>("/api/team");
      return result.items || [];
    } catch (error) {
      console.error("[TeamService] Error fetching team:", error);
      return [];
    }
  },
  ["team"],
  {
    revalidate: 604800,
  }
);
