export default function EventsSkeleton({ count = 3 }: { count?: number }) {
    return (
        <div className="space-y-4">
            {Array.from({ length: count }).map((_, i) => (
                <div
                    key={i}
                    className="mb-4 w-full overflow-hidden border border-gray-100 bg-white shadow-sm"
                >
                    <div className="h-85 w-full animate-pulse bg-gray-200" />
                    <div className="space-y-3 p-6">
                        <div className="h-3 w-16 animate-pulse rounded bg-gray-200" />
                        <div className="h-7 w-2/3 animate-pulse rounded bg-gray-200" />
                        <div className="flex items-center justify-between pt-2">
                            <div className="h-4 w-40 animate-pulse rounded bg-gray-200" />
                            <div className="h-4 w-24 animate-pulse rounded bg-gray-200" />
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}
