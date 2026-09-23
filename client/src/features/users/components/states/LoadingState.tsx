export function CardSkeleton() {
  return (
    <div className="h-full animate-pulse rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex gap-3">
        <div className="h-12 w-12 flex-shrink-0 rounded-full bg-slate-200" />
        <div className="flex-1 space-y-2 pt-1">
          <div className="h-4 w-2/3 rounded bg-slate-200" />
          <div className="h-3 w-1/2 rounded bg-slate-200" />
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <div className="h-5 w-16 rounded-full bg-slate-200" />
        <div className="h-5 w-12 rounded-full bg-slate-200" />
      </div>
    </div>
  );
}

export function ListLoadingState() {
  return (
    <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-live="polite">
      {Array.from({ length: 9 }, (_, i) => (
        <CardSkeleton key={i} />
      ))}
      <span className="sr-only">Loading users…</span>
    </div>
  );
}

export function FacetSkeleton() {
  return (
    <div className="space-y-2" aria-hidden="true">
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="h-4 w-full animate-pulse rounded bg-slate-200" />
      ))}
    </div>
  );
}
