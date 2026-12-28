import { randomUUID } from "node:crypto";
import { db } from "./database.js";
import { tableWarning, tableWarningMessage } from "../backend/warnings.js";

for (const profile of db.prepare("SELECT id, grid_cols, grid_rows FROM profiles").all()) {
  const placed = [];
  let gridRows = profile.grid_rows;
  const tables = db.prepare("SELECT id, col, row, orientation FROM banquet_tables WHERE profile_id = ? ORDER BY number").all(profile.id);
  for (const table of tables) {
    let col = Math.max(0, table.col);
    let row = Math.max(0, table.row);
    const size = table.orientation === "horizontal" ? { cols: 2, rows: 1 } : { cols: 1, rows: 2 };
    while (col + size.cols > profile.grid_cols || row + size.rows > gridRows || placed.some((item) =>
      col < item.col + item.cols && col + size.cols > item.col && row < item.row + item.rows && row + size.rows > item.row
    )) {
      col++;
      if (col + size.cols > profile.grid_cols) {
        col = 0;
        row++;
      }
      if (row + size.rows > gridRows) gridRows += 4;
    }
    if (col !== table.col || row !== table.row) {
      db.prepare("UPDATE banquet_tables SET col = ?, row = ? WHERE id = ?").run(col, row, table.id);
    }
    placed.push({ col, row, ...size });
  }
  if (gridRows !== profile.grid_rows) db.prepare("UPDATE profiles SET grid_rows = ? WHERE id = ?").run(gridRows, profile.id);
}

export function getSnapshot(profileId) {
  const profile = db.prepare("SELECT * FROM profiles WHERE id = ?").get(profileId);
  if (!profile) return null;
  const tables = db.prepare("SELECT * FROM banquet_tables WHERE profile_id = ? ORDER BY number").all(profileId);
  const dishes = db.prepare("SELECT * FROM dishes WHERE profile_id = ?").all(profileId);
  const zones = db.prepare("SELECT * FROM zones WHERE profile_id = ?").all(profileId);
  const doors = db.prepare("SELECT * FROM doors WHERE profile_id = ?").all(profileId);
  const tableItems = tables.map((table) => {
    const servedRows = db.prepare("SELECT dish_id, served FROM table_dishes WHERE table_id = ?").all(table.id);
    const served = new Set(servedRows.filter((row) => row.served).map((row) => row.dish_id));
    return { ...table, served: [...served], complete: dishes.length > 0 && served.size === dishes.length };
  });
  return {
    id: profile.id, name: profile.name, gridCols: profile.grid_cols, gridRows: profile.grid_rows,
    tables: tableItems, dishes, zones, doors, warnings: getWarnings(tableItems, dishes)
  };
}

function getWarnings(tables, dishes) {
  const warnings = [];
  const now = Date.now();
  for (const table of tables) {
    if (table.status !== "red" || table.complete || !table.red_started_at) continue;
    const elapsed = now - new Date(table.red_started_at).getTime();
    const missing = dishes.length - table.served.length;
    const level = tableWarning(elapsed, missing, dishes.length);
    const message = tableWarningMessage(table.number, elapsed, missing, dishes.length);
    if (level === "25") warnings.push({ level: "danger", message });
    else if (level === "50") warnings.push({ level: "warning", message });
  }
  for (const dish of dishes) {
    const tableNumbers = tables.filter((table) => table.status === "red" && !table.complete && !table.served.includes(dish.id))
      .map((table) => table.number);
    if (tableNumbers.length > 5) warnings.push({ level: "danger", message: `Món "${dish.name}" đang thiếu ở các bàn ${tableNumbers.join(", ")}` });
  }
  return warnings;
}
