export const schema = `
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS profiles (
    id TEXT PRIMARY KEY, name TEXT NOT NULL,
    grid_cols INTEGER NOT NULL DEFAULT 40, grid_rows INTEGER NOT NULL DEFAULT 40,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS banquet_tables (
    id TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    number INTEGER NOT NULL, col INTEGER NOT NULL, row INTEGER NOT NULL,
    orientation TEXT NOT NULL DEFAULT 'vertical', status TEXT NOT NULL DEFAULT 'gray', red_started_at TEXT
  );
  CREATE TABLE IF NOT EXISTS dishes (
    id TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE, name TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS table_dishes (
    table_id TEXT NOT NULL REFERENCES banquet_tables(id) ON DELETE CASCADE,
    dish_id TEXT NOT NULL REFERENCES dishes(id) ON DELETE CASCADE,
    served INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (table_id, dish_id)
  );
  CREATE TABLE IF NOT EXISTS zones (
    id TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL, col INTEGER NOT NULL, row INTEGER NOT NULL, col_span INTEGER NOT NULL, row_span INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS doors (
    id TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL, col INTEGER NOT NULL, row INTEGER NOT NULL, orientation TEXT NOT NULL,
    span INTEGER NOT NULL DEFAULT 1
  );
`;
