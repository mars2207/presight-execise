import { useQuery } from "@tanstack/react-query";
import { fetchFacets } from "../api/usersApi";
import type { UserFiltersState } from "../api/types";

export function useFacets(filters: UserFiltersState) {
  return useQuery({
    queryKey: ["facets", filters.q, filters.nationalities, filters.hobbies],
    queryFn: ({ signal }) => fetchFacets(filters, signal),
    // Keep the previous facet counts visible while a new filter combination
    // loads, instead of the sidebar blanking out on every keystroke/toggle.
    placeholderData: (previousData) => previousData,
  });
}
