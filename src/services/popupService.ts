import { unstable_cache } from "next/cache";

import pb from "./pocketbase";

export const fetchPopup = unstable_cache(
    async () => {
        console.log("[PopupService] Fetching popup from PocketBase...");
        try {
            const result = await pb.collection("popup").getList(1, 50);
            console.log("[PopupService] Success - items count:", result.items?.length);
            if (result.items?.length > 0) {
                console.log("[PopupService] First item:", JSON.stringify(result.items[0], null, 2));
            } else {
                console.warn("[PopupService] No items found in 'popup' collection");
            }
            return result.items;
        } catch (error) {
            console.error("[PopupService] Error fetching popup:", error);
            if (error instanceof Error) {
                console.error("[PopupService] Error message:", error.message);
                console.error("[PopupService] Error stack:", error.stack);
            }
            return [];
        }
    },
    ["popup"],
    {
        revalidate: 21600,
    }
);
