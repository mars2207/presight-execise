import { useInfiniteQuery } from "@tanstack/react-query";
import { fetchUsers } from "../api/usersApi";
import type { UserFiltersState } from "../api/types";

export const PAGE_SIZE = 30;

export function useUsersInfinite(filters: UserFiltersState) {
  return useInfiniteQuery({
    queryKey: ["users", filters],
    queryFn: ({ pageParam, signal }) => fetchUsers(filters, pageParam, PAGE_SIZE, signal),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => (lastPage.pagination.hasMore ? lastPage.pagination.page + 1 : undefined),
  });
}
