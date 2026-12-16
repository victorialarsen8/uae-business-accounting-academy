/**
 * Local-only stand-in for the data Worker. It keeps a SQLite file under /tmp
 * and seeds clearly fake learners for screenshots. It never talks to production.
 *
 * ADMIN_EMAILS and PREVIEW_PASSWORD come from the environment, not this file.
 */
import { createServer } from "node:http";
import { randomBytes, randomUUID, scryptSync } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const secret = process.env.ACADEMY_SERVICE_SECRET || "";
const admins = String(process.env.ADMIN_EMAILS || "")
  .split(",")
  .map((item) => item.trim().toLowerCase())
  .filter(Boolean);
const password = process.env.PREVIEW_PASSWORD || "";
if (!secret || !admins.length || password.length < 10) {
  console.error("Set ACADEMY_SERVICE_SECRET, ADMIN_EMAILS and PREVIEW_PASSWORD (10+ characters).");
  process.exit(1);
}

const db = new DatabaseSync("/tmp/admin-preview.sqlite");
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE,
    name TEXT,
    password_hash TEXT,
    created_at TEXT,
    last_active TEXT
  );
  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    token_hash TEXT,
    expires_at TEXT
  );
  CREATE TABLE IF NOT EXISTS progress (
    user_id TEXT PRIMARY KEY,
    data_json TEXT,
    updated_at TEXT,
    imported INTEGER
  );
  CREATE TABLE IF NOT EXISTS login_events (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    at TEXT
  );
  CREATE TABLE IF NOT EXISTS guest_events (
    id TEXT PRIMARY KEY,
    guest_id TEXT,
    kind TEXT,
    at TEXT
  );
  CREATE TABLE IF NOT EXISTS auth_attempts (
    bucket TEXT,
    at TEXT
  );
  CREATE TABLE IF NOT EXISTS tutor_usage (
    day TEXT,
    subject TEXT,
    count INTEGER,
    PRIMARY KEY (day, subject)
  );
`);

function hashPassword(value) {
  const salt = randomBytes(16);
  const hash = scryptSync(value, salt, 32, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`;
}

function lessonIds() {
  const dir = join(process.cwd(), "content/curriculum");
  const ids = [];
  for (const file of ["lessons-a.ts", "lessons-b.ts", "lessons-c.ts", "lessons-d.ts"]) {
    const text = readFileSync(join(dir, file), "utf8");
    for (const match of text.matchAll(/id: "(m\d{2}-[^"]+)"/g)) ids.push(match[1]);
  }
  return ids;
}

function seed() {
  const count = db.prepare("SELECT COUNT(*) AS n FROM users").get().n;
  if (count > 0) return;
  const ids = lessonIds();
  const stored = hashPassword(password);
  const people = [
    { email: admins[0], name: "Victoria Larsen", done: 2, questions: 1, joined: "2026-12-01T06:00:00.000Z", active: "2026-12-16T08:00:00.000Z" },
    { email: "amina.example@example.com", name: "Amina Example", done: 8, questions: 4, joined: "2026-12-12T07:00:00.000Z", active: "2026-12-16T07:30:00.000Z" },
    { email: "omar.sample@example.com", name: "Omar Sample", done: ids.length, questions: 11, joined: "2026-11-20T07:00:00.000Z", active: "2026-12-15T18:00:00.000Z" },
    { email: "lina.demo@example.com", name: "Lina Demo", done: 18, questions: 2, joined: "2026-12-02T07:00:00.000Z", active: "2026-12-14T12:00:00.000Z" },
    { email: "yusuf.practice@example.com", name: "Yusuf Practice", done: 1, questions: 0, joined: "2026-12-16T05:00:00.000Z", active: "2026-12-16T05:20:00.000Z" },
    { email: "noor.learner@example.com", name: "Noor Learner", done: 3, questions: 1, joined: "2026-12-08T09:00:00.000Z", active: "2026-12-11T09:00:00.000Z" },
  ];
  const insertUser = db.prepare("INSERT INTO users (id, email, name, password_hash, created_at, last_active) VALUES (?, ?, ?, ?, ?, ?)");
  const insertProgress = db.prepare("INSERT INTO progress (user_id, data_json, updated_at, imported) VALUES (?, ?, ?, 1)");
  const insertLogin = db.prepare("INSERT INTO login_events (id, user_id, at) VALUES (?, ?, ?)");
  const insertUsage = db.prepare("INSERT INTO tutor_usage (day, subject, count) VALUES (?, ?, ?)");
  for (const person of people) {
    const id = randomUUID();
    insertUser.run(id, person.email, person.name, stored, person.joined, person.active);
    const completed = {};
    ids.slice(0, person.done).forEach((lessonId, index) => {
      completed[lessonId] = person.joined;
      if (index === 0) completed[lessonId] = person.joined;
    });
    insertProgress.run(id, JSON.stringify({ version: 1, completedLessons: completed, quizResults: {} }), person.active);
    insertLogin.run(randomUUID(), id, person.active);
    if (person.questions) insertUsage.run("2026-12-16", id, person.questions);
  }
  const days = ["2026-11-20", "2026-11-28", "2026-12-02", "2026-12-05", "2026-12-08", "2026-12-11", "2026-12-14", "2026-12-15", "2026-12-16"];
  const userIds = db.prepare("SELECT id FROM users").all().map((row) => row.id);
  days.forEach((day, index) => {
    insertLogin.run(randomUUID(), userIds[index % userIds.length], `${day}T08:00:00.000Z`);
  });
  db.prepare("INSERT INTO guest_events (id, guest_id, kind, at) VALUES (?, ?, ?, ?)").run(randomUUID(), "11111111-1111-4111-8111-111111111111", "visit", "2026-12-16T04:00:00.000Z");
  db.prepare("INSERT INTO guest_events (id, guest_id, kind, at) VALUES (?, ?, ?, ?)").run(randomUUID(), "11111111-1111-4111-8111-111111111111", "lesson", "2026-12-16T04:05:00.000Z");
  db.prepare("INSERT INTO guest_events (id, guest_id, kind, at) VALUES (?, ?, ?, ?)").run(randomUUID(), "22222222-2222-4222-8222-222222222222", "visit", "2026-12-13T04:00:00.000Z");
  console.log(`Seeded ${people.length} local preview accounts. Lesson ids found: ${ids.length}.`);
}

