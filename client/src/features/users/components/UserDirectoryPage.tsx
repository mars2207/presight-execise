import { useMemo, useState } from "react";
import { useUserFilters } from "../hooks/useUserFilters";
import { useUsersInfinite } from "../hooks/useUsersInfinite";
import { useFacets } from "../hooks/useFacets";
import { SearchInput } from "./SearchInput";
import { SortControls } from "./SortControls";
import { SelectedFilterChips } from "./SelectedFilterChips";
import { FilterSidebar } from "./FilterSidebar";
import { UserList } from "./UserList";
import { ListLoadingState } from "./states/LoadingState";
import { EmptyState } from "./states/EmptyState";
import { ErrorState } from "./states/ErrorState";
import { Drawer } from "@/components/ui/Drawer";
import { ApiError } from "@/lib/http";

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "An unexpected error occurred.";
}

export function UserDirectoryPage() {
  const { filters, setQuery, toggleNationality, toggleHobby, setSort, setOrder, clearAll, hasActiveFilters } =
    useUserFilters();
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);

  const usersQuery = useUsersInfinite(filters);
  const facetsQuery = useFacets(filters);

  const users = useMemo(() => usersQuery.data?.pages.flatMap((page) => page.data) ?? [], [usersQuery.data]);
  const total = usersQuery.data?.pages[0]?.pagination.total;
  // Computed against the un-narrowed query result so TS keeps `error`'s type
  // intact (chaining this through nested ternaries below loses it to `never`).
  const nextPageErrorMessage = usersQuery.isFetchNextPageError ? errorMessage(usersQuery.error) : undefined;

  const sidebar = (
    <FilterSidebar
      facets={facetsQuery.data}
      isFacetsLoading={facetsQuery.isLoading}
      selectedNationalities={filters.nationalities}
      selectedHobbies={filters.hobbies}
      onToggleNationality={toggleNationality}
      onToggleHobby={toggleHobby}
    />
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-4">
          <h1 className="text-lg font-semibold text-slate-900">User Directory</h1>
          <p className="text-sm text-slate-500">
            {typeof total === "number" ? `${total.toLocaleString()} people` : "Browse, search, and filter people"}
          </p>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl flex-col gap-4 p-4 md:flex-row md:items-start">
        <aside className="hidden w-64 flex-shrink-0 rounded-xl border border-slate-200 bg-white p-4 md:block">
          {sidebar}
        </aside>

        <Drawer open={isMobileFiltersOpen} onClose={() => setIsMobileFiltersOpen(false)} title="Filters">
          {sidebar}
        </Drawer>

        <main className="min-w-0 flex-1 space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <SearchInput value={filters.q} onChange={setQuery} />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsMobileFiltersOpen(true)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 md:hidden"
              >
                Filters
                {filters.nationalities.length + filters.hobbies.length > 0 && (
                  <span className="ml-1.5 rounded-full bg-indigo-600 px-1.5 py-0.5 text-xs font-semibold text-white">
                    {filters.nationalities.length + filters.hobbies.length}
                  </span>
                )}
              </button>
              <SortControls sort={filters.sort} order={filters.order} onSortChange={setSort} onOrderChange={setOrder} />
            </div>
          </div>

          <SelectedFilterChips
            nationalities={filters.nationalities}
            hobbies={filters.hobbies}
            onRemoveNationality={toggleNationality}
            onRemoveHobby={toggleHobby}
            onClearAll={clearAll}
          />

          <div className="rounded-xl border border-slate-200 bg-white">
            {usersQuery.isPending ? (
              <ListLoadingState />
            ) : usersQuery.isError ? (
              <ErrorState message={errorMessage(usersQuery.error)} onRetry={() => usersQuery.refetch()} />
            ) : users.length === 0 ? (
              <EmptyState hasActiveFilters={hasActiveFilters} onClearFilters={clearAll} />
            ) : (
              <UserList
                users={users}
                hasNextPage={usersQuery.hasNextPage}
                isFetchingNextPage={usersQuery.isFetchingNextPage}
                onLoadMore={() => usersQuery.fetchNextPage()}
                nextPageErrorMessage={nextPageErrorMessage}
                onRetryNextPage={() => usersQuery.fetchNextPage()}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
