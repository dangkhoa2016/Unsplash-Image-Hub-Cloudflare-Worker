import type { PaginatedResponse } from '@app/shared';

export interface PaginationParams {
  page: number;
  limit: number;
}

export function buildPagination(
  page: number,
  limit: number,
  total: number
): PaginatedResponse<never>['pagination'] {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit) || 1,
  };
}

export function buildPaginatedResponse<T>(
  items: T[],
  total: number,
  params: PaginationParams
): PaginatedResponse<T> {
  return {
    items,
    pagination: buildPagination(params.page, params.limit, total),
  };
}
