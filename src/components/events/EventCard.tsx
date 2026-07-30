import Carousel from "@/components/shared/Carousel";

type Event = {
    id: string;
    title: string;
    date: string;
    images: string[];
    slug: string;
    url: string;
};

function FormatDate(date: string) {
    const newDate = date.split(" ")[0];
    const formatted = new Date(newDate).toLocaleDateString();
    return formatted;
}

function isUpcoming(date: string) {
    return new Date(date) > new Date();
}

export default function EventCard({ event }: { event: Event }) {

    return (
        <article className="mb-4 w-full overflow-hidden  bg-white shadow-sm border border-gray-100 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
            <div className="relative w-full">
                <Carousel images={event.images} />
            </div>
            <div className="p-6">
                <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-brand-blue">
                    Event
                </p>

                <h3 className="mb-3 text-2xl font-bold text-gray-900">
                    {event.title}
                </h3>

                <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-500 flex gap-2">
                        {isUpcoming(event.date) ? (
                            <span className="px-1 rounded">{FormatDate(event.date)} | Upcoming Event</span>
                        ) : (
                            <span className="  px-1 rounded">
                                <span className="line-through">{FormatDate(event.date)}</span> | Past Event
                            </span>
                        )}
                    </span>

                    <a
                        href={event.url ? event.url : `/event/${event.slug}`}
                        className="uppercase font-semibold text-brand-blue transition-colors hover:text-blue-700"
                    >
                        Read more <span>➡</span>
                    </a>
                </div>
            </div>
        </article>
    );
}