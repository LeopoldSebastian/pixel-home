import { fresh, int, config as C } from "../src/rules.js";
import { validate } from "../src/schema.js";
import { apply, advance, visit } from "../src/game.js";
const uuid = (x) => typeof x === "string" && /^[a-f0-9-]{36}$/.test(x);
export async function processRequest(db, account, input, t) {
  const q = (sql, ...args) => db.prepare(sql).bind(...args);
  const { id, version, client, op } = input;
  const row = await q("SELECT * FROM gardens WHERE account=?", account).first();
  const versionNow = row?.revision || 0;
  const result = (status = 200, extra = {}) => ({
    status,
    body: {
      account,
      version: versionNow,
      state: row ? validate(JSON.parse(row.snapshot)) : null,
      ...extra,
    },
  });
  if (!op)
    return result(
      200,
      input.readBackup
        ? { backup: row?.backup ? JSON.parse(row.backup) : null }
        : {},
    );
  if (
    !uuid(client) ||
    !uuid(id) ||
    !int(version) ||
    typeof op.type !== "string"
  )
    return { status: 400 };
  if (
    row &&
    (row.last_op === id ||
      (await q(
        "SELECT 1 FROM receipts WHERE account=? AND operation=?",
        account,
        id,
      ).first()))
  )
    return result();
  if (version !== versionNow)
    return result(op.type === "beat" || op.type === "leave" ? 200 : 409);
  const bucket = Math.floor(t / 60),
    writes = bucket === row?.bucket ? row.writes + 1 : 1;
  if (writes > 90) return { status: 429 };
  let s,
    backup = row?.backup || null;
  const replace = op.type === "replace",
    heartbeat = op.type === "beat",
    leave = op.type === "leave";
  if (
    row &&
    heartbeat &&
    row.lease &&
    row.lease !== client &&
    t - row.updated < C.beat + 5
  )
    return result();
  if (leave && row?.lease !== client) return result();
  try {
    if (replace) {
      s = validate(op.state);
      if (s.at > t) throw Error("存档时间晚于服务器");
      backup = row?.snapshot || null;
      s.at = t;
    } else {
      s = row
        ? validate(JSON.parse(row.snapshot))
        : fresh(
            t,
            Number.isInteger(op.zone) && Math.abs(op.zone) <= 840
              ? op.zone
              : 480,
          );
      if (!row && op.type !== "init") return result(409);
      if (!row?.lease) {
        if (t - s.at > C.lease) s.notice = "离线时段已冻结";
        s.at = t;
      }
      // A disconnected tab may wake while it still owns the lease. Only
      // subtract from its own unconfirmed interval, never extend the lease.
      if (
        row?.lease === client &&
        int(input.sleepSeconds) &&
        input.sleepSeconds > 0 &&
        t - s.at <= C.lease
      ) {
        advance(s, Math.max(s.at, t - input.sleepSeconds));
        s.at = t;
      } else {
        advance(s, t);
      }
      visit(s, t);
      if (!heartbeat && !leave && op.type !== "init") apply(s, op, t);
    }
    validate(s);
  } catch (e) {
    return { status: 422, body: { error: e.message } };
  }
  const json = JSON.stringify(s);
  const args = [
    versionNow + 1,
    json,
    backup,
    leave ? "" : client,
    t,
    bucket,
    writes,
    id,
    account,
  ];
  const write = row
    ? q(
        "UPDATE gardens SET revision=?,snapshot=?,backup=?,lease=?,updated=?,bucket=?,writes=?,last_op=? WHERE account=? AND revision=?",
        ...args,
        versionNow,
      )
    : q(
        "INSERT OR IGNORE INTO gardens(revision,snapshot,backup,lease,updated,bucket,writes,last_op,account) VALUES(?,?,?,?,?,?,?,?,?)",
        ...args,
      );
  const batch = [write];
  if (!heartbeat && !leave)
    batch.push(
      q(
        "INSERT INTO receipts(account,operation) SELECT ?,? WHERE changes()=1",
        account,
        id,
      ),
    );
  const [out] = await db.batch(batch);
  if (!out.meta.changes) return { status: 409 };
  return { status: 200, body: { account, version: versionNow + 1, state: s } };
}
