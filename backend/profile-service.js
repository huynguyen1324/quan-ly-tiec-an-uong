import { randomUUID } from "node:crypto";
import { getSnapshot } from "../database/repository.js";
import { db, transaction } from "../database/database.js";

function makeLayout(tableCount) {
  const cols = 40;
  const rows = Math.max(40, Math.ceil(tableCount / 8) * 3 + 2);
  const tables = Array.from({ length: tableCount }, (_, index) => ({
    id: randomUUID(), number: index + 1, col: (index % 8) * 2,
    row: Math.floor(index / 8) * 3, status: "gray", red_started_at: null
  }));
  return { cols, rows, tables };
}

export function insertProfile(data) {
  const id = randomUUID();
  const name = String(data.name || "").trim();
  const tableCount = Number.parseInt(data.tableCount, 10);
  const dishNames = Array.isArray(data.dishes) ? data.dishes : [];
  if (!name) throw new Error("Tên nơi tổ chức không được để trống");
  if (!Number.isInteger(tableCount) || tableCount < 1 || tableCount > 200) throw new Error("Số bàn phải từ 1 đến 200");
  const names = [...new Set(dishNames.map((value) => String(value).trim()).filter(Boolean))];
  if (!names.length) throw new Error("Cần ít nhất một món");
  const layout = makeLayout(tableCount);

  transaction(() => {
    db.prepare("INSERT INTO profiles (id, name, grid_cols, grid_rows, created_at) VALUES (?, ?, ?, ?, ?)")
      .run(id, name, layout.cols, layout.rows, new Date().toISOString());
    const insertTable = db.prepare("INSERT INTO banquet_tables (id, profile_id, number, col, row, status, red_started_at) VALUES (?, ?, ?, ?, ?, 'gray', NULL)");
    const insertDish = db.prepare("INSERT INTO dishes (id, profile_id, name) VALUES (?, ?, ?)");
    const insertTableDish = db.prepare("INSERT INTO table_dishes (table_id, dish_id, served) VALUES (?, ?, 0)");
    for (const table of layout.tables) insertTable.run(table.id, id, table.number, table.col, table.row);
    for (const dishName of names) {
      const dishId = randomUUID();
      insertDish.run(dishId, id, dishName);
      for (const table of layout.tables) insertTableDish.run(table.id, dishId);
    }
  });
  return getSnapshot(id);
}

export function saveFullProfile(profileId, data) {
  if (!db.prepare("SELECT id FROM profiles WHERE id = ?").get(profileId)) throw new Error("Không tìm thấy profile");
  const name = String(data.name || "").trim();
  if (!name) throw new Error("Tên nơi tổ chức không được để trống");
  const gridCols = Number.parseInt(data.gridCols, 10);
  const gridRows = Number.parseInt(data.gridRows, 10);
  if (!Number.isInteger(gridCols) || !Number.isInteger(gridRows) || gridCols < 1 || gridRows < 2) throw new Error("Kích thước map không hợp lệ");
  const tables = Array.isArray(data.tables) ? data.tables : [];
  const zones = Array.isArray(data.zones) ? data.zones : [];
  const doors = Array.isArray(data.doors) ? data.doors : [];

  transaction(() => {
    db.prepare("UPDATE profiles SET name = ?, grid_cols = ?, grid_rows = ? WHERE id = ?").run(name, gridCols, gridRows, profileId);
    saveTables(profileId, tables, gridCols, gridRows);
    saveDishes(profileId, data);
    saveMapObjects(profileId, zones, doors, gridCols, gridRows);
  });
  return getSnapshot(profileId);
}

function saveTables(profileId, tables, gridCols, gridRows) {
  const existingIds = db.prepare("SELECT id FROM banquet_tables WHERE profile_id = ?").all(profileId).map((row) => row.id);
  const existingIdSet = new Set(existingIds);
  const placed = [];
  for (const table of tables) {
    const col = Number(table.col);
    const row = Number(table.row);
    const orientation = table.orientation || "vertical";
    if (!["vertical", "horizontal"].includes(orientation)) throw new Error("Hướng bàn không hợp lệ");
    table.orientation = orientation;
    const cols = orientation === "horizontal" ? 2 : 1;
    const rows = orientation === "horizontal" ? 1 : 2;
    if (!Number.isInteger(col) || !Number.isInteger(row) || col < 0 || row < 0 || col + cols > gridCols || row + rows > gridRows) {
      throw new Error("Map không thể thu nhỏ vì có bàn vượt ra ngoài lưới");
    }
    if (placed.some((item) => col < item.col + item.cols && col + cols > item.col && row < item.row + item.rows && row + rows > item.row)) {
      throw new Error("Không thể lưu map vì hai bàn bị chồng lên nhau");
    }
    placed.push({ col, row, cols, rows });
  }
  for (const table of tables) {
    if (!existingIdSet.has(table.id)) {
      const id = randomUUID();
      db.prepare("INSERT INTO banquet_tables (id, profile_id, number, col, row, orientation, status, red_started_at) VALUES (?, ?, ?, ?, ?, ?, 'gray', NULL)")
        .run(id, profileId, Number(table.number), Number(table.col), Number(table.row), table.orientation);
      table.id = id;
      continue;
    }
    const status = ["gray", "yellow", "red"].includes(table.status) ? table.status : "gray";
    const old = db.prepare("SELECT status, red_started_at FROM banquet_tables WHERE id = ?").get(table.id);
    const redStartedAt = status === "red" ? old.status === "red" ? old.red_started_at : new Date().toISOString() : null;
    db.prepare("UPDATE banquet_tables SET number = ?, col = ?, row = ?, orientation = ?, status = ?, red_started_at = ? WHERE id = ?")
      .run(Number(table.number), Number(table.col), Number(table.row), table.orientation, status, redStartedAt, table.id);
  }
  for (const id of existingIds) {
    if (!tables.some((table) => table.id === id)) db.prepare("DELETE FROM banquet_tables WHERE id = ?").run(id);
  }
}

