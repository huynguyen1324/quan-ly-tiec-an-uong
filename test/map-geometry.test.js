import test from "node:test";
import assert from "node:assert/strict";
import { mapItemSize, tablesOverlap } from "../frontend/map-geometry.js";

test("table dimensions follow its orientation", () => {
  assert.deepEqual(mapItemSize("table", { orientation: "vertical" }), { cols: 1, rows: 2 });
  assert.deepEqual(mapItemSize("table", { orientation: "horizontal" }), { cols: 2, rows: 1 });
});

test("overlap check allows touching edges and catches intersecting cells", () => {
  const table = { col: 2, row: 2, orientation: "vertical" };
  assert.equal(tablesOverlap(table, { col: 3, row: 2, orientation: "vertical" }), false);
  assert.equal(tablesOverlap(table, { col: 2, row: 3, orientation: "horizontal" }), true);
});
