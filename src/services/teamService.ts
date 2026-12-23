import { listTeam } from "@/lib/content";

export type TeamMember = {
  id: string;
  name: string;
  role: string;
  image: string | null;
  sort_order?: number;
};

export async function fetchTeam(): Promise<TeamMember[]> {
  try {
    return listTeam();
  } catch (error) {
    console.error("[TeamService] Error fetching team:", error);
    return [];
  }
}
