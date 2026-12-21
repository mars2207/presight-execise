import { SORT_FIELDS, type SortField, type SortOrder, type UserFiltersState } from "../api/types";

const DEFAULT_SORT: SortField = "first_name";
const DEFAULT_ORDER: SortOrder = "asc";

function isSortField(value: string): value is SortField {
  return (SORT_FIELDS as readonly string[]).includes(value);
}

/** Pure parser: URLSearchParams -> view state. Kept separate from the hook so it's testable without a router. */
export function parseFilters(searchParams: URLSearchParams): UserFiltersState {
  const sortParam = searchParams.get("sort");
  const orderParam = searchParams.get("order");

  return {
    q: searchParams.get("q") ?? "",
    // Dedupe so a hand-edited/shared URL like `?hobby=X&hobby=X` doesn't render duplicate chips (duplicate React keys).
    nationalities: [...new Set(searchParams.getAll("nationality"))],
    hobbies: [...new Set(searchParams.getAll("hobby"))],
    sort: sortParam && isSortField(sortParam) ? sortParam : DEFAULT_SORT,
    order: orderParam === "desc" ? "desc" : DEFAULT_ORDER,
  };
}

/** Adds `value` to `current` if absent, removes it if present — used by both hobby and nationality toggles. */
export function toggleInList(current: string[], value: string): string[] {
  return current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
}
