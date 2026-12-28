import test from "node:test";
import assert from "node:assert/strict";
import { profileUpdatePayload } from "../frontend/profile-payload.js";

test("profile save payload preserves checked dishes and applies edits", () => {
  const profile = {
    id: "p1", name: "Hall", gridCols: 40, gridRows: 40,
    tables: [{ id: "t1", served: ["d1", "d2"] }, { id: "t2", served: [] }],
    dishes: [{ id: "d1", name: "Soup" }], zones: [], doors: []
  };
  const payload = profileUpdatePayload(profile, { name: "New hall", dishes: [{ id: "d1", name: "Soup" }] });
  assert.equal(payload.name, "New hall");
  assert.deepEqual(payload.served, [
    { tableId: "t1", dishId: "d1", served: true },
    { tableId: "t1", dishId: "d2", served: true }
  ]);
  assert.deepEqual(payload.tables, profile.tables);
});
