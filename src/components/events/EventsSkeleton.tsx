export default function EventsSkeleton({
    count = 3,
    highlighted = false,
}: {
    count?: number;
    highlighted?: boolean;
}) {
    return (
        <div className="space-y-4">
            {Array.from({ length: count }).map((_, i) => (
                <div
                    key={i}
                    className={`mb-4 w-full overflow-hidden border bg-white shadow-sm ${
                        highlighted ? "border-[#f9d5d0]" : "border-gray-100"
                    }`}
                >
                    <div className="h-85 w-full animate-pulse bg-gray-200" />
                    <div className="p-6">
                        <div className="mb-2 h-4 w-16 animate-pulse rounded bg-gray-200" />
                        <div className="mb-3 h-8 w-2/3 animate-pulse rounded bg-gray-200" />
                        <div className="flex items-center justify-between">
                            <div className="h-5 w-56 max-w-[55%] animate-pulse rounded bg-gray-200" />
                            <div className="h-5 w-24 animate-pulse rounded bg-gray-200" />
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}

export function PaginationSkeleton() {
    return (
        <div className="flex justify-center gap-2 py-8">
            {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-9 w-9 animate-pulse rounded border border-gray-100 bg-gray-200" />
            ))}
        </div>
    );
}
