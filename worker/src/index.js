const MAX_SYNC_BYTES = 512 * 1024;
const PIN_FAIL_LIMIT = 5;
const PIN_LOCK_MS = 60 * 1000;
const pinFailures = new Map();

function corsHeaders(env, extra) {
  const origin = (env && env.ALLOWED_ORIGIN) || "*";
  return Object.assign(
    {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "GET, PUT, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Sync-Pin, If-None-Match",
      "Access-Control-Expose-Headers": "ETag",
      Vary: "Origin",
    },
    extra || {},
  );
}

function jsonResponse(env, data, status, extraHeaders) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: corsHeaders(env, Object.assign({ "Content-Type": "application/json; charset=utf-8" }, extraHeaders)),
  });
}

function safeJsonParse(raw, fallback) {
  try {
    return JSON.parse(raw);
  } catch (e) {
    return fallback;
  }
}

function rateLimitKey(request, syncId) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  return ip + ":" + syncId;
}

function isRateLimited(key) {
  const entry = pinFailures.get(key);
  if (!entry) return false;
  if (Date.now() > entry.until) {
    pinFailures.delete(key);
    return false;
  }
  return entry.count >= PIN_FAIL_LIMIT;
}

function recordPinFailure(key) {
  const now = Date.now();
  const entry = pinFailures.get(key);
  if (!entry || now > entry.until) {
    pinFailures.set(key, { count: 1, until: now + PIN_LOCK_MS });
  } else {
    entry.count += 1;
    entry.until = now + PIN_LOCK_MS;
  }
}

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(text || "")));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function getPublicData(env, request) {
  const meta = await env.DB.prepare("SELECT value FROM public_meta WHERE key = 'version'").first();
  const version = meta ? meta.value : "0";
  const etag = '"' + version + '"';
  if (request.headers.get("If-None-Match") === etag) {
    return new Response(null, { status: 304, headers: corsHeaders(env, { ETag: etag }) });
  }

  const [schedules, jobs, codes, tips] = await Promise.all([
    env.DB.prepare("SELECT id, day, end_day, every, until_day, type, name, note, lv, tiers_json FROM public_schedules ORDER BY day ASC").all(),
    env.DB.prepare("SELECT id, name, day, lv, req FROM public_jobs ORDER BY day ASC").all(),
    env.DB.prepare("SELECT id, code, reward, exp, forced FROM public_codes ORDER BY updated_at DESC").all(),
    env.DB.prepare("SELECT day, tip FROM public_tips ORDER BY day ASC").all(),
  ]);

  const plan = (schedules.results || []).map((r) => ({
    id: r.id,
    day: r.day,
    end: r.end_day || 0,
    every: r.every || 0,
    until: r.until_day || 0,
    type: r.type,
    name: r.name,
    note: r.note || "",
    lv: r.lv || 0,
    tiers: r.tiers_json ? safeJsonParse(r.tiers_json, null) : null,
  }));

  const tipsMap = {};
  (tips.results || []).forEach((t) => {
    tipsMap[t.day] = t.tip;
  });

  const codeList = (codes.results || []).map((c) => ({
    id: c.id,
    code: c.code,
    reward: c.reward || "",
    exp: c.exp || "",
    forced: !!c.forced,
  }));

  return jsonResponse(
    env,
    { version, plan, jobs: jobs.results || [], codes: codeList, tips: tipsMap },
    200,
    { ETag: etag, "Cache-Control": "public, max-age=300" },
  );
}