function saveDishes(profileId, data) {
  const dishes = Array.isArray(data.dishes) ? data.dishes : [];
  const names = [...new Set(dishes.map((dish) => typeof dish === "string" ? dish : dish.name).map((name) => String(name).trim()).filter(Boolean))];
  if (!names.length) throw new Error("Cần ít nhất một món");
  const existing = db.prepare("SELECT id, name FROM dishes WHERE profile_id = ?").all(profileId);
  const kept = new Set();
  for (const name of names) {
    const incoming = dishes.find((dish) => (typeof dish === "string" ? dish : dish.name) === name);
    const match = existing.find((dish) => dish.id === incoming?.id) || existing.find((dish) => dish.name === name);
    const id = match?.id || randomUUID();
    if (match) db.prepare("UPDATE dishes SET name = ? WHERE id = ?").run(name, id);
    else db.prepare("INSERT INTO dishes (id, profile_id, name) VALUES (?, ?, ?)").run(id, profileId, name);
    kept.add(id);
  }
  for (const dish of existing) if (!kept.has(dish.id)) db.prepare("DELETE FROM dishes WHERE id = ?").run(dish.id);
  db.prepare("DELETE FROM table_dishes WHERE table_id IN (SELECT id FROM banquet_tables WHERE profile_id = ?)").run(profileId);
  const tables = db.prepare("SELECT id FROM banquet_tables WHERE profile_id = ?").all(profileId);
  const finalDishes = db.prepare("SELECT id FROM dishes WHERE profile_id = ?").all(profileId);
  const insert = db.prepare("INSERT INTO table_dishes (table_id, dish_id, served) VALUES (?, ?, 0)");
  for (const table of tables) for (const dish of finalDishes) insert.run(table.id, dish.id);
  if (Array.isArray(data.served)) {
    for (const item of data.served) {
      if (item.tableId && item.dishId) db.prepare("UPDATE table_dishes SET served = ? WHERE table_id = ? AND dish_id = ?").run(item.served ? 1 : 0, item.tableId, item.dishId);
    }
  }
}

function saveMapObjects(profileId, zones, doors, gridCols, gridRows) {
  for (const zone of zones) {
    const col = Number(zone.col);
    const row = Number(zone.row);
    const colSpan = Number(zone.col_span || zone.colSpan || 1);
    const rowSpan = Number(zone.row_span || zone.rowSpan || 1);
    if (!Number.isInteger(col) || !Number.isInteger(row) || !Number.isInteger(colSpan) || !Number.isInteger(rowSpan) ||
      col < 0 || row < 0 || colSpan < 1 || rowSpan < 1 || col + colSpan > gridCols || row + rowSpan > gridRows) {
      throw new Error("Map không thể thu nhỏ vì có vùng vượt ra ngoài lưới");
    }
  }
  for (const door of doors) {
    const col = Number(door.col);
    const row = Number(door.row);
    const orientation = door.orientation === "horizontal" ? "horizontal" : "vertical";
    const span = Number(door.span || 1);
    if (!Number.isInteger(col) || !Number.isInteger(row) || !Number.isInteger(span) || span < 1 || col < 0 || row < 0 ||
      col + (orientation === "horizontal" ? span : 1) > gridCols || row + (orientation === "vertical" ? span : 1) > gridRows) {
      throw new Error("Map không thể thu nhỏ vì có cửa vượt ra ngoài lưới");
    }
  }
  db.prepare("DELETE FROM zones WHERE profile_id = ?").run(profileId);
  const insertZone = db.prepare("INSERT INTO zones (id, profile_id, name, col, row, col_span, row_span) VALUES (?, ?, ?, ?, ?, ?, ?)");
  for (const zone of zones) insertZone.run(randomUUID(), profileId, String(zone.name || "").trim(), Number(zone.col), Number(zone.row), Number(zone.col_span || zone.colSpan || 1), Number(zone.row_span || zone.rowSpan || 1));
  db.prepare("DELETE FROM doors WHERE profile_id = ?").run(profileId);
  const insertDoor = db.prepare("INSERT INTO doors (id, profile_id, name, col, row, orientation, span) VALUES (?, ?, ?, ?, ?, ?, ?)");
  for (const door of doors) insertDoor.run(randomUUID(), profileId, String(door.name || "").trim(), Number(door.col), Number(door.row), door.orientation === "horizontal" ? "horizontal" : "vertical", Number(door.span || 1));
}
