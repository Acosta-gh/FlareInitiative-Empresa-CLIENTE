import { unstable_cache } from "next/cache";

import { apiFetch } from "./api";

const IS_DEV = process.env.NODE_ENV === "development";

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
    revalidate: IS_DEV ? 1 : 604800,
  }
);
