import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import type { SortField, SortOrder, UserFiltersState } from "../api/types";
import { parseFilters, toggleInList } from "./urlState";

export interface UseUserFiltersResult {
  filters: UserFiltersState;
  setQuery: (q: string) => void;
  toggleNationality: (value: string) => void;
  toggleHobby: (value: string) => void;
  setSort: (sort: SortField) => void;
  setOrder: (order: SortOrder) => void;
  clearAll: () => void;
  hasActiveFilters: boolean;
}

/**
 * Single source of truth for filter/sort state: the URL. Every setter here
 * rewrites the query string (via `replace`, so typing/toggling filters
 * doesn't spam browser history); reading is always derived fresh from
 * `searchParams`, so reload / back-forward / a pasted link all restore the
 * same view for free.
 */
export function useUserFilters(): UseUserFiltersResult {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo(() => parseFilters(searchParams), [searchParams]);

  const updateParams = useCallback(
    (mutate: (params: URLSearchParams) => void) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          mutate(next);
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const setQuery = useCallback(
    (q: string) => {
      updateParams((params) => {
        if (q) params.set("q", q);
        else params.delete("q");
      });
    },
    [updateParams]
  );

  const toggleValue = useCallback(
    (key: "nationality" | "hobby", value: string) => {
      updateParams((params) => {
        const next = toggleInList(params.getAll(key), value);
        params.delete(key);
        for (const v of next) params.append(key, v);
      });
    },
    [updateParams]
  );

  const toggleNationality = useCallback((value: string) => toggleValue("nationality", value), [toggleValue]);
  const toggleHobby = useCallback((value: string) => toggleValue("hobby", value), [toggleValue]);

  const setSort = useCallback(
    (sort: SortField) => {
      updateParams((params) => params.set("sort", sort));
    },
    [updateParams]
  );

  const setOrder = useCallback(
    (order: SortOrder) => {
      updateParams((params) => params.set("order", order));
    },
    [updateParams]
  );

  const clearAll = useCallback(() => {
    setSearchParams(new URLSearchParams(), { replace: true });
  }, [setSearchParams]);

  const hasActiveFilters =
    filters.q.length > 0 || filters.nationalities.length > 0 || filters.hobbies.length > 0;

  return { filters, setQuery, toggleNationality, toggleHobby, setSort, setOrder, clearAll, hasActiveFilters };
}
