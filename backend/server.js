import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { db } from "../database/database.js";
import { getSnapshot } from "../database/repository.js";
import { aiDishes } from "./ai.js";
import { insertProfile, saveFullProfile } from "./profile-service.js";
import { apiHandler } from "./routes.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = path.join(root, "frontend");

try {
  const envText = await readFile(path.join(root, ".env"), "utf8");
  for (const line of envText.split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^"(.*)"$/, "$1");
  }
} catch {}

function json(res, status, value) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(value));
}

async function serveStatic(req, res) {
  let pathname = new URL(req.url, "http://localhost").pathname;
  if (pathname === "/") pathname = "/index.html";
  const base = path.resolve(publicDir);
  const file = path.resolve(base, `.${pathname}`);
  if (!file.startsWith(`${base}${path.sep}`)) return json(res, 404, { error: "Không tìm thấy" });
  try {
    const data = await readFile(file);
    const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".png": "image/png" };
    res.writeHead(200, { "Content-Type": `${types[path.extname(file)] || "application/octet-stream"}; charset=utf-8` });
    res.end(data);
  } catch {
    json(res, 404, { error: "Không tìm thấy" });
  }
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 12 * 1024 * 1024) throw new Error("Payload quá lớn");
    chunks.push(chunk);
  }
  return chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {};
}

const server = http.createServer(async (req, res) => {
  try {
    const parts = new URL(req.url, "http://localhost").pathname.split("/").filter(Boolean);
    if (parts[0] === "api") return await apiHandler(req, res, parts, {
      db, getSnapshot, aiDishes, insertProfile, saveFullProfile, readBody, json
    });
    return await serveStatic(req, res);
  } catch (error) {
    json(res, 400, { error: error.message || "Yêu cầu không hợp lệ" });
  }
});

const port = Number(process.env.PORT) || 3000;
server.listen(port, () => console.log(`Mở http://localhost:${port}`));
