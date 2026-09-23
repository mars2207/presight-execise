/** Whether a further page exists after `page` (1-indexed) given `limit` rows per page and `total` matching rows. */
export function computeHasMore(page: number, limit: number, total: number): boolean {
  return page * limit < total;
}
