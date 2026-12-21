export default function TeamSkeleton({ count = 3 }) {
  return (
    <section className="bg-[#f8f7f5] py-20 md:py-28 overflow-hidden">
      <div className="container mx-auto px-6 max-w-6xl">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6">
          <div className="max-w-xl space-y-3">
            <div className="h-3 w-24 animate-pulse rounded bg-gray-200" />
            <div className="h-12 w-80 max-w-full animate-pulse rounded bg-gray-200" />
            <div className="h-12 w-64 max-w-full animate-pulse rounded bg-gray-200" />
          </div>
          <div className="w-24 h-1.5 bg-gray-200 rounded-full hidden md:block mb-4 animate-pulse" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-3 gap-x-6 gap-y-12">
          {Array.from({ length: count }).map((_, i) => (
            <div key={i}>
              <div className="relative h-[400px] w-full rounded-2xl overflow-hidden mb-6 bg-gray-200 animate-pulse" />
              <div className="px-2 space-y-2">
                <div className="h-6 w-40 animate-pulse rounded bg-gray-200" />
                <div className="h-4 w-28 animate-pulse rounded bg-gray-200" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
