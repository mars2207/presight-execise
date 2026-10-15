export function CardSkeleton() {
  return (
    <div className="card-skeleton">
      <div className="card-skeleton__identity">
        <div className="card-skeleton__avatar" />
        <div className="card-skeleton__lines">
          <div className="card-skeleton__line" />
          <div className="card-skeleton__line card-skeleton__line--short" />
        </div>
      </div>
      <div className="card-skeleton__hobbies">
        <div className="card-skeleton__hobby" />
        <div className="card-skeleton__hobby card-skeleton__hobby--narrow" />
      </div>
    </div>
  );
}

export function ListLoadingState() {
  return (
    <div className="skeleton-grid" aria-busy="true" aria-live="polite">
      {Array.from({ length: 9 }, (_, i) => (
        <CardSkeleton key={i} />
      ))}
      <span className="visually-hidden">Loading users…</span>
    </div>
  );
}

export function FacetSkeleton() {
  return (
    <div className="facet-skeleton" aria-hidden="true">
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="facet-skeleton__line" />
      ))}
    </div>
  );
}
