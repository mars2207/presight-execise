import type { FacetValue } from "../api/types";
import { FacetSkeleton } from "./states/LoadingState";

interface FacetGroupProps {
  title: string;
  facets: FacetValue[];
  selected: string[];
  onToggle: (value: string) => void;
  isLoading: boolean;
}

/**
 * Renders the top-20 facet values with counts. Faceted (non-self-limiting)
 * semantics: this list is computed by the server ignoring its *own*
 * dimension's selection (e.g. the hobby list still reflects text +
 * nationality filters, just not the hobby selection), so picking one value
 * doesn't collapse the list down to only that value — you can keep adding
 * more. Anything the user has selected that fell out of the current top-20
 * stays pinned at the bottom so it's still visible and removable.
 */
export function FacetGroup({ title, facets, selected, onToggle, isLoading }: FacetGroupProps) {
  const pinned = selected
    .filter((value) => !facets.some((facet) => facet.value === value))
    .map((value) => ({ value, count: undefined as number | undefined }));
  const displayed = [...facets.map((f) => ({ value: f.value, count: f.count as number | undefined })), ...pinned];

  return (
    <fieldset className="border-t border-slate-200 pt-4 first:border-t-0 first:pt-0">
      <legend className="mb-2 text-sm font-semibold text-slate-900">{title}</legend>
      {isLoading && displayed.length === 0 ? (
        <FacetSkeleton />
      ) : displayed.length === 0 ? (
        <p className="text-sm text-slate-400">No matches</p>
      ) : (
        <ul className="max-h-64 space-y-0.5 overflow-y-auto pr-1">
          {displayed.map((facet) => {
            const isSelected = selected.includes(facet.value);
            return (
              <li key={facet.value}>
                <label className="flex cursor-pointer items-center justify-between gap-2 rounded px-1.5 py-1 text-sm hover:bg-slate-50">
                  <span className="flex min-w-0 items-center gap-2">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => onToggle(facet.value)}
                      className="h-4 w-4 flex-shrink-0 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="truncate text-slate-700">{facet.value}</span>
                  </span>
                  <span className="flex-shrink-0 text-xs tabular-nums text-slate-400">
                    {facet.count ?? "selected"}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      )}
    </fieldset>
  );
}
