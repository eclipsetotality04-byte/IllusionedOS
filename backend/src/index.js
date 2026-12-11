const API_PREFIX = "/v1";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 365;
const MAX_BODY_BYTES = 12_000;
const MAX_ATTEMPTS_PER_MINUTE = 12;

const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
});

const nowSeconds = () => Math.floor(Date.now() / 1000);
const encoder = new TextEncoder();

function corsHeaders(origin, env) {
  const allowed = env.SITE_ORIGIN;
  if (origin && origin !== allowed) return null;
  return {
    "access-control-allow-origin": allowed,
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "Authorization, Content-Type, X-HIM-Admin-Key",
    "access-control-max-age": "86400",
    "vary": "Origin"
  };
}

async function readJson(request) {
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > MAX_BODY_BYTES) throw new Error("BODY_TOO_LARGE");
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) throw new Error("BODY_TOO_LARGE");
  return raw ? JSON.parse(raw) : {};
}

function randomToken(bytes = 32) {
  const data = crypto.getRandomValues(new Uint8Array(bytes));
  return Array.from(data, value => value.toString(16).padStart(2, "0")).join("");
}

async function sha256(value) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, "0")).join("");
}

function normalizeAnswer(value) {
  return String(value || "").toUpperCase().normalize("NFKD").replace(/[^A-Z0-9]/g, "");
}

async function answerDigest(value, env) {
  if (!env.ANSWER_PEPPER) throw new Error("ANSWER_VERIFICATION_NOT_CONFIGURED");
  const key = await crypto.subtle.importKey(
    "raw", encoder.encode(env.ANSWER_PEPPER), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const digest = await crypto.subtle.sign("HMAC", key, encoder.encode(normalizeAnswer(value)));
  return Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, "0")).join("");
}

function equalDigest(left, right) {
  if (typeof left !== "string" || typeof right !== "string" || left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return difference === 0;
}

async function getSession(request, env) {
  const authorization = request.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!token || token.length > 160) return null;
  const tokenHash = await sha256(token);
  const session = await env.DB.prepare(
    "SELECT * FROM sessions WHERE token_hash = ? AND expires_at > ?"
  ).bind(tokenHash, nowSeconds()).first();
  if (!session) return null;
  const nextExpiry = nowSeconds() + SESSION_TTL_SECONDS;
  await env.DB.prepare("UPDATE sessions SET updated_at = ?, expires_at = ? WHERE id = ?")
    .bind(nowSeconds(), nextExpiry, session.id).run();
  session.expires_at = nextExpiry;
  return session;
}

async function audit(env, sessionId, eventType, detail = "") {
  await env.DB.prepare(
    "INSERT INTO audit_events (session_id, event_type, detail, created_at) VALUES (?, ?, ?, ?)"
  ).bind(sessionId, eventType, String(detail).slice(0, 180), nowSeconds()).run();
}

function publicProgress(session) {
  return {
    stage3: {
      residualReads: Number(session.residual_read_count || 0),
      revisionReleased: Boolean(session.revision_released),
      resyncAccepted: Boolean(session.resync_accepted),
      reportOpened: Boolean(session.report_opened),
      reportVerified: Boolean(session.report_verified),
      adminOverride: Boolean(session.admin_stage3_override)
    },
    fragments: {
      solved: [1, 2, 3].map(index => Number(session.next_fragment || 1) > index),
      next: Math.min(3, Number(session.next_fragment || 1)),
      complete: Number(session.next_fragment || 1) > 3,
      adminOverride: Boolean(session.fragment_admin_override)
    },
    completedAt: session.completed_at || null
  };
}

async function requireAdmin(request, env) {
  const supplied = request.headers.get("x-him-admin-key") || "";
  if (!env.HIM_ADMIN_SECRET || supplied.length < 24) return false;
  return equalDigest(await sha256(env.HIM_ADMIN_SECRET), await sha256(supplied));
}

async function rateLimitAttempt(env, session) {
  const now = nowSeconds();
  const windowStart = Number(session.attempt_window_started_at || 0);
  const count = Number(session.attempt_count || 0);
  if (now - windowStart >= 60) {
    await env.DB.prepare("UPDATE sessions SET attempt_window_started_at = ?, attempt_count = 1 WHERE id = ?")
      .bind(now, session.id).run();
    return true;
  }
  if (count >= MAX_ATTEMPTS_PER_MINUTE) return false;
  await env.DB.prepare("UPDATE sessions SET attempt_count = attempt_count + 1 WHERE id = ?")
    .bind(session.id).run();
  return true;
}

