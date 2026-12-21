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
  // The short ref lets a user's bug report be matched to the server logs.
  if (error instanceof ApiError) return `${error.message} (ref: ${error.requestId.slice(0, 8)})`;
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
  // A failed next page keeps `isFetchNextPageError` (and `isError`) set while
  // it is retried, so hide the error during the retry to show the spinner.
  const nextPageErrorMessage =
    usersQuery.isFetchNextPageError && !usersQuery.isFetchingNextPage ? errorMessage(usersQuery.error) : undefined;
  const facetsErrorMessage = facetsQuery.isError ? errorMessage(facetsQuery.error) : undefined;
  // True while the previous filter's results are shown as a placeholder for
  // the new filter's first page (see `useUsersInfinite`).
  const isRefreshing = usersQuery.isPlaceholderData;

  const sidebar = (
    <FilterSidebar
      facets={facetsQuery.data}
      isFacetsLoading={facetsQuery.isLoading}
      facetsErrorMessage={facetsErrorMessage}
      onRetryFacets={() => facetsQuery.refetch()}
      selectedNationalities={filters.nationalities}
      selectedHobbies={filters.hobbies}
      onToggleNationality={toggleNationality}
      onToggleHobby={toggleHobby}
    />
  );

  function renderResults() {
    if (usersQuery.isPending) return <ListLoadingState />;

    // A next-page failure also sets `isError`; keep the loaded cards and let
    // UserList show that error inline on its trailing row instead.
    if (usersQuery.isError && !usersQuery.isFetchNextPageError) {
      return <ErrorState message={errorMessage(usersQuery.error)} onRetry={() => usersQuery.refetch()} />;
    }

    if (users.length === 0) {
      return <EmptyState hasActiveFilters={hasActiveFilters} onClearFilters={clearAll} />;
    }

    return (
      <UserList
        users={users}
        // The placeholder pages belong to the previous filter, so never page
        // past them into the new one.
        hasNextPage={usersQuery.hasNextPage && !isRefreshing}
        // Structural sharing keeps the first page's identity while more pages
        // are appended; it only changes when a new filter's results land,
        // which is when to go back to the top.
        scrollResetKey={usersQuery.data?.pages[0]}
        isFetchingNextPage={usersQuery.isFetchingNextPage}
        onLoadMore={() => usersQuery.fetchNextPage()}
        nextPageErrorMessage={nextPageErrorMessage}
        onRetryNextPage={() => usersQuery.fetchNextPage()}
      />
    );
  }

  return (
    <div className="user-directory">
      <header className="user-directory__header">
        <div className="user-directory__header-inner">
          <h1 className="user-directory__title">User Directory</h1>
          <p className="user-directory__subtitle">
            {typeof total === "number" ? `${total.toLocaleString()} people` : "Browse, search, and filter people"}
          </p>
        </div>
      </header>

      <div className="user-directory__body">
        <aside className="user-directory__sidebar">
          {sidebar}
        </aside>

        <Drawer open={isMobileFiltersOpen} onClose={() => setIsMobileFiltersOpen(false)} title="Filters">
          {sidebar}
        </Drawer>

        <main className="user-directory__main">
          <div className="user-directory__toolbar">
            <SearchInput value={filters.q} onChange={setQuery} />
            <div className="user-directory__toolbar-actions">
              <button
                type="button"
                onClick={() => setIsMobileFiltersOpen(true)}
                className="user-directory__filters-toggle"
              >
                Filters
                {filters.nationalities.length + filters.hobbies.length > 0 && (
                  <span className="user-directory__filters-count">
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

          <div
            className={
              isRefreshing ? "user-directory__results user-directory__results--refreshing" : "user-directory__results"
            }
            aria-busy={isRefreshing}
          >
            {renderResults()}
          </div>
        </main>
      </div>
    </div>
  );
}
