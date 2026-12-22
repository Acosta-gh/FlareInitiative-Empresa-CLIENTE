import { unstable_cache } from "next/cache";
import { apiFetch } from "./api";

export const EVENTS_PER_PAGE = 33;
const IS_DEV = process.env.NODE_ENV === "development";

export type Event = {
    id: string;
    title: string;
    slug: string;
    content: string;
    date: string;
    images: string[];
    url?: string | null;
    highlighted?: boolean;
    created?: string;
    updated?: string;
};

type EventsResponse = {
    items: Event[];
    page: number;
    perPage: number;
    totalItems: number;
    totalPages: number;
};

export const fetchEvents = unstable_cache(
    async (page = 1): Promise<EventsResponse> => {
        try {
            const result = await apiFetch<EventsResponse>(
                `/api/events?page=${page}&perPage=${EVENTS_PER_PAGE}`
            );
            return {
                items: result.items || [],
                page: result.page || page,
                perPage: result.perPage || EVENTS_PER_PAGE,
                totalItems: result.totalItems || 0,
                totalPages: result.totalPages || 0,
            };
        } catch (error) {
            console.error("[eventService] Error fetching events:", error);
            return {
                items: [],
                page,
                perPage: EVENTS_PER_PAGE,
                totalItems: 0,
                totalPages: 0,
            };
        }
    },
    ["events"],
    {
        revalidate: IS_DEV ? 1 : 60,
    }
);

export const fetchEventBySlug = unstable_cache(
    async (slug: string): Promise<Event | null> => {
        try {
            return await apiFetch<Event>(`/api/events/by-slug/${encodeURIComponent(slug)}`);
        } catch (error) {
            console.error("[eventService] Error fetching event:", error);
            return null;
        }
    },
    ["event"],
    {
        revalidate: IS_DEV ? 1 : 60,
    }
);
