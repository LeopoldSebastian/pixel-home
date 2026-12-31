import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { processRequest } from "../server/garden.js";
const mf = new Miniflare(
  convertV4MiniflareOptions({
    modules: true,
    script: 'export default {fetch(){return new Response("ok")}}',
    d1Databases: ["DB"],
    host: "127.0.0.1",
  }),
);
try {
  const db = await mf.getD1Database("DB");
  await db.exec(
    readFileSync("migrations/0001_garden.sql", "utf8")
      .replaceAll("\n", " ")
      .replaceAll(";", ";\n")
      .trim(),
  );
  const client = crypto.randomUUID(),
    t = 1700000000;
  const call = (version, op, id = crypto.randomUUID()) =>
    processRequest(db, "test", { client, id, version, op }, t);
  const init = await call(0, { type: "init" });
  const id = crypto.randomUUID(),
    buy = { type: "buy", value: 0 };
  const results = await Promise.all([call(1, buy, id), call(1, buy, id)]);
  const retry = await call(1, buy, id);
  assert.equal(retry.body.state.coins, 120);
  assert.equal(retry.body.state.bag[0], 1);
  assert.equal(retry.body.version, 2);
  console.log(
    "Local D1 init, concurrent purchase, retry",
    init.status,
    results.map((r) => r.status),
    retry.status,
  );
} finally {
  await mf.dispose();
}
