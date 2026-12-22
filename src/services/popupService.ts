import { unstable_cache } from "next/cache";

import { apiFetch } from "./api";

const IS_DEV = process.env.NODE_ENV === "development";

export type Popup = {
    id?: string;
    title: string;
    content: string;
    button_text: string;
    button_link: string;
    enabled: boolean;
};

export const fetchPopup = unstable_cache(
    async (): Promise<Popup[]> => {
        try {
            const popup = await apiFetch<Popup>("/api/popup");
            return popup ? [popup] : [];
        } catch (error) {
            console.error("[PopupService] Error fetching popup:", error);
            return [];
        }
    },
    ["popup"],
    {
        revalidate: IS_DEV ? 1 : 21600,
    }
);
