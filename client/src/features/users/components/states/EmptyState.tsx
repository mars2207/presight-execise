import { Button } from "@/components/ui/Button";

interface EmptyStateProps {
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}

export function EmptyState({ hasActiveFilters, onClearFilters }: EmptyStateProps) {
  return (
    <div className="flex h-64 flex-col items-center justify-center gap-3 p-6 text-center text-slate-500">
      <p className="text-base font-medium text-slate-700">No users found</p>
      <p className="max-w-sm text-sm">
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
