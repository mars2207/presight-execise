export const SORT_FIELDS = ["first_name", "last_name", "age", "nationality"] as const;
export type SortField = (typeof SORT_FIELDS)[number];
export type SortOrder = "asc" | "desc";

export interface ApiUser {
  id: number;
  firstName: string;
  lastName: string;
  age: number;
  nationality: string;
  hobbies: string[];
  avatar: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

export interface UsersResponse {
  data: ApiUser[];
  pagination: Pagination;
}

export interface FacetValue {
  value: string;
  count: number;
}

export interface FacetsResponse {
  /** Top 20 hobbies for the current filters. */
  hobbies: FacetValue[];
  /** Top 20 nationalities for the current filters (ignoring the nationality selection). */
  nationalities: FacetValue[];
  /** Counts for every selected value under the same rules, including zeros and values outside the top 20. */
  selected: {
    hobbies: FacetValue[];
    nationalities: FacetValue[];
  };
}

/** The filter/sort portion of view state — everything that lives in the URL except pagination. */
export interface UserFiltersState {
  q: string;
  nationalities: string[];
  hobbies: string[];
  sort: SortField;
  order: SortOrder;
}
