-- Source of truth for the user directory.
-- Kept idempotent (CREATE ... IF NOT EXISTS) so it can run safely on every boot.

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  age INTEGER NOT NULL,
  nationality TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hobbies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS user_hobbies (
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  hobby_id INTEGER NOT NULL REFERENCES hobbies (id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, hobby_id)
);

-- Sorting / filtering the user list.
CREATE INDEX IF NOT EXISTS idx_users_first_name ON users (first_name);
CREATE INDEX IF NOT EXISTS idx_users_last_name ON users (last_name);
CREATE INDEX IF NOT EXISTS idx_users_age ON users (age);
CREATE INDEX IF NOT EXISTS idx_users_nationality ON users (nationality);

-- Hobby AND-filtering and facet counts.
CREATE INDEX IF NOT EXISTS idx_user_hobbies_hobby_id ON user_hobbies (hobby_id);
CREATE INDEX IF NOT EXISTS idx_user_hobbies_user_id ON user_hobbies (user_id);
