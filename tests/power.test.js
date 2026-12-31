import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { processRequest } from "../server/garden.js";
import { connect } from "../src/store.js";
import { fresh } from "../src/rules.js";

// Use isolated in-memory browser services. No external requests or real accounts.
function desktop(t, transport = () => assert.fail("unexpected request")) {
  let time = 1700000000;
  let destination = "";
  const storage = Object.create({
    getItem(k) { return this[k] ?? null; },
    setItem(k, v) { this[k] = String(v); },
    removeItem(k) { delete this[k]; },
  });
  const win = new EventTarget();
  const original = new Map();
  for (const [key, value] of Object.entries({
    window: win,
    localStorage: storage,
    document: { getElementById: () => ({}) },
    location: {
      reload: () => { destination = "login"; },
      replace: (url) => { destination = url; },
    },
    fetch: transport,
    setInterval: () => 1,
  })) {
    original.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { configurable: true, value });
  }
  t.after(() => {
    for (const [key, desc] of original) {
      if (desc) Object.defineProperty(globalThis, key, desc);
      else delete globalThis[key];
    }
  });
  t.mock.method(Date, "now", () => time * 1000);
  const notices = [], statuses = [];
  const store = connect(
    (_, status) => statuses.push(status),
    (msg) => notices.push(msg),
    (status) => statuses.push(status),
    () => "cloud",
  );
  return { store, win, storage, notices, statuses, destination: () => destination, tick: (n) => time += n };
}

// Run the real lease and retry rules against an isolated, in-memory save.
function hosted(t) {
  const sql = new DatabaseSync(":memory:");
  t.after(() => sql.close());
  sql.exec(readFileSync(new URL("../migrations/0001_garden.sql", import.meta.url), "utf8"));
  const db = {
    prepare: (query) => ({
      bind: (...params) => ({
        first: () => sql.prepare(query).get(...params),
        run: () => ({ meta: sql.prepare(query).run(...params) }),
      }),
    }),
    batch: (statements) => statements.map((statement) => statement.run()),
  };
  const service = { offline: false, loseReply: false, requests: [] };
  const app = desktop(t, async (_, init) => {
    const data = JSON.parse(init.body);
    service.requests.push(data);
    if (service.offline) throw Error("offline");
    const { status, body } = await processRequest(
      db, "fixture", data, Date.now() / 1000,
    );
    if (service.loseReply) {
      service.loseReply = false;
      throw Error("lost reply");
    }
    return Response.json(body || {}, { status });
  });
  return { ...app, service };
}

test("sleep before first garden visit does not create a guest save", async (t) => {
  const { store, storage } = desktop(t);
  await store.startGuest();
  await store.suspend();
  await store.resume();
  assert.equal(store.suspended, false);
  assert.equal(storage.getItem("garden.guest.v1"), null);
});

test("an immediate wake waits for the first guest write and sleep to finish", async (t) => {
  const { store, storage, tick } = desktop(t);
  const start = store.send({ type: "start", value: "up" });
  const sleep = store.suspend();
  const wake = store.resume();
  assert.equal(store.suspended, true);
  await Promise.all([start, sleep, wake]);
  assert.equal(store.suspended, false);
  assert.equal(storage.getItem("garden.guest.v1.closed"), null);
  tick(5);
  await store.send();
  assert.equal(store.state.timer.elapsed, 5);
});

test("only the last guest desktop to sleep freezes the shared garden", async (t) => {
  const { store, tick, storage } = desktop(t);
  const other = connect(() => {}, assert.fail, () => {});
  await store.send({ type: "start", value: "up" });
  await other.startGuest();
  tick(8);
  await store.suspend();
  assert.equal(storage.getItem("garden.guest.v1.closed"), null);
  tick(7);
  await other.send({ type: "plant", pos: 5, value: 1 });
  await other.suspend();
  tick(30);
  await store.resume();
  assert.equal(store.state.timer.elapsed, 15);
  assert.equal(store.state.pots.at(-1).pos, 5);
});

