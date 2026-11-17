export interface UserRow {
  id: number;
  first_name: string;
  last_name: string;
  age: number;
  nationality: string;
}

export interface UserRowWithHobbies extends UserRow {
  hobbies: string[];
}

export interface User {
  id: number;
  firstName: string;
  lastName: string;
  age: number;
  nationality: string;
  hobbies: string[];
  avatar: string;
}

export interface FacetValue {
  value: string;
  count: number;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

export interface UsersResult {
  data: User[];
  pagination: Pagination;
}

export interface FacetsResult {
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

export interface UserFilters {
  q?: string | undefined;
  nationalities: string[];
  hobbies: string[];
}
