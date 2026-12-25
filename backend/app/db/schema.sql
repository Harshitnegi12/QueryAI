-- App database: employees, logins, activity and query history.
-- Business data stays in shop.sqlite and chinook.sqlite. All times are UTC.

CREATE TABLE IF NOT EXISTS employees (
    id            INTEGER PRIMARY KEY,
    employee_code TEXT NOT NULL UNIQUE,
    name          TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
    phone         TEXT NOT NULL DEFAULT '',
    department    TEXT NOT NULL DEFAULT '',
    role          TEXT NOT NULL CHECK (role IN ('admin', 'employee')),
    joining_date  TEXT,
    is_active     INTEGER NOT NULL DEFAULT 1,
    password_hash TEXT NOT NULL,
    tour_seen     INTEGER NOT NULL DEFAULT 0, -- 1 after the first-visit tour
    theme         TEXT NOT NULL DEFAULT '',  -- '' until the employee picks one
    unlocked_at   TEXT NOT NULL DEFAULT '',  -- wrong logins before this time do not count
    removed_at    TEXT NOT NULL DEFAULT '',  -- a removed employee stays here for the activity log
    card_code     TEXT NOT NULL DEFAULT '',  -- the secret in the QR code of the ID card
    photo_at      TEXT NOT NULL DEFAULT '',  -- when the photo was added, '' without one
    created_at    TEXT NOT NULL
);

-- Small JPEG photos as base64 text. A table of their own keeps the employee list quick.
CREATE TABLE IF NOT EXISTS photos (
    employee_id INTEGER PRIMARY KEY REFERENCES employees (id),
    image       TEXT NOT NULL
);

-- People who asked for an account. A row is removed when the admin approves or rejects it.
CREATE TABLE IF NOT EXISTS access_requests (
    id            INTEGER PRIMARY KEY,
    name          TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    ip            TEXT NOT NULL DEFAULT '',
    created_at    TEXT NOT NULL
);

-- Values of ADMIN_PASSWORD that were already applied, see app/owner.py.
CREATE TABLE IF NOT EXISTS owner_passwords (
    id            INTEGER PRIMARY KEY,
    password_hash TEXT NOT NULL,
    used_at       TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
    id             INTEGER PRIMARY KEY,
    employee_id    INTEGER NOT NULL REFERENCES employees (id),
    token_hash     TEXT NOT NULL UNIQUE,
    login_at       TEXT NOT NULL,
    last_active_at TEXT NOT NULL,
    logout_at      TEXT,
    active_seconds INTEGER NOT NULL DEFAULT 0,
    ip             TEXT NOT NULL DEFAULT '',
    browser        TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS failed_logins (
    id           INTEGER PRIMARY KEY,
    email        TEXT NOT NULL COLLATE NOCASE,
    attempted_at TEXT NOT NULL,
    ip           TEXT NOT NULL DEFAULT '',
    browser      TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS activities (
    id          INTEGER PRIMARY KEY,
    employee_id INTEGER NOT NULL REFERENCES employees (id),
    session_id  INTEGER REFERENCES sessions (id),
    type        TEXT NOT NULL,
    detail      TEXT NOT NULL DEFAULT '',
    created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS query_history (
    id          INTEGER PRIMARY KEY,
    employee_id INTEGER NOT NULL REFERENCES employees (id),
    dataset     TEXT NOT NULL DEFAULT 'chinook', -- which database was asked
    question    TEXT NOT NULL,
    title       TEXT NOT NULL DEFAULT '',
    sql         TEXT NOT NULL DEFAULT '',
    follow_ups  TEXT NOT NULL DEFAULT '[]', -- JSON list of suggested questions
    status      TEXT NOT NULL CHECK (status IN ('success', 'failed')),
    error       TEXT NOT NULL DEFAULT '',
    corrections INTEGER NOT NULL DEFAULT 0,
    is_follow_up INTEGER NOT NULL DEFAULT 0,
    row_count   INTEGER NOT NULL DEFAULT 0,
    duration_ms INTEGER NOT NULL DEFAULT 0,
    starred     INTEGER NOT NULL DEFAULT 0,
    created_at  TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_employee ON sessions (employee_id, login_at);
CREATE INDEX IF NOT EXISTS idx_failed_logins_email ON failed_logins (email, attempted_at);
CREATE INDEX IF NOT EXISTS idx_activities_created ON activities (created_at);
CREATE INDEX IF NOT EXISTS idx_activities_employee ON activities (employee_id, created_at);
CREATE INDEX IF NOT EXISTS idx_history_employee ON query_history (employee_id, created_at);
