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
}

const CARD_HEIGHT = 152;
const ROW_GAP = 16;
const ROW_HEIGHT = CARD_HEIGHT + ROW_GAP;

/**
 * Virtualized, infinitely-scrolling grid of user cards. Rows (not
 * individual cards) are the virtualization unit — `useColumnCount` decides
 * how many cards fit per row from the container's measured width, and a
 * trailing sentinel row triggers `onLoadMore` once it scrolls into view.
 */
export function UserList({
  users,
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
  nextPageErrorMessage,
  onRetryNextPage,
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
      className="h-[calc(100vh-280px)] min-h-[420px] overflow-y-auto"
      role="feed"
      aria-busy={isFetchingNextPage}
      aria-label="User results"
    >
      <div style={{ height: virtualizer.getTotalSize(), position: "relative", width: "100%" }}>
        {virtualRows.map((virtualRow) => {
          const loader = isLoaderRow(virtualRow.index, users.length, columns);
          const indices = loader ? [] : itemIndicesForRow(virtualRow.index, users.length, columns);

          return (
            <div
              key={virtualRow.key}
              data-index={virtualRow.index}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: virtualRow.size,
                transform: `translateY(${virtualRow.start}px)`,
              }}
            >
              {loader ? (
                <div className="flex h-[152px] items-center justify-center">
                  {nextPageErrorMessage ? (
                    <div className="flex flex-col items-center gap-2 text-center">
                      <p className="text-sm text-rose-600">{nextPageErrorMessage}</p>
                      <button
                        type="button"
                        onClick={onRetryNextPage}
                        className="text-sm font-medium text-indigo-600 underline hover:text-indigo-700"
                      >
                        Retry
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <Spinner className="h-4 w-4" />
                      Loading more…
                    </div>
                  )}
                </div>
              ) : (
                <div
                  className="grid h-[152px] gap-4 pb-4"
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
