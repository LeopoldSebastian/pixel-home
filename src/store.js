import { fresh, config as C } from "./rules.js";
import { advance, apply, visit } from "./game.js";
import { validate } from "./schema.js";
export const now = () => Math.floor(Date.now() / 1000);
const key = "garden.guest.v1",
  loginKey = "garden.account",
  url = "/api/private/save";
const summary = (s) =>
  s
    ? new Date(s.at * 1000).toLocaleString() +
      " · " +
      s.pots.length +
      " 株 · " +
      Math.floor(s.total / 60) +
      " 分钟专注"
    : "空存档";
const uuid = () => crypto.randomUUID();
function guest() {
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  try {
    return validate(JSON.parse(raw));
  } catch {
    throw Error("本地存档损坏，原件已保留，可从设置恢复");
  }
}
export async function rpc(data, keepalive = false) {
  let r;
  try {
    r = await fetch(url, {
      method: "POST",
      redirect: "manual",
      credentials: "same-origin",
      cache: "no-store",
      keepalive,
      signal: AbortSignal.timeout(12000),
      headers: { "Content-Type": "application/json", "X-Garden": "1" },
      body: JSON.stringify(data),
    });
  } catch {
    throw Error("网络异常 · 待同步");
  }
  if (r.type === "opaqueredirect" || r.status === 401)
    throw Error("会话过期 · 需重新登录");
  if (r.status === 403) throw Error("无权限或账号已切换");
  if (r.status === 429) throw Error("操作太快 · 请稍后重试");
  if (!r.headers.get("content-type")?.includes("application/json"))
    throw Error("私有接口不可用");
  const d = await r.json();
  if (!r.ok)
    throw Object.assign(
      Error(
        r.status === 409
          ? "版本冲突，已刷新，请重新操作"
          : d.error || "云端异常 · 待同步",
      ),
      { status: r.status },
    );
  if (d.state) validate(d.state);
  return d;
}
export function connect(show, warn, status, choose) {
  const client = uuid();
  let cancelled = false,
    lastFailure = "",
    state,
    active = false,
    sleeping = false,
    sleepStarted = 0,
    waking = null,
    unconfirmedLeave = false,
    exiting = "",
    account = "",
    version = 0,
    chain = Promise.resolve(),
    busy = false,
    broken = false;
  const presence = key + ".active.";
  function otherGuests(t) {
    let other = false;
    for (const k of Object.keys(localStorage)) {
      if (!k.startsWith(presence) || k === presence + client) continue;
      if (t - Number(localStorage.getItem(k)) > C.lease)
        localStorage.removeItem(k);
      else other = true;
    }
    return other;
  }
  const pendingPrefix = () => "garden.pending." + account + ".";
  const pending = () => pendingPrefix() + client;
  const pendingKeys = () =>
    Object.keys(localStorage).filter((k) => k.startsWith(pendingPrefix()));
  const zone = -new Date().getTimezoneOffset();
  function publish(next, message) {
    state = next;
    active = true;
    // A late reply to the pre-sleep request must not restart the clock.
    if (waking?.syncing) waking = null;
    if (!exiting) show(state, message);
  }
  function readVersion(d) {
    if (d.account !== account) throw Error("账号不匹配");
    version = d.version;
    unconfirmedLeave = false;
  }
  function accept(d) {
    readVersion(d);
    publish(d.state, "已同步");
  }
  async function cloud(op, previous) {
    const data = previous || {
      id: uuid(),
      version,
      client,
      account,
      op: op || { type: "beat" },
    };
    // If leave never reached the server, the old lease may still be running.
    if (waking?.syncing) data.sleepSeconds = Math.max(0, now() - sleepStarted);
    const write = !["beat", "leave"].includes(data.op.type);
    if (write) localStorage.setItem(pending(), JSON.stringify(data));
    status("待同步");
    try {
      const d = await rpc(data);
      if (write) localStorage.removeItem(pending());
      accept(d);
      return true;
    } catch (e) {
      if (
        e.status === 400 ||
        e.status === 413 ||
        e.status === 409 ||
        e.status === 422
      ) {
        localStorage.removeItem(pending());
        accept(await rpc({ account }));
      }
      throw e;
    }
  }
  function local(op) {
    return navigator.locks.request(key, () => {
      const t = now(),
        replace = op?.type === "replace",
        old = localStorage.getItem(key);
      const s = replace
        ? validate(op.state)
        : guest() ||
          fresh(
            t,
            zone,
            localStorage.getItem("orbit-pet") === "snowman"
              ? "snowman"
              : "naiwa",
          );
      if (replace) {
        if (s.at > t) throw Error("存档来自未来");
        if (old) localStorage.setItem(key + ".backup", old);
        s.at = t;
      } else {
        if (localStorage.getItem(key + ".closed") === "1" && !otherGuests(t)) {
          if (t - s.at > C.lease) s.notice = "离线时段已冻结";
          s.at = t;
        }
        advance(s, t);
        visit(s, t);
        if (op) {
          try {
            apply(s, op, t);
          } catch (e) {
            // An invalid action never reached the storage write.
            warn(e.message);
            return false;
          }
        }
        if (op?.type === "switch")
          localStorage.setItem("orbit-pet", op.value ? "snowman" : "naiwa");
      }
      localStorage.setItem(key, JSON.stringify(validate(s)));
      localStorage.removeItem(key + ".closed");
      localStorage.setItem(presence + client, String(t));
      broken = false;
      publish(s, "游客 · 已保存");
      return true;
    });
  }
  function failure(e) {
    lastFailure = e.message;
    warn(e.message);
    // Rejected cloud actions already refreshed the authoritative snapshot.
    if (![400, 409, 413, 422].includes(e.status)) status(e.message.slice(0, 16));
    return false;
  }
  function enqueue(task) {
    chain = chain.then(task).catch(failure);
    return chain;
  }
  async function sync(op) {
    if (busy || exiting === "changed") return false;
    if (exiting && account && (!op || localStorage.getItem(loginKey) !== account))
      return false;
    if (!account) {
      if (cancelled && !op) return false;
      cancelled = false;
      return local(op);
    }
    const raw = localStorage.getItem(pending());
    // A lost leave reply may already have advanced the server revision.
    // A stale heartbeat only reads the save and does not renew the lease.
    if (unconfirmedLeave && !raw && !op) readVersion(await rpc({ account }));
    if (!raw) return cloud(op);
    await cloud(null, JSON.parse(raw));
    if (!op) return true;
    warn("上次操作已同步，请再次操作");
    return false;
  }
  function send(op) {
    if (sleeping || exiting) return Promise.resolve(false);
    return enqueue(() => sync(op));
  }
  async function login() {
    busy = true;
    try {
      const d = await rpc({});
      let g;
      try {
        g = guest();
      } catch (e) {
        warn(e.message);
      }
      let decision = "cloud";
      if (!d.state || d.account !== localStorage.getItem(loginKey)) {
        decision = await choose(summary(g), summary(d.state), !!g, !!d.state);
        if (!decision) {
          cancelled = true;
          throw Error("已取消邮箱登录");
        }
      }
      account = d.account;
      version = d.version;
      let result = d;
      if (decision === "local" || !d.state) {
        const op =
          decision === "local"
            ? { type: "replace", state: g }
            : { type: "init", zone };
        result = await rpc({ op, account, client, version, id: uuid() });
      }
      localStorage.setItem(loginKey, account);
      accept(result);
      for (const k of pendingKeys()) {
        const data = JSON.parse(localStorage.getItem(k));
        if (data.account !== account) continue;
        try {
          accept(await rpc(data));
          localStorage.removeItem(k);
        } catch (e) {
          if ([400, 409, 413, 422].includes(e.status)) {
            localStorage.removeItem(k);
            warn("待同步操作有冲突，请检查后重试");
          } else throw e;
        }
      }
      await cloud();
    } catch (e) {
      failure(e);
      if (!state) account = "";
    } finally {
      busy = false;
    }
    if (!account || !state)
      throw Error(cancelled ? "已取消邮箱登录" : lastFailure || "邮箱登录失败");
  }
  window.addEventListener("storage", (e) => {
    if (exiting) return;
    if (
      account &&
      (e.key === loginKey || e.key === null) &&
      e.newValue !== account
    ) {
      exiting = "changed";
      document.getElementById("workspace").hidden = true;
      if (!e.newValue) leavePage();
      location.reload();
      return;
    }
    if (e.key === key && !account && active && !busy && !sleeping)
      try {
        const next = guest();
        if (next) publish(next, "游客 · 已保存");
      } catch (e) {
        failure(e);
      }
  });
  setInterval(() => {
    if (active && !sleeping) send();
  }, C.beat * 1000);
  for (const name of ["online", "focus", "pageshow"])
    window.addEventListener(name, () => {
      if (active && !busy && !sleeping) send();
    });
  function leaveGuest() {
    localStorage.removeItem(presence + client);
    const t = now();
    if (otherGuests(t) || localStorage.getItem(key + ".closed") === "1") return;
    // Another tab may have written a newer snapshot before the lock was granted.
    const latest = guest();
    if (!latest) return;
    advance(latest, t);
    localStorage.setItem(key, JSON.stringify(latest));
    localStorage.setItem(key + ".closed", "1");
    state = latest;
  }
  function leavePage() {
    if (!active || !state || busy || cancelled || sleeping) return;
    try {
      if (!account) return leaveGuest();
      // A leave advances the version and would invalidate an unsent write.
      if (pendingKeys().length) return;
      rpc(
        { account, version, client, id: uuid(), op: { type: "leave" } },
        true,
      ).catch(() => {});
    } catch {} // Best effort while navigating away.
  }
  window.addEventListener("pagehide", () => {
    if (!exiting) leavePage();
  });
  // Finish pending actions, then release only this tab's garden activity.
  // The account and in-memory UI survive sleep. Wake queues behind leave.
  function suspend() {
    if (sleeping || exiting) return chain;
    sleepStarted = now();
    sleeping = true;
    waking = null;
    return enqueue(async () => {
      if (!active || !state || busy || cancelled) return;
      if (!account) return navigator.locks.request(key, leaveGuest);
      if (exiting) return;
      const raw = localStorage.getItem(pending());
      try {
        if (raw) await cloud(null, JSON.parse(raw));
      } finally {
        if (!exiting && !pendingKeys().length) {
          unconfirmedLeave = true;
          await cloud({ type: "leave" });
        }
      }
    });
  }
  function resume() {
    if (!sleeping || exiting) return chain;
    sleeping = false;
    const wake = { syncing: false };
    waking = wake;
    return enqueue(() => {
      if (waking !== wake) return;
      // Check activity only after the first visit and leave have both settled.
      if (!active) {
        waking = null;
        return;
      }
      wake.syncing = true;
      return sync();
    });
  }
  function startGuest() {
    if (account || busy) throw Error("请先退出邮箱账号");
    cancelled = false;
    try {
      if (guest()) return send();
    } catch (e) {
      broken = true;
      show(fresh(now(), zone), "损坏 · 待恢复");
      failure(e);
    }
  }
  window.addEventListener("pageshow", (e) => {
    if (e.persisted && account) location.reload();
  });
  return {
    send,
    suspend,
    resume,
    startGuest,
    login,
    get state() {
      return state;
    },
    get account() {
      return account;
    },
    get suspended() {
      return sleeping || !!waking;
    },
    async logout() {
      if (exiting) return;
      exiting = "logout";
      document.getElementById("workspace").hidden = true;
      // Stop accepting new actions, but finish writes already in the queue.
      if (!account)
        return enqueue(() => {
          if (active && !sleeping) return navigator.locks.request(key, leaveGuest);
        }).then(() => location.reload());
      await chain;
      if (localStorage.getItem(loginKey) !== account) return location.reload();
      leavePage();
      try {
        localStorage.removeItem(loginKey);
      } finally {
        location.replace("/cdn-cgi/access/logout");
      }
    },
    export(raw = false) {
      const data = raw
        ? localStorage.getItem(key)
        : JSON.stringify(validate(state));
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([data], { type: "application/json" }),
      );
      a.download = "garden-" + now() + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    },
    async restore() {
      try {
        const data = account
          ? (await rpc({ account, readBackup: true })).backup
          : JSON.parse(localStorage.getItem(key + ".backup"));
        if (!data) throw Error("暂无替换前备份");
        validate(data);
        if (
          confirm("恢复 " + summary(data) + "？") &&
          confirm("确定用备份替换当前存档？")
        )
          await send({ type: "replace", state: data });
      } catch (e) {
        failure(e);
      }
    },
    async import(file) {
      try {
        if (!file || file.size > 240000) throw Error("文件为空或大于 240 KB");
        const next = validate(JSON.parse(await file.text()));
        if (
          confirm("导入 " + summary(next) + "？") &&
          confirm("将备份并替换当前存档，确定继续？")
        )
          await send({ type: "replace", state: next });
      } catch (e) {
        failure(e);
      }
    },
    get broken() {
      return broken;
    },
  };
}
