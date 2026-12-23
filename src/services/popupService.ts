import { getPopup } from "@/lib/content";

export type Popup = {
    id?: string;
    title: string;
    content: string;
    button_text: string;
    button_link: string;
    enabled: boolean;
};

export async function fetchPopup(): Promise<Popup[]> {
    try {
        const popup = getPopup();
        return popup ? [popup as Popup] : [];
    } catch (error) {
        console.error("[PopupService] Error fetching popup:", error);
        return [];
    }
}
