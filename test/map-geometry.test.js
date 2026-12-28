import test from "node:test";
import assert from "node:assert/strict";
import { mapItemSize, tablesOverlap } from "../frontend/map-geometry.js";

// A vertical table occupies 1x2 grid cells; a horizontal one occupies 2x1.
test("table sizes and collision edges match the map grid", () => {
  const vertical = { col: 2, row: 2, orientation: "vertical" };
  assert.deepEqual(mapItemSize("table", vertical), { cols: 1, rows: 2 });
  assert.deepEqual(mapItemSize("table", { ...vertical, orientation: "horizontal" }), { cols: 2, rows: 1 });
  assert.equal(tablesOverlap(vertical, { col: 3, row: 2, orientation: "vertical" }), false);
  assert.equal(tablesOverlap(vertical, { col: 2, row: 3, orientation: "horizontal" }), true);
});
