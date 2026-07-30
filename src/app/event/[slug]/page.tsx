import { fetchEventBySlug } from "@/services/eventService";
import SectionWrapper from "@/components/shared/SectionWrapper";
import Carousel from "@/components/shared/Carousel";

export default async function EventPage({ params }) {
  const { slug } = await params;
  const event = await fetchEventBySlug(slug);

  if (!event) {
    return <div>Event not found.</div>;
  }

  return (
    <SectionWrapper id="event"
      bg=""
      className="py-12">
      <article className="mx-auto max-w-4xl mt-[5%]">
        <Carousel images={event.images} />

        <header className="mt-8">
          <h1 className="text-4xl font-bold text-gray-900">
            {event.title}
          </h1>

          {event.date && (
            <p className="mt-2 text-sm text-gray-500">
              {new Date(event.date).toLocaleDateString()}
            </p>
          )}
        </header>

        <div
          className="prose prose-lg mt-8 max-w-none"
          dangerouslySetInnerHTML={{
            __html: event.content,
          }}
        />
      </article>
    </SectionWrapper>
  );
}
