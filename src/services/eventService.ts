import { getEventBySlug, listEventsPage } from "@/lib/content";

export const EVENTS_PER_PAGE = 33;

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

export async function fetchEvents(page = 1): Promise<EventsResponse> {
    try {
        return listEventsPage(page, EVENTS_PER_PAGE) as EventsResponse;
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
}

export async function fetchEventBySlug(slug: string): Promise<Event | null> {
    try {
        return getEventBySlug(slug) as Event | null;
    } catch (error) {
        console.error("[eventService] Error fetching event:", error);
        return null;
    }
}
