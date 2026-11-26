export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasPrevious: boolean;
  hasNext: boolean;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: PaginationMeta;
}

export function normalizePagination(
  page?: number,
  pageSize?: number,
  defaultPageSize = 15,
  maxPageSize = 50,
): { page: number; pageSize: number; offset: number } {
  const safePageSize =
    typeof pageSize === "number" && Number.isFinite(pageSize) && pageSize >= 1
      ? Math.min(Math.floor(pageSize), maxPageSize)
      : defaultPageSize;

  const safePage =
    typeof page === "number" && Number.isFinite(page) && page >= 1
      ? Math.floor(page)
      : 1;

  return {
    page: safePage,
    pageSize: safePageSize,
    offset: (safePage - 1) * safePageSize,
  };
}

export function buildPaginationMeta(
  totalItems: number,
  page: number,
  pageSize: number,
): PaginationMeta {
  const safeTotal = Math.max(0, Math.floor(totalItems));
  const safeSize = Math.max(1, Math.floor(pageSize));
  const totalPages = Math.max(1, Math.ceil(safeTotal / safeSize));
  const rawPage =
    typeof page === "number" && Number.isFinite(page) ? Math.floor(page) : 1;
  const safePage = Math.min(Math.max(1, rawPage), totalPages);

  return {
    page: safePage,
    pageSize: safeSize,
    totalItems: safeTotal,
    totalPages,
    hasPrevious: safePage > 1,
    hasNext: safePage < totalPages,
  };
}

export function paginateArray<T>(
  items: readonly T[],
  page: number,
  pageSize: number,
): PaginatedResult<T> {
  const pagination = buildPaginationMeta(items.length, page, pageSize);
  const start = (pagination.page - 1) * pagination.pageSize;
  const sliced = items.slice(start, start + pagination.pageSize);
  return {
    items: sliced,
    pagination,
  };
}
