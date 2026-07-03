import { describe, it, expect, vi } from 'vitest';
import { useAsyncData } from './useAsyncData';

describe('useAsyncData', () => {
  it('starts with loading=true and data=null', () => {
    const fetcher = vi.fn().mockResolvedValue('result');
    const { data, loading, error } = useAsyncData(fetcher);
    expect(loading.value).toBe(true);
    expect(data.value).toBeNull();
    expect(error.value).toBeNull();
  });

  it('sets data and loading=false on success', async () => {
    const fetcher = vi.fn().mockResolvedValue('hello');
    const { data, loading, error, execute } = useAsyncData(fetcher);
    await execute();
    expect(loading.value).toBe(false);
    expect(data.value).toBe('hello');
    expect(error.value).toBeNull();
  });

  it('sets error and loading=false on failure', async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error('oops'));
    const { data, loading, error, execute } = useAsyncData(fetcher);
    await execute();
    expect(loading.value).toBe(false);
    expect(data.value).toBeNull();
    expect(error.value).toBe('oops');
  });

  it('resets loading on each execute call', async () => {
    const fetcher = vi.fn().mockResolvedValue('data');
    const { loading, execute } = useAsyncData(fetcher);
    await execute();
    expect(loading.value).toBe(false);

    const exec2 = execute();
    expect(loading.value).toBe(true);
    await exec2;
    expect(loading.value).toBe(false);
  });

  it('captures error message from non-Error throws', async () => {
    const fetcher = vi.fn().mockRejectedValue('string error');
    const { error, execute } = useAsyncData(fetcher);
    await execute();
    expect(error.value).toBe('An error occurred');
  });
});