seed();

function sameSecret(got, expected) {
  if (!expected || got.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) diff |= got.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

function isAdmin(email) {
  const got = String(email || "").trim().toLowerCase();
  return admins.some((item) => sameSecret(got, item));
}

const server = createServer(async (request, response) => {
  const header = request.headers.authorization || "";
  const got = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!sameSecret(got, secret)) {
    response.writeHead(401).end(JSON.stringify({ ok: false }));
    return;
  }
  const body = JSON.parse(await new Promise((resolve) => {
    const chunks = [];
    request.on("data", (chunk) => chunks.push(chunk));
    request.on("end", () => resolve(Buffer.concat(chunks).toString() || "{}"));
  }));
  const send = (payload, status = 200) => {
    response.writeHead(status, { "content-type": "application/json" });
    response.end(JSON.stringify(payload));
  };
  if (body.op === "findUserByEmail") {
    const user = db.prepare("SELECT id, email, name, password_hash AS passwordHash, created_at AS createdAt FROM users WHERE email = ?").get(body.email);
    send({ ok: true, user: user ?? null });
    return;
  }
  if (body.op === "createSession") {
    db.prepare("INSERT INTO sessions (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)").run(body.id, body.userId, body.tokenHash, body.expiresAt);
    send({ ok: true });
    return;
  }
  if (body.op === "findSession") {
    const session = db.prepare(
      "SELECT sessions.id AS id, sessions.expires_at AS expiresAt, users.id AS userId, users.email AS email, users.name AS name FROM sessions JOIN users ON users.id = sessions.user_id WHERE sessions.token_hash = ?",
    ).get(body.tokenHash);
    send({ ok: true, session: session ?? null });
    return;
  }
  if (body.op === "deleteSession") {
    db.prepare("DELETE FROM sessions WHERE id = ?").run(body.id);
    send({ ok: true });
    return;
  }
  if (body.op === "recordLogin" || body.op === "touchActive") {
    if (body.op === "recordLogin") db.prepare("INSERT INTO login_events (id, user_id, at) VALUES (?, ?, ?)").run(body.id, body.userId, body.at);
    db.prepare("UPDATE users SET last_active = ? WHERE id = ?").run(body.at, body.userId);
    send({ ok: true });
    return;
  }
  if (body.op === "getProgress") {
    const progress = db.prepare("SELECT data_json AS dataJson, imported, updated_at AS updatedAt FROM progress WHERE user_id = ?").get(body.userId);
    send({ ok: true, progress: progress ?? null });
    return;
  }
  if (body.op === "saveProgress") {
    db.prepare("INSERT INTO progress (user_id, data_json, updated_at, imported) VALUES (?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET data_json = excluded.data_json, updated_at = excluded.updated_at").run(body.userId, body.dataJson, body.updatedAt, body.imported ? 1 : 0);
    send({ ok: true });
    return;
  }
  if (body.op === "addAttempt") {
    db.prepare("INSERT INTO auth_attempts (bucket, at) VALUES (?, ?)").run(body.bucket, body.at);
    send({ ok: true });
    return;
  }
  if (body.op === "listAttempts") {
    const rows = db.prepare("SELECT at FROM auth_attempts WHERE bucket = ? AND at >= ?").all(body.bucket, body.since);
    send({ ok: true, stamps: rows.map((row) => row.at) });
    return;
  }
  if (body.op === "recordGuest") {
    db.prepare("INSERT INTO guest_events (id, guest_id, kind, at) VALUES (?, ?, ?, ?)").run(body.id, body.guestId, body.kind, body.at);
    send({ ok: true });
    return;
  }
  if (body.op === "adminReport") {
    if (!isAdmin(body.email)) {
      send({ ok: false }, 404);
      return;
    }
    send({
      ok: true,
      users: db.prepare("SELECT id, email, name, created_at AS createdAt, last_active AS lastActive FROM users").all(),
      progress: db.prepare("SELECT user_id AS userId, data_json AS dataJson FROM progress").all(),
      logins: db.prepare("SELECT user_id AS userId, at FROM login_events").all(),
      usage: db.prepare("SELECT subject AS userId, count AS questions FROM tutor_usage").all(),
      guests: db.prepare("SELECT guest_id AS guestId, kind, at FROM guest_events").all(),
    });
    return;
  }
  send({ ok: false, error: "unknown" }, 400);
});

server.listen(8787, "127.0.0.1", () => {
  console.log("Local admin preview listening on 127.0.0.1:8787");
});