test("sleep retains guest plants, freezes focus, then resumes without a new login", async (t) => {
  const { store, tick, storage, win, destination } = desktop(t);
  await store.send();
  await store.send({ type: "start", value: "tomato" });
  tick(12);
  await store.suspend();
  const saved = storage.getItem("garden.guest.v1");
  tick(80);
  win.dispatchEvent(new Event("focus"));
  assert.equal(await store.send(), false);
  assert.equal(storage.getItem("garden.guest.v1"), saved);
  assert.equal(destination(), "");
  await store.resume();
  assert.equal(store.state.timer.elapsed, 12);
  tick(5);
  await store.send();
  assert.equal(store.state.timer.elapsed, 17);
  assert.equal(store.state.pots[0].name, "雏菊");
  storage.setItem("garden.account", "another-tab");
  const plant = store.send({ type: "plant", pos: 5, value: 1 });
  await store.logout();
  assert.equal(await plant, true);
  assert.equal(destination(), "login");
  assert.equal(storage.getItem("garden.account"), "another-tab");
  assert.equal(JSON.parse(storage.getItem("garden.guest.v1")).pots.at(-1).pos, 5);
  assert.equal(storage.getItem("garden.guest.v1.closed"), "1");
});

test("cloud sleep releases activity only, sign-out uses the existing Access exit", async (t) => {
  const actions = [];
  const { store, win, storage, destination } = desktop(t, async (path, init) => {
    assert.equal(path, "/api/private/save");
    const body = JSON.parse(init.body);
    actions.push(body.op?.type || "read");
    return Response.json({ account: "local-fixture", state: fresh(1700000000), version: actions.length });
  });
  await store.login();
  await store.suspend();
  win.dispatchEvent(new Event("online"));
  assert.deepEqual(actions, ["read", "beat", "leave"]);
  assert.equal(storage.getItem("garden.account"), "local-fixture");
  assert.equal(store.account, "local-fixture");
  assert.equal(destination(), "");
  await store.resume();
  assert.deepEqual(actions, ["read", "beat", "leave", "beat"]);
  await store.logout();
  win.dispatchEvent(new Event("pagehide"));
  assert.deepEqual(actions, ["read", "beat", "leave", "beat", "leave"]);
  assert.equal(storage.getItem("garden.account"), null);
  assert.equal(destination(), "/cdn-cgi/access/logout");
});

test("offline wake keeps the clock frozen until a successful cloud retry", async (t) => {
  const { store, tick, service, statuses } = hosted(t);
  await store.login();
  await store.send({ type: "start", value: "tomato" });
  tick(12);
  await store.suspend();
  tick(80);
  service.offline = true;
  await store.resume();
  assert.equal(store.suspended, true);
  assert.match(statuses.at(-1), /待同步/);
  tick(4);
  service.offline = false;
  await store.send();
  assert.equal(store.suspended, false);
  assert.equal(store.state.timer.elapsed, 12);
  tick(3);
  await store.send();
  assert.equal(store.state.timer.elapsed, 15);
});

test("a lost sleep reply does not cost the first minute after waking", async (t) => {
  const { store, tick, service } = hosted(t);
  await store.login();
  await store.send({ type: "start", value: "up" });
  tick(7);
  service.loseReply = true;
  await store.suspend();
  tick(50);
  await store.resume();
  assert.equal(store.state.timer.elapsed, 7);
  tick(60);
  await store.send();
  assert.equal(store.state.timer.elapsed, 67);
});

test("going offline before sleep excludes only the sleeping interval on reconnect", async (t) => {
  const { store, tick, service } = hosted(t);
  await store.login();
  await store.send({ type: "start", value: "up" });
  tick(12);
  service.offline = true;
  await store.suspend();
  tick(40);
  service.offline = false;
  await store.resume();
  assert.equal(store.state.timer.elapsed, 12);
  assert.equal(store.state.online, 12);
  tick(5);
  await store.send();
  assert.equal(store.state.timer.elapsed, 17);
  assert.equal(store.state.online, 17);
});

