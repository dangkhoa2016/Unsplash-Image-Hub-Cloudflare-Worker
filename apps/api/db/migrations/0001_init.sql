-- =========================================================================
-- 0001_init.sql
-- Initial schema: users, images, settings, audit, migration tracking.
-- =========================================================================

-- ---------------------------------------------------------------------------
-- users
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT    NOT NULL UNIQUE,
    password_hash TEXT    NOT NULL,
    role          TEXT    NOT NULL DEFAULT 'user'
                  CHECK (role IN ('admin', 'user')),
    is_active     INTEGER NOT NULL DEFAULT 1
                  CHECK (is_active IN (0, 1)),
    last_login_at INTEGER,
    created_at    INTEGER NOT NULL,
    updated_at    INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);

-- ---------------------------------------------------------------------------
-- refresh tokens (we revoke at the DB level, not just JWT)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS refresh_tokens (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash  TEXT    NOT NULL UNIQUE,
    expires_at  INTEGER NOT NULL,
    revoked     INTEGER NOT NULL DEFAULT 0 CHECK (revoked IN (0, 1)),
    created_at  INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user ON refresh_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_hash ON refresh_tokens(token_hash);

-- ---------------------------------------------------------------------------
-- images — metadata; bulk download later just exports source_url
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS images (
    id            TEXT    PRIMARY KEY,
    filename      TEXT    NOT NULL,
    mime_type     TEXT    NOT NULL,
    width         INTEGER NOT NULL CHECK (width  > 0),
    height        INTEGER NOT NULL CHECK (height > 0),
    resolution    TEXT    NOT NULL GENERATED ALWAYS AS (width || 'x' || height) STORED,
    file_size     INTEGER NOT NULL CHECK (file_size >= 0),
    license       TEXT    CHECK (license IN ('CC0','CC-BY','CC-BY-SA','CC-BY-NC','Royalty-Free','Editorial','Other')),
    photographer  TEXT,
    taken_at      INTEGER,
    source_url    TEXT,
    tags          TEXT    NOT NULL DEFAULT '[]',     -- JSON array
    metadata      TEXT,                              -- JSON blob
    created_at    INTEGER NOT NULL,
    updated_at    INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_images_created_at ON images(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_images_license    ON images(license);
CREATE INDEX IF NOT EXISTS idx_images_filename   ON images(filename);

-- ---------------------------------------------------------------------------
-- settings — runtime config editable from the FE
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS settings (
    key         TEXT    PRIMARY KEY,
    value       TEXT    NOT NULL,            -- JSON encoded
    description TEXT,
    updated_by  INTEGER REFERENCES users(id) ON DELETE SET NULL,
    updated_at  INTEGER NOT NULL
);

-- ---------------------------------------------------------------------------
-- settings_audit — track who changed what
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS settings_audit (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    setting_key  TEXT    NOT NULL,
    old_value    TEXT,
    new_value    TEXT    NOT NULL,
    changed_by   INTEGER REFERENCES users(id) ON DELETE SET NULL,
    changed_at   INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_settings_audit_key ON settings_audit(setting_key, changed_at DESC);

-- ---------------------------------------------------------------------------
-- cron_runs — log scheduled invocations
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cron_runs (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    job_name    TEXT    NOT NULL,
    started_at  INTEGER NOT NULL,
    finished_at INTEGER,
    status      TEXT    NOT NULL DEFAULT 'running'
                CHECK (status IN ('running','success','failed')),
    error       TEXT,
    details     TEXT                       -- JSON
);

CREATE INDEX IF NOT EXISTS idx_cron_runs_job ON cron_runs(job_name, started_at DESC);
