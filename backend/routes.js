export async function apiHandler(req, res, parts, deps) {
  const { db, getSnapshot, aiDishes, insertProfile, saveFullProfile, readBody, json } = deps;
  if (req.method === "GET" && parts.length === 2 && parts[1] === "profiles") {
    return json(res, 200, db.prepare("SELECT id, name, created_at FROM profiles ORDER BY created_at DESC").all());
  }
  if (req.method === "POST" && parts.length === 2 && parts[1] === "profiles") {
    return json(res, 201, insertProfile(await readBody(req)));
  }
  if (req.method === "POST" && parts.length === 2 && parts[1] === "ai-dishes") {
    return json(res, 200, { dishes: await aiDishes(await readBody(req)) });
  }
  if (parts[1] === "profiles" && parts.length >= 3) {
    const id = parts[2];
    if (req.method === "GET" && parts.length === 3) {
      const snapshot = getSnapshot(id);
      return snapshot ? json(res, 200, snapshot) : json(res, 404, { error: "Không tìm thấy profile" });
    }
    if (req.method === "PUT" && parts.length === 3) {
      return json(res, 200, saveFullProfile(id, await readBody(req)));
    }
    if (req.method === "DELETE" && parts.length === 3) {
      db.prepare("DELETE FROM profiles WHERE id = ?").run(id);
      return json(res, 200, { ok: true });
    }
  }
  if (parts[1] === "tables" && parts.length === 3 && req.method === "PUT") {
    const id = parts[2];
    const payload = await readBody(req);
    const table = db.prepare("SELECT status, profile_id, red_started_at FROM banquet_tables WHERE id = ?").get(id);
    if (!table) return json(res, 404, { error: "Không tìm thấy bàn" });
    if (payload.action === "reset") {
      db.prepare("UPDATE banquet_tables SET status = 'gray', red_started_at = NULL WHERE id = ?").run(id);
      db.prepare("UPDATE table_dishes SET served = 0 WHERE table_id = ?").run(id);
    } else if (["gray", "yellow", "red"].includes(payload.status)) {
      const redStartedAt = payload.status !== "red" ? null : table.status === "red" ? table.red_started_at : new Date().toISOString();
      db.prepare("UPDATE banquet_tables SET status = ?, red_started_at = ? WHERE id = ?").run(payload.status, redStartedAt, id);
    }
    return json(res, 200, getSnapshot(table.profile_id));
  }
  if (parts[1] === "table-dishes" && parts.length === 4 && req.method === "PUT") {
    const [, , tableId, dishId] = parts;
    const result = db.prepare("UPDATE table_dishes SET served = ? WHERE table_id = ? AND dish_id = ?")
      .run((await readBody(req)).served ? 1 : 0, tableId, dishId);
    if (!result.changes) return json(res, 404, { error: "Không tìm thấy bàn/món" });
    const table = db.prepare("SELECT profile_id FROM banquet_tables WHERE id = ?").get(tableId);
    return json(res, 200, getSnapshot(table.profile_id));
  }
  return json(res, 404, { error: "API không tồn tại" });
}