test("waking cannot deduct time from a second active cloud desktop", async (t) => {
  const { store, tick } = hosted(t);
  await store.login();
  await store.send({ type: "start", value: "up" });
  tick(12);
  await store.suspend();
  const other = connect(() => {}, assert.fail, () => {}, () => "cloud");
  await other.login();
  tick(80);
  await store.resume();
  await store.send();
  assert.equal(store.state.timer.elapsed, 92);
});

test("a lost purchase reply is retried before sleep without a second charge", async (t) => {
  const { store, service, storage } = hosted(t);
  await store.login();
  service.loseReply = true;
  assert.equal(await store.send({ type: "buy", value: 0 }), false);
  await store.suspend();
  await store.resume();
  const buys = service.requests.filter((data) => data.op?.type === "buy");
  assert.equal(buys.length, 2);
  assert.equal(buys[0].id, buys[1].id);
  assert.equal(store.state.coins, 2 * 60);
  assert.equal(store.state.bag[0], 1);
  assert.equal(Object.keys(storage).some((k) => k.startsWith("garden.pending.")), false);
});

test("logout drains a purchase queued behind a cloud heartbeat", async (t) => {
  const { store, service, destination } = hosted(t);
  await store.login();
  const heartbeat = store.send();
  const purchase = store.send({ type: "buy", value: 0 });
  await Promise.resolve();
  const signOut = store.logout();
  assert.equal(await store.send({ type: "buy", value: 0 }), false);
  await signOut;
  assert.equal(await heartbeat, true);
  assert.equal(await purchase, true);
  assert.equal(store.state.bag[0], 1);
  assert.deepEqual(service.requests.slice(-3).map((r) => r.op.type), ["beat", "buy", "leave"]);
  assert.equal(destination(), "/cdn-cgi/access/logout");
});

test("an offline logout retains the pending write and its server revision", async (t) => {
  const { store, storage, service, destination } = hosted(t);
  await store.login();
  service.offline = true;
  await store.send({ type: "buy", value: 0 });
  const pending = Object.keys(storage).find((k) => k.startsWith("garden.pending."));
  assert.ok(pending);
  service.offline = false;
  await store.logout();
  assert.equal(destination(), "/cdn-cgi/access/logout");
  assert.equal(service.requests.at(-1).op.type, "buy");
  const other = connect(() => {}, assert.fail, () => {}, () => "cloud");
  await other.login();
  assert.equal(other.state.bag[0], 1);
  assert.equal(storage.getItem(pending), null);
});

test("a recovered cloud write does not replace the sync indicator with a warning", async (t) => {
  const { store, service, statuses, notices } = hosted(t);
  await store.login();
  service.offline = true;
  await store.send({ type: "buy", value: 0 });
  service.offline = false;
  assert.equal(await store.send({ type: "buy", value: 0 }), false);
  assert.equal(store.state.bag[0], 1);
  assert.equal(statuses.at(-1), "已同步");
  assert.match(notices.at(-1), /上次操作已同步/);
});

test("account logout in another tab closes a sleeping cloud desktop", async (t) => {
  const { store, win, service, destination } = hosted(t);
  await store.login();
  await store.suspend();
  win.dispatchEvent(Object.assign(new Event("storage"), {
    key: "garden.account", newValue: null,
  }));
  await store.resume();
  assert.equal(destination(), "login");
  assert.equal(service.requests.at(-1).op.type, "leave");
  assert.equal(await store.send(), false);
});

test("insufficient coins does not replace the last save status", async (t) => {
  const { store, notices, statuses } = desktop(t);
  await store.send();
  assert.equal(await store.send({ type: "buy", value: 3 }), false);
  assert.equal(notices.at(-1), "金币不足");
  assert.equal(statuses.at(-1), "游客 · 已保存");
});
