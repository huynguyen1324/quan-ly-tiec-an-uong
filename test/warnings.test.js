import test from "node:test";
import assert from "node:assert/strict";
import { tableWarning, tableWarningMessage } from "../backend/warnings.js";

test("không cảnh báo trước 10 phút hoặc khi không có món", () => {
  assert.equal(tableWarning(9 * 60 * 1000, 2, 4), null);
  assert.equal(tableWarning(30 * 60 * 1000, 1, 0), null);
});

test("cảnh báo từ 50% sau 10 phút", () => {
  assert.equal(tableWarning(10 * 60 * 1000, 2, 4), "50");
  assert.equal(tableWarning(10 * 60 * 1000, 3, 4), "50");
});

test("cảnh báo từ 25% sau 20 phút", () => {
  assert.equal(tableWarning(20 * 60 * 1000, 1, 4), "25");
  assert.equal(tableWarning(20 * 60 * 1000, 2, 4), "25");
  assert.equal(tableWarning(20 * 60 * 1000, 0, 4), null);
});

test("thông báo gồm thời gian và số món còn thiếu", () => {
  assert.equal(
    tableWarningMessage(7, 10 * 60 * 1000 + 59 * 1000, 2, 4),
    "Bàn 7 đang phục vụ được 10 phút mà vẫn thiếu 2/4 món"
  );
});
