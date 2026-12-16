export const schema = `
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY, username TEXT NOT NULL COLLATE NOCASE UNIQUE,
  password_hash TEXT NOT NULL, athlete_enabled INTEGER NOT NULL DEFAULT 1,
  coach_enabled INTEGER NOT NULL DEFAULT 0, role TEXT NOT NULL DEFAULT 'user',
  deleted_at TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE, expires_at TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS execution_types (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL, sort_order INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0,
  deleted_at TEXT, UNIQUE(user_id, name)
);
-- Two element catalogs (notations). The same code may repeat with a different description
-- (e.g. 40o from the back to the back); the API keeps code + description unique.
CREATE TABLE IF NOT EXISTS elements (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code TEXT NOT NULL, name TEXT, favorite INTEGER NOT NULL DEFAULT 0,
  hidden INTEGER NOT NULL DEFAULT 0, deleted_at TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  quarter_count INTEGER, salto_count INTEGER, total_twist_halves INTEGER,
  direction TEXT, position_symbol TEXT,
  catalog TEXT NOT NULL DEFAULT 'trampoline' CHECK(catalog IN ('trampoline','tumbling'))
);
-- idx_elements_user_code is created by migration v9 (older databases have no catalog column yet).
CREATE TABLE IF NOT EXISTS routines (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL, template_version INTEGER NOT NULL DEFAULT 1, slot_count INTEGER NOT NULL DEFAULT 10,
  deleted_at TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS routine_items (
  id INTEGER PRIMARY KEY, routine_id INTEGER NOT NULL REFERENCES routines(id) ON DELETE CASCADE,
  position INTEGER NOT NULL, element_id INTEGER, code_snapshot TEXT NOT NULL, name_snapshot TEXT,
  UNIQUE(routine_id, position)
);
CREATE TABLE IF NOT EXISTS trainings (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  training_date TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_trainings_user_date ON trainings(user_id, training_date);
CREATE TABLE IF NOT EXISTS training_entries (
  id INTEGER PRIMARY KEY, training_id INTEGER NOT NULL REFERENCES trainings(id) ON DELETE CASCADE,
  position INTEGER NOT NULL, default_execution_type_id INTEGER,
  default_execution_type_name TEXT NOT NULL
);
-- kind: a single element, a routine (template) execution, or a combo ("Połączenie": elements joined
-- in the editor, without a template). Routine and combo elements are kept in activity_elements.
-- unfinished: the element did not work out in each execution of the position (single elements; routine/combo
-- elements carry their own flag), so ×3 means three failed attempts.
CREATE TABLE IF NOT EXISTS activities (
  id INTEGER PRIMARY KEY, entry_id INTEGER NOT NULL REFERENCES training_entries(id) ON DELETE CASCADE,
  position INTEGER NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('element','routine','combo')),
  repetitions INTEGER NOT NULL CHECK(repetitions > 0), execution_type_id INTEGER,
  execution_type_name TEXT NOT NULL, source_element_id INTEGER, code_snapshot TEXT, name_snapshot TEXT,
  source_routine_id INTEGER, source_routine_name TEXT, source_template_version INTEGER,
  range_start INTEGER, range_end INTEGER, is_full_range INTEGER NOT NULL DEFAULT 0,
  matched_original_template INTEGER NOT NULL DEFAULT 0, time_ms INTEGER, unfinished INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS activity_elements (
  id INTEGER PRIMARY KEY, activity_id INTEGER NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  position INTEGER NOT NULL, source_element_id INTEGER, code_snapshot TEXT NOT NULL, name_snapshot TEXT,
  execution_type_id INTEGER, execution_type_name TEXT NOT NULL, time_ms INTEGER, unfinished INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS coach_links (
  id INTEGER PRIMARY KEY, athlete_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  coach_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, is_primary INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(athlete_id, coach_id), CHECK(athlete_id <> coach_id)
);
CREATE TABLE IF NOT EXISTS invitations (
  id INTEGER PRIMARY KEY, creator_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK(role IN ('athlete','coach')), token_hash TEXT NOT NULL UNIQUE,
  short_code_hash TEXT NOT NULL UNIQUE, expires_at TEXT NOT NULL, used_at TEXT,
  accepted_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL, cancelled_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS bug_reports (
  id INTEGER PRIMARY KEY, user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  username_snapshot TEXT NOT NULL, description TEXT NOT NULL, expected TEXT, page TEXT,
  app_version TEXT, user_agent TEXT, diagnostics TEXT, data_snapshot TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','resolved')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, resolved_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_bug_reports_status ON bug_reports(status, created_at);
-- "Forgot password?" requests. Only the device holding the request token can set the new password,
-- and only after an administrator approved the request (status 'approved' until approval_expires_at).
CREATE TABLE IF NOT EXISTS password_resets (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  request_number TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE, message TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','done','rejected','cancelled')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, expires_at TEXT NOT NULL,
  handled_at TEXT, approval_expires_at TEXT, repeat_count INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_password_resets_user ON password_resets(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_password_resets_status ON password_resets(status, created_at);
CREATE TABLE IF NOT EXISTS admin_recovery_codes (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL, used_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_admin_recovery_codes_user ON admin_recovery_codes(user_id);
-- Apparatus ("Na czym skaczę"): a user-editable list like landing places. The element notation
-- (catalog) is chosen when the apparatus is added and never changes afterwards.
CREATE TABLE IF NOT EXISTS apparatus (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL, sort_order INTEGER NOT NULL DEFAULT 0,
  catalog TEXT NOT NULL DEFAULT 'trampoline' CHECK(catalog IN ('trampoline','tumbling')),
  tracks_time INTEGER NOT NULL DEFAULT 1, hidden INTEGER NOT NULL DEFAULT 0, deleted_at TEXT,
  UNIQUE(user_id, name)
);
`;
