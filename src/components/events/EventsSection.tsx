import Link from "next/link";
import { fetchEvents, EVENTS_PER_PAGE } from "@/services/eventService";
import SectionWrapper from "@/components/shared/SectionWrapper";
import EventCard from "@/components/events/EventCard";

function buildPagination(current: number, total: number): (number | "...")[] {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const set = new Set<number>();
  set.add(1);
  set.add(total);
  set.add(current);
  if (current - 1 >= 1) set.add(current - 1);
  if (current + 1 <= total) set.add(current + 1);

  const sorted = Array.from(set).sort((a, b) => a - b);

  const result: (number | "...")[] = [];
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) {
      result.push("...");
    }
    result.push(sorted[i]);
  }

  return result;
}

export default async function EventsSection({ page }) {
  const events = await fetchEvents(page);
  const totalPages = Math.ceil(events.totalItems / EVENTS_PER_PAGE);
  const pages = buildPagination(page, totalPages);
  console.log("totalPages", totalPages);


  const highlighted = events.items.filter(event => event.highlighted);
  const theRest = events.items.filter(event => !event.highlighted);

  return (
    <>
      {highlighted.length > 0 && (
        <SectionWrapper id="" bg="" padding="py-8 md:py-12" className="overflow-hidden">
          <h2 className="text-3xl md:text-4xl font-bold text-brand-dark font-brand-heading mb-0 text-center mb-4">
            Highlighted Events
          </h2>

          {highlighted.map((e) => (
            <EventCard event={e} key={e.id} highlighted={e.highlighted}/>
          ))}
        </SectionWrapper>
      )}

      <SectionWrapper id="" bg="" padding="py-8 md:py-12" className="overflow-hidden">
        {totalPages == 0 &&
          (
            <h2 className="flex justify-center">No Events</h2>
          )}
        <h2 className="text-3xl md:text-4xl font-bold text-brand-dark font-brand-heading mb-0 text-center mb-4">Events</h2>
        {theRest.map((e) => (
          <EventCard event={e} key={e.id} />
        ))}
      </SectionWrapper>

      <div className="flex justify-center gap-2 py-8">
        {page > 1 && (
          <Link href={`/calendar?page=${page - 1}`} className="px-3 py-1 border ">
            Prev
          </Link>
        )}
        {pages.map((p, i) =>
          p === "..." ? (
            <span key={`e-${i}`} className="px-3 py-1">
              ...
            </span>
          ) : (
            <Link
              key={p}
              href={`/calendar?page=${p}`}
              className={`px-3 py-1 border  ${p === page ? "bg-brand-orange text-white font-bold" : ""}`}
            >
              {p}
            </Link>
          )
        )}
        {page < totalPages && (
          <Link href={`/calendar?page=${page + 1}`} className="px-3 py-1 border ">
            Next
          </Link>
        )}
      </div>
    </>
  );
}