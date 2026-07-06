import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockCreate = vi.fn();
const mockUpdate = vi.fn();

vi.mock('../../src/repositories/cron-log.repository', () => ({
  CronLogRepository: vi.fn().mockImplementation(() => ({
    create: mockCreate,
    update: mockUpdate,
  })),
}));

vi.mock('../../src/db/client', () => ({
  createDb: vi.fn(() => ({})),
}));

vi.mock('../../src/cron/cleanup.job', () => ({
  cleanupExpiredTokens: vi.fn(() => {}),
}));

vi.mock('../../src/cron/statistics.job', () => ({
  generateStatistics: vi.fn(() => {}),
}));

import { cronHandler } from '../../src/cron/index';

describe('cronHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCreate.mockResolvedValue({});
    mockUpdate.mockResolvedValue({});
  });

  it('should run matching job and log success', async () => {
    const event = { cron: '0 * * * *', type: 'scheduled' } as ScheduledEvent;

    await cronHandler(event, {});

    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        jobName: 'cleanup-tokens',
        status: 'success',
        message: 'Running...',
      })
    );
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ status: 'success', message: 'Completed successfully' })
    );
  });

  it('should skip non-matching schedules', async () => {
    const event = { cron: '0 0 * * *', type: 'scheduled' } as ScheduledEvent;

    await cronHandler(event, {});

    expect(mockCreate).not.toHaveBeenCalled();
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it('should log failure when job throws', async () => {
    mockCreate.mockRejectedValue(new Error('DB error'));
    const event = { cron: '0 * * * *', type: 'scheduled' } as ScheduledEvent;

    await cronHandler(event, {});

    expect(mockUpdate).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ status: 'failed' })
    );
  });

  it('should handle non-Error thrown values', async () => {
    mockCreate.mockRejectedValue('string error message');
    const event = { cron: '0 * * * *', type: 'scheduled' } as ScheduledEvent;

    await cronHandler(event, {});

    expect(mockUpdate).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ status: 'failed', message: 'string error message' })
    );
  });
});
