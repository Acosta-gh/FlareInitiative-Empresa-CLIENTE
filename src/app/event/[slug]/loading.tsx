export default function Loading() {
  return (
    <div className="mx-auto max-w-4xl py-12 px-4">
      <div className="h-64 w-full animate-pulse rounded-xl bg-gray-200" />
      <div className="mt-8 space-y-4">
        <div className="h-10 w-3/4 animate-pulse rounded bg-gray-200" />
        <div className="h-4 w-1/4 animate-pulse rounded bg-gray-200" />
        <div className="mt-8 space-y-3">
          <div className="h-4 w-full animate-pulse rounded bg-gray-200" />
          <div className="h-4 w-5/6 animate-pulse rounded bg-gray-200" />
          <div className="h-4 w-4/6 animate-pulse rounded bg-gray-200" />
        </div>
      </div>
    </div>
  );
}
