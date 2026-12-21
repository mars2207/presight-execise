import { useEffect, useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import type { ApiUser } from "../api/types";
import { UserCard } from "./UserCard";
import { Spinner } from "@/components/ui/Spinner";
import { useColumnCount } from "../hooks/useColumnCount";
import { computeRowCount, isLoaderRow, itemIndicesForRow } from "./gridLayout";

interface UserListProps {
  users: ApiUser[];
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  onLoadMore: () => void;
  nextPageErrorMessage?: string | undefined;
  onRetryNextPage: () => void;
  /** The list scrolls back to the top whenever this value changes identity. */
  scrollResetKey?: unknown;
}

/** Must stay in sync with `--card-height` / `--row-gap` in styles/index.css. */
const CARD_HEIGHT = 152;
const ROW_GAP = 16;
const ROW_HEIGHT = CARD_HEIGHT + ROW_GAP;

interface LoaderRowProps {
  errorMessage?: string | undefined;
  onRetry: () => void;
}

/** The trailing row: a spinner while the next page loads, or its error with a Retry button. */
function LoaderRow({ errorMessage, onRetry }: LoaderRowProps) {
  if (errorMessage) {
    return (
      <div className="user-list__loader">
        <div className="user-list__loader-error">
          <p className="user-list__loader-error-message">{errorMessage}</p>
          <button type="button" onClick={onRetry} className="user-list__loader-retry">
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="user-list__loader">
      <div className="user-list__loader-status">
        <Spinner size="small" />
        Loading more…
      </div>
    </div>
  );
}

/**
 * Virtualized, infinitely-scrolling grid of user cards. Rows (not
 * individual cards) are the virtualization unit — `useColumnCount` decides
 * how many cards fit per row from the container's measured width, and a
 * trailing sentinel row triggers `onLoadMore` once it scrolls into view.
 * Row offsets and the per-row column count come from the virtualizer and
 * the measured width, so those stay as inline styles.
 */
export function UserList({
  users,
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
  nextPageErrorMessage,
  onRetryNextPage,
  scrollResetKey,
}: UserListProps) {
  const parentRef = useRef<HTMLDivElement>(null);
  const columns = useColumnCount(parentRef);
  const rowCount = computeRowCount(users.length, columns, hasNextPage);

  const virtualizer = useVirtualizer({
    count: rowCount,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 4,
  });

  const virtualRows = virtualizer.getVirtualItems();
  const lastVirtualRow = virtualRows[virtualRows.length - 1];
  const lastRowIndex = lastVirtualRow?.index;

  // The list stays mounted across filter changes (no skeleton in between),
  // so a new result set would otherwise open at the old scroll offset.
  useEffect(() => {
    virtualizer.scrollToOffset(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrollResetKey]);

  useEffect(() => {
    if (lastRowIndex === undefined) return;
    if (!hasNextPage || isFetchingNextPage || nextPageErrorMessage) return;
    if (isLoaderRow(lastRowIndex, users.length, columns)) {
      onLoadMore();
    }
  }, [lastRowIndex, hasNextPage, isFetchingNextPage, nextPageErrorMessage, users.length, columns, onLoadMore]);

  return (
    <div
      ref={parentRef}
      className="user-list"
      role="feed"
      aria-busy={isFetchingNextPage}
      aria-label="User results"
    >
      <div className="user-list__canvas" style={{ height: virtualizer.getTotalSize() }}>
        {virtualRows.map((virtualRow) => {
          const loader = isLoaderRow(virtualRow.index, users.length, columns);
          const indices = loader ? [] : itemIndicesForRow(virtualRow.index, users.length, columns);

          return (
            <div
              key={virtualRow.key}
              className="user-list__row"
              data-index={virtualRow.index}
              style={{ height: virtualRow.size, transform: `translateY(${virtualRow.start}px)` }}
            >
              {loader ? (
                <LoaderRow errorMessage={nextPageErrorMessage} onRetry={onRetryNextPage} />
              ) : (
                <div
                  className="user-list__grid"
                  style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
                >
                  {indices.map((index) => {
                    const user = users[index];
                    return user ? <UserCard key={user.id} user={user} /> : null;
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
