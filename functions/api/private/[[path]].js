import { createRemoteJWKSet, jwtVerify } from "jose";
import { processRequest } from "../../../server/garden.js";
let keys, issuer;
// A local burst guard complements D1's per-account write cap.
const bursts = new Map();
function allow(account) {
  const bucket = Math.floor(Date.now() / 60000);
  if (bursts.size > 512) bursts.clear();
  const old = bursts.get(account);
  const count = old?.bucket === bucket ? old.count + 1 : 1;
  bursts.set(account, { bucket, count });
  return count <= 150;
}
export async function identity(token, env, jwks) {
  const { payload } = await jwtVerify(token, jwks, {
    issuer: env.ACCESS_ISSUER,
    audience: env.ACCESS_AUD,
    algorithms: ["RS256"],
    requiredClaims: ["exp", "sub", "email", "iat"],
  });
  if (!payload.sub || !payload.email || payload.type !== "app")
    throw Error("identity");
  const allowed = (env.ALLOWED_EMAILS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (
    typeof payload.email !== "string" ||
    !allowed.includes(payload.email.toLowerCase())
  )
    throw Error("identity");
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(payload.iss + "|" + payload.sub),
  );
  return Array.from(new Uint8Array(hash), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
}
const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
const reply = (status, data = {}) => Response.json(data, { status, headers });
export async function onRequest({ request: r, env }) {
  const u = new URL(r.url);
  if (
    !env.PUBLIC_HOST ||
    u.host !== env.PUBLIC_HOST ||
    u.protocol !== "https:" ||
    !env.ACCESS_AUD ||
    !/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(env.ACCESS_ISSUER) ||
    !env.DB
  )
    return reply(403);
  const token = r.headers.get("Cf-Access-Jwt-Assertion");
  if (!token) return reply(401);
  let uid;
  try {
    if (issuer !== env.ACCESS_ISSUER) {
      issuer = env.ACCESS_ISSUER;
      keys = createRemoteJWKSet(new URL(issuer + "/cdn-cgi/access/certs"));
    }
    uid = await identity(token, env, keys);
  } catch (e) {
    return reply(e.code === "ERR_JWT_EXPIRED" ? 401 : 403);
  }
  if (!allow(uid)) return reply(429);
  if (u.pathname === "/api/private/login" && r.method === "GET")
    return new Response(null, {
      status: 303,
      headers: { ...headers, Location: "/?garden=login" },
    });
  if (u.pathname !== "/api/private/save") return reply(404);
  if (
    r.method !== "POST" ||
    r.headers.get("Origin") !== u.origin ||
    r.headers.get("X-Garden") !== "1" ||
    r.headers.get("Content-Type") !== "application/json"
  )
    return reply(403);
  if (!r.body || Number(r.headers.get("Content-Length")) > 262144)
    return reply(413);
  let data;
  try {
    const reader = r.body.getReader(),
      decoder = new TextDecoder();
    let raw = "",
      size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if ((size += value.length) > 262144) {
        await reader.cancel();
        return reply(413);
      }
      raw += decoder.decode(value, { stream: true });
    }
    data = JSON.parse(raw + decoder.decode());
    if (!data || typeof data !== "object") return reply(400);
  } catch {
    return reply(400);
  }
  if (data.account && data.account !== uid) return reply(403);
  try {
    const out = await processRequest(
      env.DB,
      uid,
      data,
      Math.floor(Date.now() / 1000),
    );
    return reply(out.status, out.body);
  } catch {
    return reply(503);
  }
}
