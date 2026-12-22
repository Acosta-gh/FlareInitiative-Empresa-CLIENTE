import EventsSkeleton, { PaginationSkeleton } from "@/components/events/EventsSkeleton";

export default function Loading() {
  return (
    <main className="min-h-screen bg-white pt-20">
      <div className="pt-16 md:pt-24 pb-4">
        <div className="container mx-auto px-6 max-w-6xl">
          <div className="h-4 w-32 animate-pulse rounded bg-gray-200" />
        </div>
      </div>

      <section className="pb-0 pt-16 md:pb-0 overflow-hidden">
        <div className="container mx-auto px-6 max-w-6xl">
          <div className="max-w-3xl space-y-6">
            <div className="h-3 w-48 animate-pulse rounded bg-gray-200" />
            <div className="h-14 w-full animate-pulse rounded bg-gray-200" />
            <div className="h-14 w-3/4 animate-pulse rounded bg-gray-200" />
            <div className="h-6 w-2/3 animate-pulse rounded bg-gray-200" />
          </div>
        </div>
      </section>

      <section className="py-20 md:py-28">
        <div className="container mx-auto px-6 max-w-6xl">
          <div className="py-8 md:py-12">
            <div className="mx-auto mb-4 h-9 w-56 animate-pulse rounded bg-gray-200" />
            <EventsSkeleton count={1} highlighted />
          </div>

          <div className="py-8 md:py-12">
            <div className="mx-auto mb-4 h-9 w-40 animate-pulse rounded bg-gray-200" />
            <EventsSkeleton />
          </div>

          <PaginationSkeleton />
        </div>
      </section>
    </main>
  );
}
