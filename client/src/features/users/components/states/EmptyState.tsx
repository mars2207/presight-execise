import { Button } from "@/components/ui/Button";

interface EmptyStateProps {
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}

export function EmptyState({ hasActiveFilters, onClearFilters }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <p className="empty-state__title">No users found</p>
      <p className="empty-state__hint">
        {hasActiveFilters
          ? "Try removing some filters or adjusting your search."
          : "There are no users to show yet."}
      </p>
      {hasActiveFilters && (
        <Button variant="secondary" onClick={onClearFilters}>
          Clear all filters
        </Button>
      )}
    </div>
  );
}
