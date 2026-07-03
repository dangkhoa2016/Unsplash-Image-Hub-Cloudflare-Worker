export const ROLES = ['admin', 'user', 'viewer'] as const;

export const ACCESS_TOKEN_TTL = 900;
export const REFRESH_TOKEN_TTL = 2_592_000;

export const PAGINATION_DEFAULT_LIMIT = 24;
export const PAGINATION_MAX_LIMIT = 100;
export const EXPORT_MAX_LIMIT = 10_000;

export const IMAGE_STATUSES = ['active', 'archived', 'pending'] as const;
export const IMAGE_LICENSES = [
  'CC0',
  'CC-BY',
  'CC-BY-SA',
  'CC-BY-NC',
  'Royalty-Free',
  'Editorial',
  'Other',
] as const;

export const SETTING_TYPES = ['string', 'number', 'boolean', 'json'] as const;
export const EXPORT_FORMATS = ['txt', 'csv', 'json', 'aria2'] as const;
