import type { FacetValue } from "../api/types";
import { FacetSkeleton } from "./states/LoadingState";

interface FacetGroupProps {
  title: string;
  facets: FacetValue[];
  /** Server counts for every selected value (including 0 and values outside the top 20). */
  selectedCounts: FacetValue[];
  selected: string[];
  onToggle: (value: string) => void;
  isLoading: boolean;
}

/**
 * Renders the top-20 facet values with counts as computed by the server.
 * Hobby counts reflect the full current result set (AND semantics: "how many
 * of these users also have X"); nationality counts ignore the nationality
 * selection itself so you can keep OR-ing more countries in. Anything the
 * user has selected that fell out of the current top-20 stays pinned at the
 * bottom with its real count (from `selectedCounts`), so it's still visible
 * and removable, and a 0 is shown dimmed rather than hidden.
 */
export function FacetGroup({ title, facets, selectedCounts, selected, onToggle, isLoading }: FacetGroupProps) {
  const selectedCountByValue = new Map(selectedCounts.map((f) => [f.value, f.count]));
  const pinned = selected
    .filter((value) => !facets.some((facet) => facet.value === value))
    // `undefined` only while a just-toggled value's counts are still loading.
    .map((value) => ({ value, count: selectedCountByValue.get(value) }));
  const displayed = [...facets.map((f) => ({ value: f.value, count: f.count as number | undefined })), ...pinned];

  function renderOptions() {
    if (isLoading && displayed.length === 0) return <FacetSkeleton />;

    if (displayed.length === 0) return <p className="facet-group__empty">No matches</p>;

    return (
      <ul className="facet-group__list">
        {displayed.map((facet) => {
          const isSelected = selected.includes(facet.value);
          const isZero = facet.count === 0;
          return (
            <li key={facet.value} className="facet-group__item">
              <label className={isZero ? "facet-group__option facet-group__option--zero" : "facet-group__option"}>
                <span className="facet-group__option-label">
                  <input
                    className="facet-group__checkbox"
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => onToggle(facet.value)}
                  />
                  <span className="facet-group__value">{facet.value}</span>
                </span>
                <span className="facet-group__count">{facet.count ?? "…"}</span>
              </label>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <fieldset className="facet-group">
      <legend className="facet-group__legend">{title}</legend>
      {renderOptions()}
    </fieldset>
  );
}