async function handle(request, env) {
  if (!env.DB) return json({ error: "SERVICE_NOT_CONFIGURED" }, 503);
  const path = new URL(request.url).pathname;
  const method = request.method.toUpperCase();

  if (method === "POST" && path === API_PREFIX + "/session") {
    const token = randomToken();
    const id = randomToken(16);
    const now = nowSeconds();
    await env.DB.prepare(
      "INSERT INTO sessions (id, token_hash, created_at, updated_at, expires_at) VALUES (?, ?, ?, ?, ?)"
    ).bind(id, await sha256(token), now, now, now + SESSION_TTL_SECONDS).run();
    await audit(env, id, "SESSION_CREATED");
    const session = await env.DB.prepare("SELECT * FROM sessions WHERE id = ?").bind(id).first();
    return json({ token, progress: publicProgress(session) }, 201);
  }

  const authorization = request.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  const session = token && token.length <= 160
    ? await env.DB.prepare("SELECT * FROM sessions WHERE token_hash = ? AND expires_at > ?")
      .bind(await sha256(token), nowSeconds()).first()
    : null;
  if (!session) return json({ error: "SESSION_REQUIRED" }, 401);
  const now = nowSeconds();
  await env.DB.prepare("UPDATE sessions SET updated_at = ?, expires_at = ? WHERE id = ?")
    .bind(now, now + SESSION_TTL_SECONDS, session.id).run();

  if (method === "GET" && path === API_PREFIX + "/progress") {
    return json({ progress: publicProgress(session) });
  }
  if (method !== "POST") return json({ error: "NOT_FOUND" }, 404);

  let body;
  try {
    body = await readJson(request);
  } catch (error) {
    return json({ error: error.message === "BODY_TOO_LARGE" ? "REQUEST_TOO_LARGE" : "INVALID_JSON" }, 400);
  }

  if (path === API_PREFIX + "/stage3/residual-read") {
    const firstReadAt = Number(session.stage3_first_read_at || 0) || now;
    const readCount = Number(session.residual_read_count || 0) + 1;
    const revisionReleased = Boolean(session.revision_released) || (readCount >= 2 && now - firstReadAt >= 30);
    await env.DB.prepare(
      "UPDATE sessions SET stage3_first_read_at = ?, residual_read_count = ?, revision_released = ?, updated_at = ? WHERE id = ?"
    ).bind(firstReadAt, readCount, revisionReleased ? 1 : 0, now, session.id).run();
    await audit(env, session.id, "RESIDUAL_DOCUMENT_READ", "read=" + readCount);
    return json({ progress: { residualReads: readCount, revisionReleased } });
  }

  if (path === API_PREFIX + "/stage3/resync") {
    if (session.resync_accepted) return json({ accepted: true, alreadyAccepted: true });
    if (!session.revision_released || Number(session.residual_read_count) < 2) {
      return json({ error: "READ_BACK_INCOMPLETE" }, 409);
    }
    await env.DB.prepare("UPDATE sessions SET resync_accepted = 1, updated_at = ? WHERE id = ?")
      .bind(now, session.id).run();
    await audit(env, session.id, "ARCHIVE_RESYNC_ACCEPTED");
    return json({ accepted: true, reportAvailable: true });
  }

  if (path === API_PREFIX + "/stage3/report/open") {
    if (!session.resync_accepted) return json({ error: "REPORT_NOT_AVAILABLE" }, 409);
    const reportToken = "RPT-" + randomToken(16).toUpperCase();
    await env.DB.prepare(
      "UPDATE sessions SET report_opened = 1, report_token_hash = ?, updated_at = ? WHERE id = ?"
    ).bind(await sha256(reportToken), now, session.id).run();
    await audit(env, session.id, "RECOVERY_REPORT_OPENED");
    return json({ reportToken });
  }

  if (path === API_PREFIX + "/stage3/report/verify") {
    if (!session.resync_accepted || !session.report_opened || !session.report_token_hash) {
      return json({ error: "REPORT_NOT_READY" }, 409);
    }
    const suppliedHash = await sha256(String(body.token || "").trim().toUpperCase());
    if (!equalDigest(suppliedHash, session.report_token_hash)) {
      await audit(env, session.id, "RECOVERY_REPORT_REJECTED");
      return json({ error: "REPORT_TOKEN_REJECTED" }, 403);
    }
    await env.DB.prepare("UPDATE sessions SET report_verified = 1, updated_at = ? WHERE id = ?")
      .bind(now, session.id).run();
    await audit(env, session.id, "RECOVERY_REPORT_VERIFIED");
    return json({ accepted: true, manifestAvailable: true });
  }

  if (path === API_PREFIX + "/fragments/submit") {
    if (!session.report_verified) return json({ error: "STAGE3_REPORT_REQUIRED" }, 409);
    const fragment = Number(body.fragment);
    const answer = typeof body.answer === "string" ? body.answer : "";
    if (![1, 2, 3].includes(fragment) || !answer || answer.length > 2000) {
      return json({ error: "INVALID_SUBMISSION" }, 400);
    }
    if (!await rateLimitAttempt(env, session)) return json({ error: "TOO_MANY_ATTEMPTS" }, 429);
    const next = Number(session.next_fragment || 1);
    if (fragment !== next) return json({ error: "FRAGMENT_OUT_OF_ORDER", expected: next }, 409);
    const record = await env.DB.prepare(
      "SELECT answer_digest FROM fragment_answers WHERE fragment_index = ?"
    ).bind(fragment).first();
    if (!record?.answer_digest) return json({ error: "ANSWER_KEYS_NOT_CONFIGURED" }, 503);
    const submittedDigest = await answerDigest(answer, env);
    if (!equalDigest(submittedDigest, record.answer_digest)) {
      await audit(env, session.id, "FRAGMENT_REJECTED", "fragment=" + fragment);
      return json({ error: "NO_MATCH" }, 403);
    }
    const completed = fragment === 3;
    await env.DB.prepare(
      "UPDATE sessions SET next_fragment = ?, completed_at = ?, updated_at = ? WHERE id = ?"
    ).bind(fragment + 1, completed ? now : null, now, session.id).run();
    await audit(env, session.id, "FRAGMENT_ACCEPTED", "fragment=" + fragment);
    return json({ accepted: true, fragment, complete: completed, next: completed ? null : fragment + 1 });
  }

  if (path === API_PREFIX + "/stage3/admin-complete" || path === API_PREFIX + "/admin/complete-fragments") {
    if (!await requireAdmin(request, env)) return json({ error: "ADMIN_AUTH_REQUIRED" }, 403);
    if (path.endsWith("/admin-complete")) {
      await env.DB.prepare(
        "UPDATE sessions SET revision_released = 1, resync_accepted = 1, report_opened = 1, report_verified = 1, admin_stage3_override = 1, updated_at = ? WHERE id = ?"
      ).bind(now, session.id).run();
      await audit(env, session.id, "HIM_STAGE3_OVERRIDE", "server-authorized");
      return json({ accepted: true, stage3AdminOverride: true });
    }
    if (!session.report_verified) return json({ error: "STAGE3_REPORT_REQUIRED" }, 409);
    await env.DB.prepare(
      "UPDATE sessions SET next_fragment = 4, fragment_admin_override = 1, completed_at = ?, updated_at = ? WHERE id = ?"
    ).bind(now, now, session.id).run();
    await audit(env, session.id, "HIM_FRAGMENT_OVERRIDE", "three fragments bypassed by authenticated admin");
    return json({ accepted: true, complete: true, adminOverride: true });
  }

  return json({ error: "NOT_FOUND" }, 404);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("origin");
    const allowedHeaders = corsHeaders(origin, env);
    if (!allowedHeaders) return json({ error: "ORIGIN_NOT_ALLOWED" }, 403);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: allowedHeaders });
    try {
      const response = await handle(request, env);
      const headers = new Headers(response.headers);
      for (const [key, value] of Object.entries(allowedHeaders)) headers.set(key, value);
      return new Response(response.body, { status: response.status, headers });
    } catch (_error) {
      return json({ error: "INTERNAL_ERROR" }, 500, allowedHeaders);
    }
  }
};