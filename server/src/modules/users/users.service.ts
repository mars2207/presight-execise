import {
  findUsers,
  getHobbyFacets,
  getNationalityFacets,
  getSelectedHobbyCounts,
  getSelectedNationalityCounts,
} from "./users.repository.js";
import { toUser } from "./users.mapper.js";
import { computeHasMore } from "../../lib/pagination.js";
import type { FacetsQuery, UsersQuery } from "./users.schema.js";
import type { FacetsResult, UsersResult } from "./users.types.js";

export function listUsers(query: UsersQuery): UsersResult {
  const { rows, total } = findUsers(
    { q: query.q, nationalities: query.nationality, hobbies: query.hobby },
    query.sort,
    query.order,
    query.page,
    query.limit
  );

  return {
    data: rows.map(toUser),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      hasMore: computeHasMore(query.page, query.limit, total),
    },
  };
}

export function getFacets(query: FacetsQuery): FacetsResult {
  const filters = { q: query.q, nationalities: query.nationality, hobbies: query.hobby };
  return {
    hobbies: getHobbyFacets(filters),
    nationalities: getNationalityFacets({ q: query.q, hobbies: query.hobby }),
    selected: {
      hobbies: getSelectedHobbyCounts(filters),
      nationalities: getSelectedNationalityCounts(filters),
    },
  };
}
