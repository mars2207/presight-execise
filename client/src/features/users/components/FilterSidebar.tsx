import type { FacetsResponse } from "../api/types";
import { FacetGroup } from "./FacetGroup";

interface FilterSidebarProps {
  facets: FacetsResponse | undefined;
  isFacetsLoading: boolean;
  selectedNationalities: string[];
  selectedHobbies: string[];
  onToggleNationality: (value: string) => void;
  onToggleHobby: (value: string) => void;
}

export function FilterSidebar({
  facets,
  isFacetsLoading,
  selectedNationalities,
  selectedHobbies,
  onToggleNationality,
  onToggleHobby,
}: FilterSidebarProps) {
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
