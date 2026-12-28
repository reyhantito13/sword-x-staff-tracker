function corsHeaders(extra) {
  return Object.assign(
    {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, PUT, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Sync-Pin, If-None-Match",
      "Access-Control-Expose-Headers": "ETag",
    },
    extra || {},
  );
}

function jsonResponse(data, status, extraHeaders) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: corsHeaders(Object.assign({ "Content-Type": "application/json; charset=utf-8" }, extraHeaders)),
  });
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
    return new Response(null, { status: 304, headers: corsHeaders({ ETag: etag }) });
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
    tiers: r.tiers_json ? JSON.parse(r.tiers_json) : null,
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
    { version, plan, jobs: jobs.results || [], codes: codeList, tips: tipsMap },
    200,
    { ETag: etag, "Cache-Control": "public, max-age=300" },
  );
}

async function seedPublicData(env, request) {
  const auth = request.headers.get("Authorization") || "";
  if (!env.ADMIN_TOKEN || auth !== "Bearer " + env.ADMIN_TOKEN) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }
  const body = await request.json();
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
  return jsonResponse({ ok: true, version: String(now) });
}

async function handlePrivateSync(env, request, syncId) {
  if (!/^[a-zA-Z0-9_-]{4,64}$/.test(syncId)) {
    return jsonResponse({ error: "Invalid sync ID" }, 400);
  }
  const pin = request.headers.get("X-Sync-Pin") || "";
  if (pin.length < 4) {
    return jsonResponse({ error: "PIN must be at least 4 characters" }, 400);
  }
  const pinHash = await sha256(syncId + ":" + pin);
  const existing = await env.DB.prepare("SELECT pin_hash, payload_json, updated_at FROM user_sync WHERE sync_id = ?")
    .bind(syncId)
    .first();

  if (request.method === "GET") {
    if (!existing) return jsonResponse({ error: "Not found" }, 404);
    if (existing.pin_hash !== pinHash) return jsonResponse({ error: "Invalid PIN" }, 403);
    return jsonResponse({ payload: JSON.parse(existing.payload_json), updatedAt: existing.updated_at });
  }

  if (request.method === "PUT") {
    if (existing && existing.pin_hash !== pinHash) {
      return jsonResponse({ error: "Invalid PIN" }, 403);
    }
    const body = await request.json();
    if (!body || !body.payload || typeof body.payload !== "object") {
      return jsonResponse({ error: "Invalid payload" }, 400);
    }
    if (existing && !body.force && (body.expectedUpdatedAt == null || existing.updated_at > body.expectedUpdatedAt)) {
      return jsonResponse(
        { error: "Conflict", serverUpdatedAt: existing.updated_at, payload: JSON.parse(existing.payload_json) },
        409,
      );
    }
    const now = Date.now();
    await env.DB.prepare(
      "INSERT INTO user_sync (sync_id, pin_hash, payload_json, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(sync_id) DO UPDATE SET payload_json = excluded.payload_json, updated_at = excluded.updated_at",
    )
      .bind(syncId, pinHash, JSON.stringify(body.payload), now)
      .run();
    return jsonResponse({ ok: true, updatedAt: now });
  }

  return jsonResponse({ error: "Method not allowed" }, 405);
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === "/api/health" && request.method === "GET") {
      return jsonResponse({ ok: true, time: Date.now() });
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
    return jsonResponse({ error: "Not found" }, 404);
  },
};
