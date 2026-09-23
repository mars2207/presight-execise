import { getJson } from "@/lib/http";
import type { FacetsResponse, UserFiltersState, UsersResponse } from "./types";

function buildFilterParams(filters: UserFiltersState): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  for (const nationality of filters.nationalities) params.append("nationality", nationality);
  for (const hobby of filters.hobbies) params.append("hobby", hobby);
  return params;
}

export async function fetchUsers(
  filters: UserFiltersState,
  page: number,
  limit: number,
  signal?: AbortSignal
): Promise<UsersResponse> {
  const params = buildFilterParams(filters);
  params.set("sort", filters.sort);
  params.set("order", filters.order);
  params.set("page", String(page));
  params.set("limit", String(limit));
  return getJson<UsersResponse>(`/api/users?${params.toString()}`, signal);
}

export async function fetchFacets(filters: UserFiltersState, signal?: AbortSignal): Promise<FacetsResponse> {
  const params = buildFilterParams(filters);
  return getJson<FacetsResponse>(`/api/users/facets?${params.toString()}`, signal);
}
