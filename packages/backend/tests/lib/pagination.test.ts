import { describe, it, expect } from 'vitest';
import { buildPagination, buildPaginatedResponse } from '../../src/lib/pagination';

describe('pagination', () => {
  describe('buildPagination', () => {
    it('should return pagination metadata for given page/limit/total', () => {
      const result = buildPagination(1, 10, 25);

      expect(result).toEqual({
        page: 1,
        limit: 10,
        total: 25,
        totalPages: 3,
      });
    });

    it('should handle exact total matching full pages', () => {
      const result = buildPagination(1, 10, 20);

      expect(result.totalPages).toBe(2);
    });

    it('should handle last page with partial items', () => {
      const result = buildPagination(3, 10, 25);

      expect(result).toEqual({
        page: 3,
        limit: 10,
        total: 25,
        totalPages: 3,
      });
    });

    it('should return 1 totalPage when total is 0', () => {
      const result = buildPagination(1, 10, 0);

      expect(result.totalPages).toBe(1);
    });

    it('should handle single item total', () => {
      const result = buildPagination(1, 5, 1);

      expect(result.totalPages).toBe(1);
    });

    it('should handle limit of 1', () => {
      const result = buildPagination(1, 1, 100);

      expect(result.totalPages).toBe(100);
    });
  });

  describe('buildPaginatedResponse', () => {
    it('should return items and pagination', () => {
      const items = [{ id: '1' }, { id: '2' }];
      const result = buildPaginatedResponse(items, 2, { page: 1, limit: 10 });

      expect(result).toEqual({
        items,
        pagination: { page: 1, limit: 10, total: 2, totalPages: 1 },
      });
    });

    it('should handle empty items', () => {
      const result = buildPaginatedResponse([], 0, { page: 1, limit: 20 });

      expect(result).toEqual({
        items: [],
        pagination: { page: 1, limit: 20, total: 0, totalPages: 1 },
      });
    });
  });
});
