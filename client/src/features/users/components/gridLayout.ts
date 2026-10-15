/** Responsive column breakpoints for the card grid; must match the 640px/1024px media queries in styles/index.css. */
export function computeColumnCount(containerWidth: number): number {
  if (containerWidth >= 1024) return 3;
  if (containerWidth >= 640) return 2;
  return 1;
}

/** Total virtualized rows: one per `columns` items, plus a trailing sentinel/loader row when more pages exist. */
export function computeRowCount(itemCount: number, columns: number, hasNextPage: boolean): number {
  const contentRows = Math.ceil(itemCount / columns);
  return contentRows + (hasNextPage ? 1 : 0);
}

/** Whether the row at `rowIndex` is the trailing loader/sentinel row rather than a row of real cards. */
export function isLoaderRow(rowIndex: number, itemCount: number, columns: number): boolean {
  return rowIndex * columns >= itemCount;
}

/** The item indices (into the flat user array) that belong on row `rowIndex`. */
export function itemIndicesForRow(rowIndex: number, itemCount: number, columns: number): number[] {
  const start = rowIndex * columns;
  const indices: number[] = [];
  for (let i = start; i < Math.min(start + columns, itemCount); i++) indices.push(i);
  return indices;
}
