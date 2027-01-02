export default function Loading() {
  return (
    <div
      className="mx-auto max-w-[1280px] space-y-4 px-4 pb-10 pt-[72px]"
      role="status"
      aria-label="Loading page"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <div className="h-7 w-64 animate-pulse rounded-md bg-muted-surface" />
          <div className="h-4 w-80 max-w-full animate-pulse rounded-md bg-muted-surface" />
        </div>
        <div className="h-10 w-36 animate-pulse rounded-md bg-muted-surface" />
      </div>

      <div className="grid grid-cols-1 gap-4 pt-2 md:grid-cols-2">
        {[0, 1, 2, 3].map((idx) => (
          <div key={idx} className="clinical-card p-5">
            <div className="h-5 w-44 animate-pulse rounded bg-muted-surface" />
            <div className="mt-2 h-4 w-60 max-w-full animate-pulse rounded bg-muted-surface" />
            <div className="mt-5 h-10 w-full animate-pulse rounded-md bg-muted-surface" />
          </div>
        ))}
      </div>
    </div>
  );
}
