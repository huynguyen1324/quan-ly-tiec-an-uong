import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { schema } from "./schema.js";

const databaseDir = path.dirname(fileURLToPath(import.meta.url));
export const db = new DatabaseSync(path.join(databaseDir, "app.db"));
db.exec(schema);

if (!db.prepare("PRAGMA table_info(doors)").all().some((column) => column.name === "span")) {
  db.exec("ALTER TABLE doors ADD COLUMN span INTEGER NOT NULL DEFAULT 1");
}
if (!db.prepare("PRAGMA table_info(banquet_tables)").all().some((column) => column.name === "orientation")) {
  db.exec("ALTER TABLE banquet_tables ADD COLUMN orientation TEXT NOT NULL DEFAULT 'vertical'");
}

export function transaction(callback) {
  db.exec("BEGIN");
  try {
    callback();
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
