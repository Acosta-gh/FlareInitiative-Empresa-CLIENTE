import { unstable_cache } from "next/cache";
import pb from "./pocketbase";

export const EVENTS_PER_PAGE = 33;

export type Event = {
    id: string;
    title: string;
    slug: string;
    content: string;
    date: string;
    images: string[];
};

export const fetchEvents = unstable_cache(
    async (page = 1) => {
        console.log("[eventService] Fetching event from PocketBase...");

        try {
            const result = await pb.collection("events").getList(
                page,
                33,
                {
                    sort: "date",
                }
            );

            console.log("[eventService] Success - items count:", result.items?.length);
            console.log("[eventService] result:", result);

            console.log("IMAGES:", result.items[0].images);

            const mapped = result.items.map((e) => ({
                ...e,
                images: e.images
                    ? e.images.map(
                        (img) =>
                            `${process.env.POCKETBASE_URL}/api/files/events/${e.id}/${img}`
                    )
                    : [],
            }));
            console.log("MAPPED IMAGES:", mapped[0].images);

            return {
                ...result,
                items: mapped,
            };

        } catch (error) {
            console.error("[eventService] Error fetching event:", error);

            if (error instanceof Error) {
                console.error("[eventService] Error message:", error.message);
                console.error("[eventService] Error stack:", error.stack);
            }

            return {
                items: [],
                totalItems: 0
            };
        }
    },
    ["events"],
    {
        revalidate: 86400,
    }
);

export const fetchEventBySlug = unstable_cache(
    async (slug: string): Promise<Event | null> => {

        try {
            const result = await pb
                .collection("events")
                .getFirstListItem(`slug="${slug}"`);

            const mapped: Event = {
                id: result.id,
                title: result.title,
                slug: result.slug,
                content: result.content,
                date: result.date,
                images: result.images
                    ? result.images.map(
                        (img) =>
                            `${process.env.POCKETBASE_URL}/api/files/events/${result.id}/${img}`
                    )
                    : [],
            };

            return mapped;

        } catch (error) {
            console.error("[eventService] Error fetching singular event:", error);

            return null;
        }
    },
    ["event"],
    {
        revalidate: 86400,
    }
);