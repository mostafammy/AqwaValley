export function toPagination(
  page: number,
  pageSize: number,
): {
  limit: number;
  offset: number;
} {
  return {
    limit: pageSize,
    offset: (page - 1) * pageSize,
  };
}

export function extractCount(
  rows: ReadonlyArray<{ count: number | string }>,
): number {
  return Number(rows[0]?.count ?? 0);
}
