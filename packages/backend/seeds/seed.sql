INSERT INTO settings (key, value, type, description, is_public, updated_at)
VALUES
  ('site_name', 'Image Hub', 'string', 'Tên hiển thị trên frontend', 1, unixepoch() * 1000),
  ('page_size', '24', 'number', 'Số ảnh mỗi trang', 1, unixepoch() * 1000),
  ('allow_public_browse', 'true', 'boolean', 'Cho phép xem gallery không cần đăng nhập', 1, unixepoch() * 1000),
  ('export_log_retention_days', '90', 'number', 'Số ngày giữ export_logs trước khi cron dọn', 0, unixepoch() * 1000),
  ('default_license', 'CC0', 'string', 'Giấy phép mặc định khi import', 1, unixepoch() * 1000)
ON CONFLICT(key) DO NOTHING;

INSERT OR IGNORE INTO tags (id, name) VALUES
  ('tag_nature', 'nature'),
  ('tag_city', 'city'),
  ('tag_people', 'people'),
  ('tag_technology', 'technology'),
  ('tag_abstract', 'abstract');
