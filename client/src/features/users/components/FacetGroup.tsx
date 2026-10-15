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
    <fieldset className="facet-group">
      <legend className="facet-group__legend">{title}</legend>
      {isLoading && displayed.length === 0 ? (
        <FacetSkeleton />
      ) : displayed.length === 0 ? (
        <p className="facet-group__empty">No matches</p>
      ) : (
        <ul className="facet-group__list">
          {displayed.map((facet) => {
            const isSelected = selected.includes(facet.value);
            return (
              <li key={facet.value} className="facet-group__item">
                <label className="facet-group__option">
                  <span className="facet-group__option-label">
                    <input
                      className="facet-group__checkbox"
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => onToggle(facet.value)}
                    />
                    <span className="facet-group__value">{facet.value}</span>
                  </span>
                  <span className="facet-group__count">{facet.count ?? "selected"}</span>
                </label>
              </li>
            );
          })}
        </ul>
      )}
    </fieldset>
  );
}
