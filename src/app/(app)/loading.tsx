export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="mb-6">
        <div className="h-7 w-40 animate-pulse rounded-md bg-line" />
        <div className="mt-2.5 h-4 w-72 animate-pulse rounded-md bg-line/70" />
      </div>
      <div className="space-y-6">
        <div className="h-[102px] animate-pulse rounded-lg border border-line bg-surface" />
        <div className="grid gap-6 lg:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="h-56 animate-pulse rounded-lg border border-line bg-surface" />
          ))}
        </div>
      </div>
    </div>
  );
}
