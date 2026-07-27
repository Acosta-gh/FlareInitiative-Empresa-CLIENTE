import { unstable_cache } from "next/cache";

import pb from "./pocketbase";

export const fetchPopup = unstable_cache(
    async () => {
        try {
            const result = await pb.collection("popup").getList(1, 50);
            return result.items;
        } catch (error) {
            console.error("Error fetching team:", error);
            return [];
        }
    },
    ["popup"],
    {
        revalidate: 21600,
    }
);
