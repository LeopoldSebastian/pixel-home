import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { processRequest } from "../server/garden.js";
import { identity, onRequest } from "../functions/api/private/[[path]].js";
import { generateKeyPair, SignJWT } from "jose";
import { validate } from "../src/schema.js";
const sql = new DatabaseSync(":memory:");
sql.exec(readFileSync("migrations/0001_garden.sql", "utf8"));
const db = {
  prepare: (q) => ({
    bind: (...a) => ({
      first: () => sql.prepare(q).get(...a),
      run: () => ({ meta: sql.prepare(q).run(...a) }),
    }),
  }),
  batch: (b) => {
    sql.exec("BEGIN");
    try {
      const rows = b.map((x) => x.run());
      sql.exec("COMMIT");
      return rows;
    } catch (e) {
      sql.exec("ROLLBACK");
      throw e;
    }
  },
};
const a = crypto.randomUUID(),
  b = crypto.randomUUID(),
  start = 1700000000;
const call = (
  version,
  op,
  seconds = 0,
  client = a,
  id = crypto.randomUUID(),
  uid = "alice",
) => processRequest(db, uid, { version, op, client, id }, start + seconds);
test("two clients, CAS, isolation, backup, retry", async () => {
  let v = (await call(0, { type: "init" })).body.version;
  for (let i = 1; i <= 10; i++) {
    const r = await Promise.all(
      [a, b].map((c) => call(v, { type: "beat" }, i * 60, c)),
    );
    v = Math.max(...r.map((x) => x.body?.version || 0));
  }
  const s = (await call()).body.state;
  assert.equal(s.base, 600);
  assert.equal(
    (await call(0, null, 600, a, undefined, "bob")).body.state,
    null,
  );
  const id = crypto.randomUUID(),
    op = { type: "water", id: 1 };
  assert.equal((await call(v, op, 600, a, id)).body.state.waterings, 1);
  assert.equal((await call(v, op, 600, a, id)).body.state.waterings, 1);
  assert.equal((await call(v, op, 600, b)).status, 409);
  const bad = structuredClone(s);
  bad.pin = 888;
  assert.throws(() => validate(bad));
  assert.equal(
    (await call(v + 1, { type: "replace", state: bad }, 600)).status,
    422,
  );
  const r = await call(v + 1, { type: "replace", state: s }, 600);
  assert.equal(r.status, 200);
  assert.equal(
    JSON.parse(sql.prepare("SELECT backup FROM gardens").get().backup)
      .waterings,
    1,
  );
  assert.equal(
    (await call(v + 2, { type: "beat" }, 2592600)).body.state.base,
    600,
  );
});
test("signed test JWT, wrong audience, expiry, host", async () => {
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const env = {
    ACCESS_ISSUER: "https://example.cloudflareaccess.com",
    ACCESS_AUD: "test",
    ALLOWED_EMAILS: "TEST@example.org",
  };
  const sign = (exp) =>
    new SignJWT({ type: "app", email: "test@example.org" })
      .setProtectedHeader({ alg: "RS256" })
      .setIssuedAt()
      .setExpirationTime(exp)
      .setIssuer(env.ACCESS_ISSUER)
      .setSubject("id1")
      .setAudience("test")
      .sign(privateKey);
  const token = await sign("2m");
  assert.equal((await identity(token, env, publicKey)).length, 64);
  await assert.rejects(
    identity(token, { ...env, ACCESS_AUD: "bad" }, publicKey),
  );
  for (const ALLOWED_EMAILS of [
    undefined,
    "",
    "other@example.org",
    "*@example.org",
  ]) {
    await assert.rejects(
      identity(token, { ...env, ALLOWED_EMAILS }, publicKey),
    );
  }
  await assert.rejects(identity(await sign(1), env, publicKey));
  assert.equal(
    (
      await onRequest({
        request: new Request("https://test.pages.dev/api/private/save"),
        env,
      })
    ).status,
    403,
  );
});

test("unconfigured Worker keeps guest accessible and private saves locked", async () => {
  const { default: worker } = await import("../server/worker.js");
  const env = {
    PUBLIC_HOST: "s1n1ster.top",
    ASSETS: { fetch: () => new Response("desktop") },
  };
  const send = (path) =>
    worker.fetch(new Request("https://s1n1ster.top" + path), env);
  assert.equal(await (await send("/")).text(), "desktop");
  assert.equal(
    (await send("/api/private/login")).headers.get("Location"),
    "/?garden=unavailable",
  );
  assert.equal((await send("/api/private/save")).status, 403);
});
