import type { FacetsResponse } from "../api/types";
import { FacetGroup } from "./FacetGroup";

interface FilterSidebarProps {
  facets: FacetsResponse | undefined;
  isFacetsLoading: boolean;
  facetsErrorMessage?: string | undefined;
  onRetryFacets: () => void;
  selectedNationalities: string[];
  selectedHobbies: string[];
  onToggleNationality: (value: string) => void;
  onToggleHobby: (value: string) => void;
}

export function FilterSidebar({
  facets,
  isFacetsLoading,
  facetsErrorMessage,
  onRetryFacets,
  selectedNationalities,
  selectedHobbies,
  onToggleNationality,
  onToggleHobby,
}: FilterSidebarProps) {
  // Without this, a failed facets request would render as "No matches".
  // Selected filters stay removable via the chips above the results.
  if (facetsErrorMessage) {
    return (
      <div className="filter-sidebar">
        <div className="filter-sidebar__error" role="alert">
          <p className="filter-sidebar__error-title">Couldn't load filters</p>
          <p className="filter-sidebar__error-message">{facetsErrorMessage}</p>
          <button type="button" onClick={onRetryFacets} className="filter-sidebar__retry">
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="filter-sidebar">
      <FacetGroup
        title="Nationality"
        facets={facets?.nationalities ?? []}
        selectedCounts={facets?.selected.nationalities ?? []}
        selected={selectedNationalities}
        onToggle={onToggleNationality}
        isLoading={isFacetsLoading}
      />
      <FacetGroup
        title="Hobbies"
        facets={facets?.hobbies ?? []}
        selectedCounts={facets?.selected.hobbies ?? []}
        selected={selectedHobbies}
        onToggle={onToggleHobby}
        isLoading={isFacetsLoading}
      />
    </div>
  );
}
