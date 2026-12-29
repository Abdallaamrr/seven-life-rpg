import { Client } from "@neondatabase/serverless";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { z } from "zod";
import { apply, load, fail } from "./server/store.mjs";

let keys, keyUrl;
const reply = (value, status = 200) =>
  Response.json(value, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });

async function authenticate(req, env) {
  const token = req.headers.get("Authorization")?.match(/^Bearer (\S+)$/)?.[1];
  if (!token || token.length > 16384) fail("Sign in with Google", 401);
  if (keyUrl !== env.NEON_JWKS_URL) {
    keys = createRemoteJWKSet(new URL(env.NEON_JWKS_URL));
    keyUrl = env.NEON_JWKS_URL;
  }
  try {
    const { payload } = await jwtVerify(token, keys, {
      algorithms: ["EdDSA"],
      requiredClaims: ["sub", "exp", "iat"],
      maxTokenAge: "1h",
    });
    return z.uuid().parse(payload.sub);
  } catch {
    fail("Please sign in again", 401);
  }
}

async function body(req) {
  if (!/^application\/json(?:;|$)/i.test(req.headers.get("Content-Type") || ""))
    fail("JSON required", 415);
  let size = 0;
  const stream = req.body?.pipeThrough(
    new TransformStream({
      transform(chunk, controller) {
        size += chunk.byteLength;
        if (size > 2097152) fail("Save too large", 413);
        controller.enqueue(chunk);
      },
    }),
  );
  try {
    return await new Response(stream).json();
  } catch {
    fail("Invalid or oversized request", size > 2097152 ? 413 : 400);
  }
}

async function handle(req, env, ctx) {
  const { pathname, origin } = new URL(req.url);
  const { method } = req;
  if (
    origin !== env.ORIGIN ||
    (method !== "GET" && req.headers.get("Origin") !== origin)
  )
    fail("Forbidden", 403);
  const { success } = await env.API_LIMIT.limit({
    key: req.headers.get("CF-Connecting-IP") || "unknown",
  });
  if (!success) fail("Try again later", 429);
  const ready = env.PRODUCTION_GOOGLE_READY === "true";
  if (pathname === "/api/config" && method === "GET")
    return reply({
      auth: ready ? env.NEON_AUTH_URL : null,
      semantic: false,
      pending: !ready,
    });
  const health = pathname === "/api/health" && method === "GET";
  if (!health && pathname !== "/api/game") fail("Not found", 404);
  const owner = health ? null : await authenticate(req, env);
  if (!health && !ready) fail("Google sign-in is being configured", 503);
  if (!["GET", "POST", "DELETE"].includes(method))
    fail("Unsupported method", 405);
  const data = method === "GET" ? null : await body(req);
  const url = new URL(env.DATABASE_URL);
  if (
    url.username !== "seven_app" ||
    !url.hostname.endsWith(".neon.tech") ||
    url.pathname !== "/neondb"
  )
    throw Error();
  const db = new Client({
    connectionString: url.href,
    connectionTimeoutMillis: 10000,
  });
  db.on("error", () => {});
  try {
    await db.connect();
    if (health) {
      const { rows } = await db.query(
        "select current_user='seven_app' and current_database()='neondb' and row_security_active('seven.players') and row_security_active('seven.records') as ok",
      );
      if (!rows[0]?.ok) throw Error();
      return reply({ ok: true });
    }
    async function run(id, fn) {
      await db.query("BEGIN");
      try {
        await db.query("SELECT set_config('seven.user_id',$1,true)", [id]);
        if (
          !(await db.query("select seven.verified_player() as ok")).rows[0]?.ok
        )
          fail("Verified Google account required", 403);
        const result = await fn(db);
        await db.query("COMMIT");
        return result;
      } catch (error) {
        await db.query("ROLLBACK").catch(() => {});
        throw error;
      }
    }
    if (method === "GET") return reply(await load(owner, run));
    if (method === "POST") return reply(await apply(owner, data, run));
    if (data?.confirm !== "DELETE GAME") fail("Explicit confirmation required");
    await run(owner, (c) =>
      c.query("delete from seven.players where owner_id=$1", [owner]),
    );
    return new Response(null, {
      status: 204,
      headers: { "Cache-Control": "no-store" },
    });
  } finally {
    ctx.waitUntil(db.end().catch(() => {}));
  }
}
export default {
  async fetch(req, env, ctx) {
    try {
      return await handle(req, env, ctx);
    } catch (error) {
      if (error.safe) return reply({ error: error.message }, error.status);
      if (error instanceof z.ZodError)
        return reply({ error: "Invalid save" }, 400);
      return reply({ error: "Cloud service unavailable" }, 503);
    }
  },
};
