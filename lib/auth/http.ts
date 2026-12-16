import { createHash, randomBytes, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { hashPassword, passwordAcceptable, verifyPassword } from "@/lib/auth/password";
import { rateDecision, SIGN_IN_LIMIT, SIGN_UP_LIMIT } from "@/lib/auth/rate";
import { rpc, dataConfigured } from "@/lib/data/rpc";

export const SESSION_COOKIE = "uaa_session";
const THIRTY_DAYS = 60 * 60 * 24 * 30;

export interface PublicUser {
  id: string;
  email: string;
  name: string;
}

interface StoredUser extends PublicUser {
  passwordHash: string;
}

function tokenHash(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return (forwarded || "local").slice(0, 80);
}

export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

async function attempts(bucket: string, since: string): Promise<number[]> {
  const result = await rpc<{ stamps?: string[] }>("listAttempts", { bucket, since });
  return (result?.stamps ?? []).map((stamp) => Date.parse(stamp)).filter((stamp) => Number.isFinite(stamp));
}

export async function limited(bucket: string, windowMs: number, max: number): Promise<{ allowed: boolean; retryAfterMs: number }> {
  const now = Date.now();
  const stamps = await attempts(bucket, new Date(now - windowMs).toISOString());
  return rateDecision(stamps, now, windowMs, max);
}

export async function recordAttempt(bucket: string): Promise<void> {
  await rpc("addAttempt", { bucket, at: new Date().toISOString() });
}

export async function readSession(): Promise<PublicUser | null> {
  if (!dataConfigured()) return null;
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const result = await rpc<{ session: { id: string; expiresAt: string; userId: string; email: string; name: string } | null }>("findSession", { tokenHash: tokenHash(token) });
  const session = result?.session;
  if (!session) return null;
  if (Date.parse(session.expiresAt) < Date.now()) {
    await rpc("deleteSession", { id: session.id });
    return null;
  }
  return { id: session.userId, email: session.email, name: session.name };
}

async function setSessionCookie(token: string, request: Request): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: new URL(request.url).protocol === "https:",
    path: "/",
    maxAge: THIRTY_DAYS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", { httpOnly: true, sameSite: "lax", secure: true, path: "/", maxAge: 0 });
}

export async function openSession(userId: string, request: Request): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + THIRTY_DAYS * 1000).toISOString();
  await rpc("createSession", { id: randomUUID(), userId, tokenHash: tokenHash(token), expiresAt: expires });
  await setSessionCookie(token, request);
}

export async function signUp(input: { email: string; name: string; password: string }, request: Request): Promise<{ ok: true; user: PublicUser } | { ok: false; message: string; status: number }> {
  if (!dataConfigured()) return { ok: false, status: 200, message: "Accounts are not connected on this server yet. You can keep learning on this device." };
  if (!sameOrigin(request)) return { ok: false, status: 403, message: "Sign-up has to come from this site." };
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim().slice(0, 80);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, status: 400, message: "Enter a real email address." };
  if (!name) return { ok: false, status: 400, message: "Enter the name you want on the account." };
  if (!passwordAcceptable(input.password)) return { ok: false, status: 400, message: "Use a password of at least 10 characters." };
  const gate = await limited(`signup:${clientKey(request)}`, SIGN_UP_LIMIT.windowMs, SIGN_UP_LIMIT.max);
  if (!gate.allowed) return { ok: false, status: 429, message: "Too many new accounts from this network. Wait and try again." };
  await recordAttempt(`signup:${clientKey(request)}`);
  const user = { id: randomUUID(), email, name };
  const created = await rpc<{ ok: boolean; error?: string }>("createUser", { ...user, passwordHash: hashPassword(input.password), createdAt: new Date().toISOString() });
  if (!created) return { ok: false, status: 200, message: "Accounts are not connected on this server yet. You can keep learning on this device." };
  if (!created.ok) return { ok: false, status: 409, message: "That email already has an account. Sign in instead." };
  await openSession(user.id, request);
  await rpc("recordLogin", { id: randomUUID(), userId: user.id, at: new Date().toISOString() });
  return { ok: true, user };
}

export async function signIn(input: { email: string; password: string }, request: Request): Promise<{ ok: true; user: PublicUser } | { ok: false; message: string; status: number }> {
  if (!dataConfigured()) return { ok: false, status: 200, message: "Accounts are not connected on this server yet. You can keep learning on this device." };
  if (!sameOrigin(request)) return { ok: false, status: 403, message: "Sign-in has to come from this site." };
  const email = input.email.trim().toLowerCase();
  const bucket = `signin:${clientKey(request)}:${email}`;
  const gate = await limited(bucket, SIGN_IN_LIMIT.windowMs, SIGN_IN_LIMIT.max);
  if (!gate.allowed) return { ok: false, status: 429, message: "Too many sign-in attempts. Wait a few minutes." };
  await recordAttempt(bucket);
  const found = await rpc<{ user: StoredUser | null }>("findUserByEmail", { email });
  const user = found?.user;
  if (!user || !verifyPassword(input.password, user.passwordHash)) {
    return { ok: false, status: 401, message: "That email and password did not match." };
  }
  await openSession(user.id, request);
  await rpc("recordLogin", { id: randomUUID(), userId: user.id, at: new Date().toISOString() });
  return { ok: true, user: { id: user.id, email: user.email, name: user.name } };
}

export async function signOut(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token && dataConfigured()) {
    const result = await rpc<{ session: { id: string } | null }>("findSession", { tokenHash: tokenHash(token) });
    if (result?.session) await rpc("deleteSession", { id: result.session.id });
  }
  await clearSessionCookie();
}