async function seedPublicData(env, request) {
  const auth = request.headers.get("Authorization") || "";
  if (!env.ADMIN_TOKEN || auth !== "Bearer " + env.ADMIN_TOKEN) {
    return jsonResponse(env, { error: "Unauthorized" }, 401);
  }
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return jsonResponse(env, { error: "Invalid JSON" }, 400);
  }
  const now = Date.now();
  const stmts = [];

  if (Array.isArray(body.plan)) {
    stmts.push(env.DB.prepare("DELETE FROM public_schedules"));
    body.plan.forEach((p) => {
      stmts.push(
        env.DB.prepare(
          "INSERT INTO public_schedules (id, day, end_day, every, until_day, type, name, note, lv, tiers_json, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        ).bind(
          String(p.id),
          +p.day || 1,
          +p.end || 0,
          +p.every || 0,
          +p.until || 0,
          String(p.type || "event"),
          String(p.name || ""),
          String(p.note || ""),
          +p.lv || 0,
          p.tiers ? JSON.stringify(p.tiers) : null,
          now,
        ),
      );
    });
  }

  if (Array.isArray(body.jobs)) {
    stmts.push(env.DB.prepare("DELETE FROM public_jobs"));
    body.jobs.forEach((j) => {
      stmts.push(
        env.DB.prepare("INSERT INTO public_jobs (id, name, day, lv, req, updated_at) VALUES (?, ?, ?, ?, ?, ?)").bind(
          String(j.id),
          String(j.name || ""),
          +j.day || 0,
          +j.lv || 0,
          String(j.req || ""),
          now,
        ),
      );
    });
  }

  if (Array.isArray(body.codes)) {
    stmts.push(env.DB.prepare("DELETE FROM public_codes"));
    body.codes.forEach((c) => {
      stmts.push(
        env.DB.prepare("INSERT INTO public_codes (id, code, reward, exp, forced, updated_at) VALUES (?, ?, ?, ?, ?, ?)").bind(
          String(c.id),
          String(c.code || ""),
          String(c.reward || ""),
          String(c.exp || ""),
          c.forced ? 1 : 0,
          now,
        ),
      );
    });
  }

  if (body.tips && typeof body.tips === "object") {
    stmts.push(env.DB.prepare("DELETE FROM public_tips"));
    Object.keys(body.tips).forEach((d) => {
      stmts.push(
        env.DB.prepare("INSERT INTO public_tips (day, tip, updated_at) VALUES (?, ?, ?)").bind(+d, String(body.tips[d]), now),
      );
    });
  }

  stmts.push(
    env.DB.prepare(
      "INSERT INTO public_meta (key, value, updated_at) VALUES ('version', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
    ).bind(String(now), now),
  );

  await env.DB.batch(stmts);
  return jsonResponse(env, { ok: true, version: String(now) });
}

async function handlePrivateSync(env, request, syncId) {
  if (!/^[a-zA-Z0-9_-]{4,64}$/.test(syncId)) {
    return jsonResponse(env, { error: "Invalid sync ID" }, 400);
  }
  const rlKey = rateLimitKey(request, syncId);
  if (isRateLimited(rlKey)) {
    return jsonResponse(env, { error: "Too many failed attempts. Try again later." }, 429);
  }
  const pin = request.headers.get("X-Sync-Pin") || "";
  if (pin.length < 6) {
    return jsonResponse(env, { error: "PIN must be at least 6 characters" }, 400);
  }
  const pinHash = await sha256(syncId + ":" + pin);
  const existing = await env.DB.prepare("SELECT pin_hash, payload_json, updated_at FROM user_sync WHERE sync_id = ?")
    .bind(syncId)
    .first();

  if (request.method === "GET") {
    if (!existing) return jsonResponse(env, { error: "Not found" }, 404);
    if (existing.pin_hash !== pinHash) {
      recordPinFailure(rlKey);
      return jsonResponse(env, { error: "Invalid PIN" }, 403);
    }
    pinFailures.delete(rlKey);
    const payload = safeJsonParse(existing.payload_json, null);
    if (!payload) return jsonResponse(env, { error: "Corrupted stored payload" }, 500);
    return jsonResponse(env, { payload, updatedAt: existing.updated_at });
  }

  if (request.method === "PUT") {
    if (existing && existing.pin_hash !== pinHash) {
      recordPinFailure(rlKey);
      return jsonResponse(env, { error: "Invalid PIN" }, 403);
    }
    pinFailures.delete(rlKey);
    const rawBody = await request.text();
    if (rawBody.length > MAX_SYNC_BYTES) {
      return jsonResponse(env, { error: "Payload too large" }, 413);
    }
    const body = safeJsonParse(rawBody, null);
    if (!body || !body.payload || typeof body.payload !== "object") {
      return jsonResponse(env, { error: "Invalid payload" }, 400);
    }
    if (existing && !body.force && (body.expectedUpdatedAt == null || existing.updated_at > body.expectedUpdatedAt)) {
      return jsonResponse(
        env,
        { error: "Conflict", serverUpdatedAt: existing.updated_at, payload: safeJsonParse(existing.payload_json, null) },
        409,
      );
    }
    const now = Date.now();
    await env.DB.prepare(
      "INSERT INTO user_sync (sync_id, pin_hash, payload_json, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(sync_id) DO UPDATE SET payload_json = excluded.payload_json, updated_at = excluded.updated_at",
    )
      .bind(syncId, pinHash, JSON.stringify(body.payload), now)
      .run();
    return jsonResponse(env, { ok: true, updatedAt: now });
  }

  return jsonResponse(env, { error: "Method not allowed" }, 405);
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(env) });
    }
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === "/api/health" && request.method === "GET") {
      return jsonResponse(env, { ok: true, time: Date.now() });
    }
    if (path === "/api/public" && request.method === "GET") {
      return getPublicData(env, request);
    }
    if (path === "/api/public/seed" && request.method === "POST") {
      return seedPublicData(env, request);
    }
    const syncMatch = /^\/api\/sync\/([^/]+)$/.exec(path);
    if (syncMatch) {
      return handlePrivateSync(env, request, decodeURIComponent(syncMatch[1]));
    }
    return jsonResponse(env, { error: "Not found" }, 404);
  },
};
