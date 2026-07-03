-- =========================================================================
-- 0002_settings_seed.sql
-- Default runtime settings — editable later from the FE.
-- =========================================================================

INSERT OR IGNORE INTO settings (key, value, description, updated_by, updated_at) VALUES
  ('app.maintenance',     'false',                                          'When true, the API returns 503 for non-admin traffic.', NULL, strftime('%s','now') * 1000),
  ('app.ui.theme',        '"system"',                                       'Preferred UI theme: light | dark | system.',             NULL, strftime('%s','now') * 1000),
  ('images.allowed_mime', '["image/jpeg","image/png","image/webp","image/avif"]', 'Whitelisted MIME types for new image records.',   NULL, strftime('%s','now') * 1000),
  ('images.max_file_size','52428800',                                       'Max file size in bytes (default 50 MiB).',                NULL, strftime('%s','now') * 1000),
  ('cron.refresh_enabled','true',                                           'Toggle the periodic data refresh cron job.',             NULL, strftime('%s','now') * 1000);
