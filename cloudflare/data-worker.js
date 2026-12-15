function authorized(request, secret) {
  const header = request.headers.get("authorization") || "";
  const got = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!secret || got.length !== secret.length) return false;
  let diff = 0;
  for (let i = 0; i < secret.length; i += 1) diff |= got.charCodeAt(i) ^ secret.charCodeAt(i);
  return diff === 0;
}

function json(body, status = 200) {
  return Response.json(body, { status });
}

async function audioBytes(audio) {
  if (!audio) return null;
  if (audio instanceof Uint8Array) return audio;
  if (audio instanceof ArrayBuffer) return new Uint8Array(audio);
  if (typeof audio.getReader === "function") {
    const reader = audio.getReader();
    const chunks = [];
    let total = 0;
    while (true) {
      const step = await reader.read();
      if (step.done) break;
      chunks.push(step.value);
      total += step.value.byteLength;
    }
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return bytes;
  }
  if (typeof audio.arrayBuffer === "function") return new Uint8Array(await audio.arrayBuffer());
  const encoded = audio.audio || audio.result;
  if (typeof encoded === "string") {
    const binary = atob(encoded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }
  return null;
}

export default {
  async fetch(request, env) {
    if (request.method !== "POST") return json({ ok: false }, 405);
    if (!authorized(request, env.ACADEMY_SERVICE_SECRET)) return json({ ok: false }, 401);
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ ok: false }, 400);
    }
    const op = body.op;
    try {
      if (op === "createUser") {
        await env.DB.prepare("INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)").bind(body.id, body.email, body.name, body.passwordHash, body.createdAt).run();
        return json({ ok: true });
      }
      if (op === "findUserByEmail") {
        const row = await env.DB.prepare("SELECT id, email, name, password_hash AS passwordHash, created_at AS createdAt FROM users WHERE email = ?").bind(body.email).first();
        return json({ ok: true, user: row ?? null });
      }
      if (op === "findUserById") {
        const row = await env.DB.prepare("SELECT id, email, name, created_at AS createdAt FROM users WHERE id = ?").bind(body.id).first();
        return json({ ok: true, user: row ?? null });
      }
      if (op === "updateUserName") {
        await env.DB.prepare("UPDATE users SET name = ? WHERE id = ?").bind(body.name, body.id).run();
        return json({ ok: true });
      }
      if (op === "deleteUser") {
        await env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(body.id).run();
        await env.DB.prepare("DELETE FROM progress WHERE user_id = ?").bind(body.id).run();
        await env.DB.prepare("DELETE FROM users WHERE id = ?").bind(body.id).run();
        return json({ ok: true });
      }
      if (op === "createSession") {
        await env.DB.prepare("INSERT INTO sessions (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)").bind(body.id, body.userId, body.tokenHash, body.expiresAt).run();
        return json({ ok: true });
      }
      if (op === "findSession") {
        const row = await env.DB.prepare(
          "SELECT sessions.id AS id, sessions.expires_at AS expiresAt, users.id AS userId, users.email AS email, users.name AS name FROM sessions JOIN users ON users.id = sessions.user_id WHERE sessions.token_hash = ?",
        ).bind(body.tokenHash).first();
        return json({ ok: true, session: row ?? null });
      }
      if (op === "deleteSession") {
        await env.DB.prepare("DELETE FROM sessions WHERE id = ?").bind(body.id).run();
        return json({ ok: true });
      }
      if (op === "getProgress") {
        const row = await env.DB.prepare("SELECT data_json AS dataJson, imported, updated_at AS updatedAt FROM progress WHERE user_id = ?").bind(body.userId).first();
        return json({ ok: true, progress: row ?? null });
      }
      if (op === "saveProgress") {
        await env.DB.prepare(
          "INSERT INTO progress (user_id, data_json, updated_at, imported) VALUES (?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET data_json = excluded.data_json, updated_at = excluded.updated_at, imported = excluded.imported",
        ).bind(body.userId, body.dataJson, body.updatedAt, body.imported ? 1 : 0).run();
        return json({ ok: true });
      }
      if (op === "addAttempt") {
        await env.DB.prepare("INSERT INTO auth_attempts (bucket, at) VALUES (?, ?)").bind(body.bucket, body.at).run();
        return json({ ok: true });
      }
      if (op === "listAttempts") {
        const rows = await env.DB.prepare("SELECT at FROM auth_attempts WHERE bucket = ? AND at >= ?").bind(body.bucket, body.since).all();
        return json({ ok: true, stamps: (rows.results ?? []).map((row) => row.at) });
      }
      if (op === "getUsage") {
        const personal = await env.DB.prepare("SELECT count FROM tutor_usage WHERE day = ? AND subject = ?").bind(body.day, body.subject).first();
        const global = await env.DB.prepare("SELECT count FROM tutor_usage WHERE day = ? AND subject = ?").bind(body.day, "__global__").first();
        return json({ ok: true, personal: personal?.count ?? 0, global: global?.count ?? 0 });
      }
      if (op === "complete") {
        const model = String(body.model || "@cf/meta/llama-3.1-8b-instruct-fast");
        const result = await env.AI.run(model, {
          messages: [
            { role: "system", content: String(body.system || "").slice(0, 12000) },
            { role: "user", content: String(body.user || "").slice(0, 4000) },
          ],
        });
        const text = typeof result === "string" ? result : (result && (result.response || result.text)) || "";
        return json({ ok: true, text: String(text).slice(0, 8000) });
      }
      if (op === "speak") {
        const text = String(body.text || "").slice(0, 500);
        if (!text) return json({ ok: false, error: "empty" }, 400);
        const voice = String(body.model || "@cf/myshell-ai/melotts");
        const audio = await env.AI.run(voice, { prompt: text, lang: "en", text });
        const bytes = await audioBytes(audio);
        if (!bytes || !bytes.length) return json({ ok: false, error: "audio" }, 502);
        return new Response(bytes, { headers: { "content-type": "audio/mpeg", "cache-control": "no-store" } });
      }
      if (op === "bumpUsage") {
        await env.DB.prepare(
          "INSERT INTO tutor_usage (day, subject, count) VALUES (?, ?, 1) ON CONFLICT(day, subject) DO UPDATE SET count = count + 1",
        ).bind(body.day, body.subject).run();
        await env.DB.prepare(
          "INSERT INTO tutor_usage (day, subject, count) VALUES (?, '__global__', 1) ON CONFLICT(day, subject) DO UPDATE SET count = count + 1",
        ).bind(body.day).run();
        const personal = await env.DB.prepare("SELECT count FROM tutor_usage WHERE day = ? AND subject = ?").bind(body.day, body.subject).first();
        const global = await env.DB.prepare("SELECT count FROM tutor_usage WHERE day = ? AND subject = '__global__'").bind(body.day).first();
        return json({ ok: true, personal: personal?.count ?? 1, global: global?.count ?? 1 });
      }
      return json({ ok: false, error: "unknown" }, 400);
    } catch (error) {
      const message = String(error && error.message ? error.message : error);
      if (message.includes("UNIQUE")) return json({ ok: false, error: "exists" }, 409);
      return json({ ok: false, error: message.slice(0, 300) }, 500);
    }
  },
};
