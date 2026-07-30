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
  console.log("totalPages",totalPages);
  return (
    <>
      <SectionWrapper id="team" bg="" className="overflow-hidden">
        {totalPages == 0 &&
        (
          <h2 className="flex justify-center">No Events</h2>
        )}
        {events.items.map((e) => (
          <EventCard event={e} key={e.id}/>
        ))}
      </SectionWrapper>

      <div className="flex justify-center gap-2 py-8">
        {page > 1 && (
          <a href={`/calendar?page=${page - 1}`} className="px-3 py-1 border ">
            Prev
          </a>
        )}
        {pages.map((p, i) =>
          p === "..." ? (
            <span key={`e-${i}`} className="px-3 py-1">
              ...
            </span>
          ) : (
            <a
              key={p}
              href={`/calendar?page=${p}`}
              className={`px-3 py-1 border  ${p === page ? "bg-brand-orange text-white font-bold" : ""}`}
            >
              {p}
            </a>
          )
        )}
        {page < totalPages && (
          <a href={`/calendar?page=${page + 1}`} className="px-3 py-1 border ">
            Next
          </a>
        )}
      </div>
    </>
  );
}