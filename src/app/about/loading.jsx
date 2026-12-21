import TeamSkeleton from "@/components/about/TeamSkeleton";

export default function Loading() {
  return (
    <main className="min-h-screen bg-white pt-20">
      <div className="pt-16 md:pt-24 pb-4">
        <div className="container mx-auto px-6 max-w-6xl">
          <div className="h-4 w-32 animate-pulse rounded bg-gray-200" />
        </div>
      </div>

      <section className="pb-12 pt-16 md:pb-16 overflow-hidden">
        <div className="container mx-auto px-6 max-w-6xl">
          <div className="max-w-3xl space-y-6">
            <div className="h-3 w-32 animate-pulse rounded bg-gray-200" />
            <div className="h-14 w-full animate-pulse rounded bg-gray-200" />
            <div className="h-14 w-3/4 animate-pulse rounded bg-gray-200" />
            <div className="h-6 w-2/3 animate-pulse rounded bg-gray-200" />
          </div>
        </div>
      </section>

      <section className="py-20 md:py-32">
        <div className="container mx-auto px-6 max-w-6xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 lg:gap-24 items-center">
            <div className="lg:col-span-6">
              <div className="h-[500px] w-full animate-pulse rounded bg-gray-200" />
            </div>
            <div className="lg:col-span-6 space-y-4">
              <div className="h-10 w-3/4 animate-pulse rounded bg-gray-200" />
              <div className="h-4 w-full animate-pulse rounded bg-gray-200" />
              <div className="h-4 w-11/12 animate-pulse rounded bg-gray-200" />
              <div className="h-4 w-full animate-pulse rounded bg-gray-200" />
              <div className="h-4 w-10/12 animate-pulse rounded bg-gray-200" />
              <div className="h-4 w-full animate-pulse rounded bg-gray-200" />
              <div className="h-4 w-9/12 animate-pulse rounded bg-gray-200" />
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-gray-100 bg-white py-20 md:py-28">
        <div className="container mx-auto px-6 max-w-6xl">
          <div className="max-w-2xl mx-auto mb-20 text-center space-y-4">
            <div className="mx-auto h-10 w-64 animate-pulse rounded bg-gray-200" />
            <div className="mx-auto h-5 w-80 max-w-full animate-pulse rounded bg-gray-200" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-56 animate-pulse rounded bg-gray-200" />
            ))}
          </div>
        </div>
      </section>

      <TeamSkeleton />
    </main>
  );
}
