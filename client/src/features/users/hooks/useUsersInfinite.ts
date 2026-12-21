import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { fetchUsers } from "../api/usersApi";
import type { UserFiltersState } from "../api/types";

export const PAGE_SIZE = 30;

export function useUsersInfinite(filters: UserFiltersState) {
  return useInfiniteQuery({
    queryKey: ["users", filters],
    queryFn: ({ pageParam, signal }) => fetchUsers(filters, pageParam, PAGE_SIZE, signal),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => (lastPage.pagination.hasMore ? lastPage.pagination.page + 1 : undefined),
    // Every filter/sort change is a new query key. Without this the list
    // would drop to the skeleton (`isPending`) and remount on each toggle,
    // which on a fast API reads as a flash. Instead keep showing the previous
    // results (`isPlaceholderData`) until the new ones arrive.
    placeholderData: keepPreviousData,
  });
}
