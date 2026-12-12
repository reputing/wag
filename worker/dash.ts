// The dashboard's server side: sign in with Discord, list the servers a person manages, and read and
// save one server's settings. Settings are stored in D1 in the same JSON the bot reads.
import type { Env } from "./index";

const API = "https://discord.com/api/v10";
const DAY = 86_400_000;
const SESSION_DAYS = 7;

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "x-content-type-options": "nosniff", "cache-control": "no-store" };
const json = (body: unknown, status = 200, extra: Record<string, string> = {}) => new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...extra } });

function cookies(req: Request): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of (req.headers.get("cookie") ?? "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim()] = part.slice(i + 1).trim();
  }
  return out;
}

const cookie = (name: string, value: string, maxAge: number) => `${name}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
const rand = () => [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, "0")).join("");

interface DiscordGuild { id: string; name: string; icon: string | null; owner: boolean; permissions: string }
interface Session { user: { id: string; name: string; avatar: string | null }; guilds: DiscordGuild[] }

async function session(env: Env, req: Request): Promise<Session | null> {
  const id = cookies(req).pup_sess;
  if (!id || !/^[0-9a-f]{48}$/.test(id)) return null;
  const row = await env.DB.prepare("SELECT v, at FROM kv WHERE k = ?").bind(`sess:${id}`).first<{ v: string; at: number }>();
  if (!row || row.at < Date.now()) return null;
  return JSON.parse(row.v) as Session;
}

/** can this person change settings: owner, administrator or manage server */
function manages(g: DiscordGuild): boolean {
  if (g.owner) return true;
  const p = BigInt(g.permissions);
  return (p & 0x8n) !== 0n || (p & 0x20n) !== 0n;
}

async function bot<T>(env: Env, path: string): Promise<T | null> {
  const r = await fetch(`${API}${path}`, { headers: { authorization: `Bot ${env.DISCORD_BOT_TOKEN ?? ""}` } });
  return r.ok ? ((await r.json()) as T) : null;
}

async function botGuildIds(env: Env): Promise<Set<string>> {
  const list = (await bot<{ id: string }[]>(env, "/users/@me/guilds?limit=200")) ?? [];
  return new Set(list.map((g) => g.id));
}

async function names(env: Env, ids: string[]): Promise<Record<string, string>> {
  const uniq = [...new Set(ids)].slice(0, 40);
  const out: Record<string, string> = {};
  await Promise.all(
    uniq.map(async (id) => {
      const u = await bot<{ username: string; global_name?: string | null }>(env, `/users/${id}`);
      out[id] = u?.global_name || u?.username || id;
    }),
  );
  return out;
}

export async function dash(request: Request, env: Env, url: URL): Promise<Response> {
  const path = url.pathname;
  const origin = `${url.protocol}//${url.host}`;
  const clientId = (env.DISCORD_CLIENT_ID ?? "").trim();

  if (path === "/api/auth/login") {
    if (!clientId) return json({ error: "no_bot" }, 503);
    const state = rand();
    const q = new URLSearchParams({ client_id: clientId, redirect_uri: `${origin}/api/auth/callback`, response_type: "code", scope: "identify guilds", state, prompt: "none" });
    return new Response(null, { status: 302, headers: { location: `https://discord.com/oauth2/authorize?${q}`, "set-cookie": cookie("pup_state", state, 600), "cache-control": "no-store" } });
  }

  if (path === "/api/auth/callback") {
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    if (!code || !state || cookies(request).pup_state !== state) return new Response(null, { status: 302, headers: { location: "/dashboard?signin=failed" } });
    const tok = await fetch(`${API}/oauth2/token`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: clientId, client_secret: env.DISCORD_CLIENT_SECRET ?? "", grant_type: "authorization_code", code, redirect_uri: `${origin}/api/auth/callback` }),
    });
    if (!tok.ok) return new Response(null, { status: 302, headers: { location: "/dashboard?signin=failed" } });
    const { access_token } = (await tok.json()) as { access_token: string };
    const auth = { authorization: `Bearer ${access_token}` };
    const me = (await (await fetch(`${API}/users/@me`, { headers: auth })).json()) as { id: string; username: string; global_name?: string | null; avatar: string | null };
    const guilds = (await (await fetch(`${API}/users/@me/guilds`, { headers: auth })).json()) as DiscordGuild[];
    const sess: Session = { user: { id: me.id, name: me.global_name || me.username, avatar: me.avatar }, guilds: guilds.filter(manages) };
    const id = rand();
    const exp = Date.now() + SESSION_DAYS * DAY;
    await env.DB.prepare("INSERT INTO kv (k, v, at) VALUES (?1, ?2, ?3)").bind(`sess:${id}`, JSON.stringify(sess), exp).run();
    // old sessions are swept as people sign in
    await env.DB.prepare("DELETE FROM kv WHERE k LIKE 'sess:%' AND at < ?").bind(Date.now()).run();
    const headers = new Headers({ location: "/dashboard", "cache-control": "no-store" });
    headers.append("set-cookie", cookie("pup_sess", id, SESSION_DAYS * 86400));
    headers.append("set-cookie", cookie("pup_state", "", 0));
    return new Response(null, { status: 302, headers });
  }

  if (path === "/api/auth/logout") {
    const id = cookies(request).pup_sess;
    if (id && request.method === "POST") await env.DB.prepare("DELETE FROM kv WHERE k = ?").bind(`sess:${id}`).run();
    return json({ ok: true }, 200, { "set-cookie": cookie("pup_sess", "", 0) });
  }

  const sess = await session(env, request);

  if (path === "/api/me") {
    if (!sess) return json({ user: null, guilds: [], configured: Boolean(clientId) });
    const inBot = await botGuildIds(env);
    return json({
      user: sess.user,
      configured: true,
      guilds: sess.guilds.map((g) => ({ id: g.id, name: g.name, icon: g.icon, role: g.owner ? "owner" : (BigInt(g.permissions) & 0x8n) !== 0n ? "admin" : "manager", pup: inBot.has(g.id) })),
    });
  }

  const m = /^\/api\/guilds\/(\d{15,22})(?:\/(settings|cases|leaderboard))?$/.exec(path);
  if (!m) return json({ error: "not_found" }, 404);
  if (!sess) return json({ error: "signed_out" }, 401);
  const gid = m[1] as string;
  const part = m[2];
  const mine = sess.guilds.find((g) => g.id === gid);
  if (!mine) return json({ error: "forbidden" }, 403);

  if (!part) {
    const g = await bot<{ id: string; name: string; icon: string | null; approximate_member_count?: number; approximate_presence_count?: number; roles: { id: string; name: string; color: number; permissions: string }[] }>(env, `/guilds/${gid}?with_counts=true`);
    if (!g) return json({ error: "pup_not_here" }, 404);
    const ch = (await bot<{ id: string; name: string; type: number; parent_id: string | null }[]>(env, `/guilds/${gid}/channels`)) ?? [];
    const kind = (t: number) => (t === 4 ? "category" : t === 2 || t === 13 ? "voice" : "text");
    const row = await env.DB.prepare("SELECT json FROM guild_settings WHERE guild_id = ?").bind(gid).first<{ json: string }>();
    const saved = row ? (JSON.parse(row.json) as { general?: unknown; modules?: unknown }) : {};
    // what pup itself is allowed to do here: its roles' permissions added together
    const me = await bot<{ roles: string[] }>(env, `/guilds/${gid}/members/${clientId}`);
    let perms = 0n;
    for (const r of g.roles) if (r.id === gid || me?.roles.includes(r.id)) perms |= BigInt(r.permissions);
    const can = (bit: bigint) => (perms & 0x8n) !== 0n || (perms & bit) !== 0n;
    return json({
      botCan: { roles: can(0x10000000n), ban: can(0x4n) && can(0x2n), timeout: can(0x10000000000n), audit: can(0x80n), channels: can(0x10n), webhooks: can(0x20000000n), messages: can(0x2000n) },
      guild: { id: g.id, name: g.name, icon: g.icon, members: g.approximate_member_count ?? 0, online: g.approximate_presence_count ?? 0 },
      channels: ch.filter((c) => [0, 2, 4, 5, 13, 15].includes(c.type)).map((c) => ({ id: c.id, name: c.name, kind: kind(c.type), ...(c.parent_id ? { parent: c.parent_id } : {}) })),
      roles: g.roles.filter((r) => r.id !== gid).map((r) => ({ id: r.id, name: r.name, color: r.color ? `#${r.color.toString(16).padStart(6, "0")}` : "#9aa5b1", members: 0 })),
      settings: { general: saved.general ?? null, modules: saved.modules ?? null },
    });
  }

  if (part === "settings" && request.method === "PUT") {
    const body = (await request.json().catch(() => null)) as { general?: unknown; modules?: unknown } | null;
    if (!body || typeof body.general !== "object" || typeof body.modules !== "object" || JSON.stringify(body).length > 150_000) return json({ error: "bad_settings" }, 400);
    const row = await env.DB.prepare("SELECT json FROM guild_settings WHERE guild_id = ?").bind(gid).first<{ json: string }>();
    // the bot keeps its own small settings under "bits"; saving from the dashboard must not wipe them
    const cur = row ? (JSON.parse(row.json) as Record<string, unknown>) : {};
    const next = { ...cur, general: body.general, modules: body.modules };
    await env.DB.prepare("INSERT INTO guild_settings (guild_id, json, updated_at) VALUES (?1, ?2, ?3) ON CONFLICT(guild_id) DO UPDATE SET json = ?2, updated_at = ?3").bind(gid, JSON.stringify(next), Date.now()).run();
    return json({ ok: true });
  }

  if (part === "cases") {
    const { results } = await env.DB.prepare("SELECT n, kind, user_id, mod_id, reason, length, at FROM cases WHERE guild_id = ? AND kind != 'note' ORDER BY n DESC LIMIT 100").bind(gid).all<{ n: number; kind: string; user_id: string; mod_id: string; reason: string; length: string | null; at: number }>();
    const who = await names(env, results.flatMap((r) => [r.user_id, r.mod_id]));
    return json({ cases: results.map((r) => ({ n: r.n, kind: r.kind, member: { id: r.user_id, name: who[r.user_id] ?? r.user_id }, mod: { id: r.mod_id, name: who[r.mod_id] ?? r.mod_id }, reason: r.reason, length: r.length ?? undefined, at: r.at })) });
  }

  if (part === "leaderboard") {
    const { results } = await env.DB.prepare("SELECT user_id, xp FROM levels WHERE guild_id = ? AND xp > 0 ORDER BY xp DESC LIMIT 25").bind(gid).all<{ user_id: string; xp: number }>();
    const who = await names(env, results.map((r) => r.user_id));
    return json({ top: results.map((r) => ({ id: r.user_id, name: who[r.user_id] ?? r.user_id, xp: r.xp })) });
  }

  return json({ error: "not_found" }, 404);
}
