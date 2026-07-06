import { describe, it, expect, beforeEach, vi } from 'vitest';
import { api, setTokens, ApiError } from './api';

describe('api', () => {
  const mockFetch = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    mockFetch.mockReset();
    globalThis.fetch = mockFetch;
  });

  function mockResponse(body: any, status = 200, contentType = 'application/json') {
    return {
      ok: status >= 200 && status < 300,
      status,
      headers: new Headers({ 'content-type': contentType }),
      json: () => Promise.resolve(body),
      text: () => Promise.resolve(typeof body === 'string' ? body : JSON.stringify(body)),
    };
  }

  it('api.auth.login calls fetch with correct URL and body', async () => {
    const result = {
      accessToken: 'at',
      refreshToken: 'rt',
      user: { id: '1', email: 'a@b.com', username: 'a', role: 'user' as const },
    };
    mockFetch.mockResolvedValue(mockResponse({ data: result }));

    const res = await api.auth.login('admin', 'secret');

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [url, opts] = mockFetch.mock.calls[0];
    expect(url).toContain('/api/v1/auth/login');
    expect(opts.method).toBe('POST');
    expect(JSON.parse(opts.body)).toEqual({ email: 'admin', password: 'secret' });
    expect(res).toEqual(result);
  });

  it('api.auth.me returns user data', async () => {
    const user = { id: '1', email: 'a@b.com', username: 'a', role: 'admin' as const };
    mockFetch.mockResolvedValue(mockResponse({ data: user }));

    const res = await api.auth.me();

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [url] = mockFetch.mock.calls[0];
    expect(url).toContain('/api/v1/auth/me');
    expect(res).toEqual(user);
  });

  it('api.images.list constructs correct URL', async () => {
    mockFetch.mockResolvedValue(
      mockResponse({
        data: { items: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } },
      })
    );

    await api.images.list({ page: 2, limit: 10, q: 'test' });

    const [url] = mockFetch.mock.calls[0];
    expect(url).toContain('/api/v1/images');
    expect(url).toContain('page=2');
    expect(url).toContain('limit=10');
    expect(url).toContain('q=test');
  });

  it('api.export.download returns text', async () => {
    mockFetch.mockResolvedValue(mockResponse('url1\nurl2', 200, 'text/plain'));

    const res = await api.export.download({ format: 'txt' });

    expect(res).toBe('url1\nurl2');
  });

  it('sends auth header when token is present', async () => {
    setTokens('my-access-token', 'my-refresh-token');
    mockFetch.mockResolvedValue(mockResponse({ data: { items: [] } }));

    await api.images.list({ page: 1, limit: 1 });

    const [, opts] = mockFetch.mock.calls[0];
    expect(opts.headers.get('Authorization')).toBe('Bearer my-access-token');
  });

  it('refreshes token on 401 and retries', async () => {
    setTokens('expired-access', 'valid-refresh');

    mockFetch
      .mockResolvedValueOnce(mockResponse({ message: 'unauthorized' }, 401))
      .mockResolvedValueOnce(
        mockResponse({ data: { accessToken: 'new-access', refreshToken: 'new-refresh' } })
      )
      .mockResolvedValueOnce(mockResponse({ data: { items: [{ id: '1' }] } }));

    const res = await api.images.list({ page: 1, limit: 1 });

    expect(mockFetch).toHaveBeenCalledTimes(3);
    expect(mockFetch.mock.calls[0][0]).toContain('/api/v1/images');
    expect(mockFetch.mock.calls[1][0]).toContain('/api/v1/auth/refresh');
    expect(mockFetch.mock.calls[1][1].method).toBe('POST');
    expect(JSON.parse(mockFetch.mock.calls[1][1].body)).toEqual({ refreshToken: 'valid-refresh' });
    expect(mockFetch.mock.calls[2][0]).toContain('/api/v1/images');
    expect(res).toEqual({ items: [{ id: '1' }] });
  });

  it('clears tokens on 401 when no refresh token', async () => {
    setTokens('some-access', '');
    mockFetch.mockResolvedValue(mockResponse({ message: 'unauthorized' }, 401));

    await expect(api.auth.me()).rejects.toThrow(ApiError);
    expect(localStorage.getItem('cf-worker:access')).toBeNull();
  });

  it('handles response without data wrapper', async () => {
    mockFetch.mockResolvedValue(mockResponse({ items: [], pagination: {} }));

    const res = await api.images.list({ page: 1, limit: 1 });

    expect(res).toEqual({ items: [], pagination: {} });
  });

  it('throws ApiError on non-ok response', async () => {
    mockFetch.mockResolvedValue(mockResponse({ message: 'Not Found', errors: ['not_found'] }, 404));

    await expect(api.images.get('missing-id')).rejects.toThrow(ApiError);
    await expect(api.images.get('missing-id')).rejects.toMatchObject({
      status: 404,
      code: 'not_found',
    });
  });

  it('handles response with data wrapper', async () => {
    mockFetch.mockResolvedValue(mockResponse({ data: { deleted: true } }));

    const res = await api.images.remove('img_1');

    expect(res).toEqual({ deleted: true });
  });

  it('api.users.create sends POST with correct body', async () => {
    mockFetch.mockResolvedValue(
      mockResponse({
        data: {
          id: 'u1',
          email: 'a@b.com',
          username: 'a',
          role: 'user',
          createdAt: 1,
          updatedAt: 2,
        },
      })
    );

    const res = await api.users.create({
      email: 'a@b.com',
      username: 'a',
      password: 'secret',
      role: 'user',
    });

    expect(mockFetch.mock.calls[0][0]).toContain('/api/v1/users');
    expect(mockFetch.mock.calls[0][1].method).toBe('POST');
    expect(JSON.parse(mockFetch.mock.calls[0][1].body)).toEqual({
      email: 'a@b.com',
      username: 'a',
      password: 'secret',
      role: 'user',
    });
    expect(res).toMatchObject({ id: 'u1' });
  });

  it('api.users.update sends PATCH with correct body', async () => {
    mockFetch.mockResolvedValue(
      mockResponse({
        data: {
          id: 'u1',
          email: 'a@b.com',
          username: 'a',
          role: 'admin',
          createdAt: 1,
          updatedAt: 2,
        },
      })
    );

    await api.users.update('u1', { role: 'admin' });

    expect(mockFetch.mock.calls[0][0]).toContain('/api/v1/users/u1');
    expect(mockFetch.mock.calls[0][1].method).toBe('PATCH');
    expect(JSON.parse(mockFetch.mock.calls[0][1].body)).toEqual({ role: 'admin' });
  });

  it('api.users.remove sends DELETE', async () => {
    mockFetch.mockResolvedValue(mockResponse({ data: { deleted: true } }));

    const res = await api.users.remove('u1');

    expect(mockFetch.mock.calls[0][0]).toContain('/api/v1/users/u1');
    expect(mockFetch.mock.calls[0][1].method).toBe('DELETE');
    expect(res).toEqual({ deleted: true });
  });

  it('does not send auth header when no token', async () => {
    localStorage.clear();
    mockFetch.mockResolvedValue(mockResponse({ data: { items: [] } }));

    await api.images.list({ page: 1, limit: 1 });

    const [, opts] = mockFetch.mock.calls[0];
    expect(opts.headers.get('Authorization')).toBeNull();
  });

  it('api.images.update sends PATCH', async () => {
    mockFetch.mockResolvedValue(mockResponse({ data: { id: 'img_1', title: 'Updated' } }));

    const res = await api.images.update('img_1', { title: 'Updated' });

    expect(mockFetch.mock.calls[0][0]).toContain('/api/v1/images/img_1');
    expect(mockFetch.mock.calls[0][1].method).toBe('PATCH');
    expect(res).toMatchObject({ id: 'img_1' });
  });

  it('api.settings.list sends GET with admin query', async () => {
    mockFetch.mockResolvedValue(mockResponse({ data: { items: [] } }));

    await api.settings.list(true);

    expect(mockFetch.mock.calls[0][0]).toContain('/api/v1/settings');
    expect(mockFetch.mock.calls[0][0]).toContain('admin=true');
  });

  it('api.settings.update sends PATCH', async () => {
    mockFetch.mockResolvedValue(mockResponse({}));

    await api.settings.update({ site_name: 'New Name' });

    expect(mockFetch.mock.calls[0][0]).toContain('/api/v1/settings');
    expect(mockFetch.mock.calls[0][1].method).toBe('PATCH');
    expect(JSON.parse(mockFetch.mock.calls[0][1].body)).toEqual({ site_name: 'New Name' });
  });

  it('api.images.get sends GET with id', async () => {
    mockFetch.mockResolvedValue(
      mockResponse({
        data: {
          id: 'img_1',
          imageId: 'img_1',
          filename: 'a.jpg',
          sourceUrl: '/a.jpg',
          status: 'active',
          tags: [],
          createdAt: 100,
          updatedAt: 200,
        },
      })
    );

    const res = await api.images.get('img_1');

    expect(mockFetch.mock.calls[0][0]).toContain('/api/v1/images/img_1');
    expect(res).toMatchObject({ id: 'img_1' });
  });

  it('api.images.create sends POST with correct body', async () => {
    mockFetch.mockResolvedValue(
      mockResponse({
        data: {
          id: 'img_new',
          imageId: 'img_new',
          filename: 'new.jpg',
          sourceUrl: '/new.jpg',
          status: 'active',
          tags: [],
          createdAt: 100,
          updatedAt: 200,
        },
      })
    );

    const res = await api.images.create({ filename: 'new.jpg', sourceUrl: '/new.jpg' });

    expect(mockFetch.mock.calls[0][0]).toContain('/api/v1/images');
    expect(mockFetch.mock.calls[0][1].method).toBe('POST');
    expect(JSON.parse(mockFetch.mock.calls[0][1].body)).toEqual({
      filename: 'new.jpg',
      sourceUrl: '/new.jpg',
    });
    expect(res).toMatchObject({ id: 'img_new' });
  });

  it('api.auth.logout sends POST', async () => {
    mockFetch.mockResolvedValue(mockResponse({ data: { revoked: true } }));

    const res = await api.auth.logout();

    expect(mockFetch.mock.calls[0][0]).toContain('/api/v1/auth/logout');
    expect(mockFetch.mock.calls[0][1].method).toBe('POST');
    expect(res).toEqual({ revoked: true });
  });

  it('api.users.list sends GET', async () => {
    mockFetch.mockResolvedValue(
      mockResponse({
        data: [
          { id: 'u1', email: 'a@b.com', username: 'a', role: 'user', createdAt: 1, updatedAt: 2 },
        ],
      })
    );

    const res = await api.users.list();

    expect(mockFetch.mock.calls[0][0]).toContain('/api/v1/users');
    expect(mockFetch.mock.calls[0][1].method).toBeUndefined();
    expect(res).toHaveLength(1);
  });

  it('api.users.get sends GET with id', async () => {
    mockFetch.mockResolvedValue(
      mockResponse({
        data: {
          id: 'u1',
          email: 'a@b.com',
          username: 'a',
          role: 'user',
          createdAt: 1,
          updatedAt: 2,
        },
      })
    );

    const res = await api.users.get('u1');

    expect(mockFetch.mock.calls[0][0]).toContain('/api/v1/users/u1');
    expect(res).toMatchObject({ id: 'u1' });
  });

  it('api.settings.list without admin sends GET', async () => {
    mockFetch.mockResolvedValue(mockResponse({ data: { items: [] } }));

    await api.settings.list();

    const url = mockFetch.mock.calls[0][0] as string;
    expect(url).toContain('/api/v1/settings');
    expect(url).not.toContain('admin=');
  });

  it('ApiError has correct properties', () => {
    const err = new ApiError(403, 'forbidden', 'Access denied', { reason: 'no_permission' });

    expect(err).toBeInstanceOf(Error);
    expect(err.status).toBe(403);
    expect(err.code).toBe('forbidden');
    expect(err.message).toBe('Access denied');
    expect(err.details).toEqual({ reason: 'no_permission' });
  });

  it('handles 204 response', async () => {
    mockFetch.mockResolvedValue(mockResponse(null, 204));

    const res = await api.images.remove('img_1');

    expect(res).toBeUndefined();
  });

  it('clears tokens when refresh throws', async () => {
    setTokens('expired', 'valid-refresh');

    mockFetch
      .mockResolvedValueOnce(mockResponse({ message: 'unauthorized' }, 401))
      .mockRejectedValueOnce(new Error('Network error'));

    await expect(api.images.list({ page: 1, limit: 1 })).rejects.toThrow(ApiError);
    expect(localStorage.getItem('cf-worker:refresh')).toBeNull();
    expect(localStorage.getItem('cf-worker:access')).toBeNull();
  });

  it('handles error response with non-JSON body', async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 500,
      headers: new Headers({ 'content-type': 'text/plain' }),
      json: () => Promise.reject(new Error('parse error')),
      text: () => Promise.resolve('Internal Server Error'),
    });

    await expect(api.auth.me()).rejects.toThrow(ApiError);
    await expect(api.auth.me()).rejects.toMatchObject({
      status: 500,
      code: 'http_error',
      message: 'request failed (500)',
    });
  });

  it('handles refresh endpoint failure', async () => {
    setTokens('expired', 'refresh-token');
    mockFetch
      .mockResolvedValueOnce(mockResponse({ message: 'unauthorized' }, 401))
      .mockResolvedValueOnce(mockResponse({ message: 'bad request' }, 400));

    await expect(api.images.list({ page: 1, limit: 1 })).rejects.toThrow(ApiError);
    expect(localStorage.getItem('cf-worker:access')).toBeNull();
    expect(localStorage.getItem('cf-worker:refresh')).toBeNull();
  });

  it('uses getRefresh fallback when refresh token key is missing', async () => {
    localStorage.clear();
    localStorage.setItem('cf-worker:access', 'some-access');

    mockFetch.mockResolvedValue(mockResponse({ message: 'unauthorized' }, 401));
    await expect(api.auth.me()).rejects.toThrow(ApiError);
    expect(localStorage.getItem('cf-worker:refresh')).toBeNull();
  });

  it('handles response without content-type header', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({}),
      json: () => Promise.resolve({ data: { items: [] } }),
      text: () => Promise.resolve('{"data":{"items":[]}}'),
    });
    const res = await api.images.list({ page: 1, limit: 1 });
    expect(typeof res).toBe('string');
  });

  it('filters out empty query values', async () => {
    mockFetch.mockResolvedValue(
      mockResponse({
        data: { items: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } },
      })
    );

    await api.images.list({ page: 1, limit: 20, q: '', license: '', tag: undefined });

    const url = mockFetch.mock.calls[0][0] as string;
    expect(url).toContain('page=1');
    expect(url).toContain('limit=20');
    expect(url).not.toContain('q=');
    expect(url).not.toContain('license=');
    expect(url).not.toContain('tag=');
  });
});
