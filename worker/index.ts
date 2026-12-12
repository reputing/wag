// The only server code on wag.moe. Static files are answered by Cloudflare
// before this runs (see "run_worker_first" in wrangler.jsonc), so this file
// only sees /api/*, /invite and /support.
//
// Everything the site needs to know about the bot comes from here, never from
// the bundle, so going live is a settings change and not a rebuild: set
// DISCORD_CLIENT_ID and every "fetch pup" button on the site becomes the real
// invite within a minute.

import { Container, getContainer } from "@cloudflare/containers";
import { dash } from "./dash";

/** The always-on bot. A container that stays up and holds pup's connection to Discord.
 *  It reaches its data through this Worker's /internal routes, never through the database directly. */
export class PupBot extends Container<Env> {
  defaultPort = 8080;
  sleepAfter = "24h";
  enableInternet = true;
  constructor(ctx: DurableObjectState<{}>, env: Env) {
    super(ctx, env);
    this.envVars = {
      DISCORD_BOT_TOKEN: env.DISCORD_BOT_TOKEN ?? "",
      BOT_INTERNAL_KEY: env.BOT_INTERNAL_KEY ?? "",
      API_BASE: "https://wag.moe",
      BOT_PREFIX: env.BOT_PREFIX ?? ",",
      DISCORD_CLIENT_ID: env.DISCORD_CLIENT_ID ?? "",
      LASTFM_API_KEY: env.LASTFM_API_KEY ?? "",
    };
  }
}

export interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  BOT: DurableObjectNamespace<PupBot>;
  /** secrets, set with `wrangler secret put` */
  DISCORD_BOT_TOKEN?: string;
  DISCORD_CLIENT_SECRET?: string;
  /** last.fm api key for the music commands; they say "not connected" without it */
  LASTFM_API_KEY?: string;
  /** shared with the bot container so only it can call /internal */
  BOT_INTERNAL_KEY?: string;
  /** the bot's application id; empty until the bot exists */
  DISCORD_CLIENT_ID?: string;
  /** permission integer for the invite, 8 is Administrator */
  DISCORD_PERMISSIONS?: string;
  /** a discord.gg invite to the support server; empty until it exists */
  SUPPORT_INVITE?: string;
  /** the text command prefix the demos show */
  BOT_PREFIX?: string;
  /** set with `wrangler secret put STRIPE_SECRET_KEY` once checkout is decided */
  STRIPE_SECRET_KEY?: string;
}

const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "x-content-type-options": "nosniff",
} as const;

function json(body: unknown, init: { status?: number; cache?: string } = {}): Response {
  return new Response(JSON.stringify(body), {
    status: init.status ?? 200,
    headers: { ...JSON_HEADERS, "cache-control": init.cache ?? "no-store" },
  });
}

/** The OAuth link that adds the bot to a server. null while there is no bot. */
function inviteUrl(env: Env): string | null {
  const id = (env.DISCORD_CLIENT_ID ?? "").trim();
  // an application id is a snowflake: digits only. Anything else is a typo, not an invite.
  if (!/^\d{15,22}$/.test(id)) return null;
  const perms = /^\d{1,19}$/.test((env.DISCORD_PERMISSIONS ?? "").trim()) ? (env.DISCORD_PERMISSIONS ?? "").trim() : "8";
  const q = new URLSearchParams({
    client_id: id,
    permissions: perms,
    scope: "bot applications.commands",
  });
  return `https://discord.com/oauth2/authorize?${q.toString()}`;
}

function supportUrl(env: Env): string | null {
  const raw = (env.SUPPORT_INVITE ?? "").trim();
  if (!raw) return null;
  try {
    const u = new URL(raw);
    const ok = u.protocol === "https:" && (u.hostname === "discord.gg" || u.hostname === "discord.com");
    return ok ? u.toString() : null;
  } catch {
    return null;
  }
}

function prefix(env: Env): string {
  const p = (env.BOT_PREFIX ?? ",").trim();
  return p && p.length <= 3 ? p : ",";
}

/** constant time compare, so the key cannot be guessed by timing */
function sameKey(a: string, b: string): boolean {
  if (!a || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/** what the bot container calls: settings, cases and a small key value store, all in D1 */
async function internal(request: Request, env: Env, url: URL): Promise<Response> {
  if (!sameKey(request.headers.get("x-pup-key") ?? "", env.BOT_INTERNAL_KEY ?? "")) {
    return json({ error: "unauthorized" }, { status: 401 });
  }
  const parts = url.pathname.split("/").filter(Boolean).slice(1); // drop "internal"
  const [area, id] = parts;
  const m = request.method;

  // wakes the bot container now instead of waiting for the five minute cron
  if (area === "start" && m === "POST") {
    try {
      await getContainer(env.BOT).startAndWaitForPorts();
      return json({ ok: true });
    } catch (e) {
      return json({ error: "start_failed", message: String(e) }, { status: 500 });
    }
  }

  if (area === "settings" && id) {
    if (m === "GET") {
      const row = await env.DB.prepare("SELECT json FROM guild_settings WHERE guild_id = ?").bind(id).first<{ json: string }>();
      return json({ settings: row ? JSON.parse(row.json) : null });
    }
    if (m === "PUT") {
      const body = await request.text();
      if (body.length > 200_000) return json({ error: "too_big" }, { status: 413 });
      JSON.parse(body);
      await env.DB.prepare("INSERT INTO guild_settings (guild_id, json, updated_at) VALUES (?1, ?2, ?3) ON CONFLICT(guild_id) DO UPDATE SET json = ?2, updated_at = ?3")
        .bind(id, body, Date.now())
        .run();
      return json({ ok: true });
    }
  }

  if (area === "cases") {
    if (m === "POST") {
      const c = (await request.json()) as { guild: string; kind: string; user: string; mod: string; reason?: string; length?: string };
      const row = await env.DB.prepare("SELECT COALESCE(MAX(n), 0) + 1 AS n FROM cases WHERE guild_id = ?").bind(c.guild).first<{ n: number }>();
      const n = row?.n ?? 1;
      await env.DB.prepare("INSERT INTO cases (guild_id, n, kind, user_id, mod_id, reason, length, at) VALUES (?,?,?,?,?,?,?,?)")
        .bind(c.guild, n, c.kind, c.user, c.mod, (c.reason ?? "").slice(0, 500), c.length ?? null, Date.now())
        .run();
      return json({ n });
    }
    if (m === "GET" && id) {
      const user = url.searchParams.get("user");
      const n = url.searchParams.get("n");
      const q = n
        ? env.DB.prepare("SELECT * FROM cases WHERE guild_id = ? AND n = ?").bind(id, Number(n))
        : user
          ? env.DB.prepare("SELECT * FROM cases WHERE guild_id = ? AND user_id = ? ORDER BY n DESC LIMIT 25").bind(id, user)
          : env.DB.prepare("SELECT * FROM cases WHERE guild_id = ? ORDER BY n DESC LIMIT 25").bind(id);
      const { results } = await q.all();
      return json({ cases: results });
    }
  }

  if (area === "xp") {
    if (m === "POST") {
      const b = (await request.json()) as { guild: string; user: string; add?: number; set?: number; voice?: boolean };
      const col = b.voice ? "voice" : "xp";
      if (typeof b.set === "number") {
        await env.DB.prepare(`INSERT INTO levels (guild_id, user_id, ${col}) VALUES (?1, ?2, ?3) ON CONFLICT(guild_id, user_id) DO UPDATE SET ${col} = ?3`).bind(b.guild, b.user, Math.max(0, b.set)).run();
        return json({ value: Math.max(0, b.set) });
      }
      const add = Math.trunc(b.add ?? 0);
      const row = await env.DB.prepare(`INSERT INTO levels (guild_id, user_id, ${col}) VALUES (?1, ?2, ?3) ON CONFLICT(guild_id, user_id) DO UPDATE SET ${col} = ${col} + ?3 RETURNING ${col} AS v`).bind(b.guild, b.user, add).first<{ v: number }>();
      return json({ value: row?.v ?? 0 });
    }
    if (m === "GET" && id) {
      const user = url.searchParams.get("user");
      const col = url.searchParams.get("kind") === "voice" ? "voice" : "xp";
      if (user) {
        const me = await env.DB.prepare(`SELECT ${col} AS v FROM levels WHERE guild_id = ? AND user_id = ?`).bind(id, user).first<{ v: number }>();
        const v = me?.v ?? 0;
        const rank = await env.DB.prepare(`SELECT COUNT(*) + 1 AS r FROM levels WHERE guild_id = ? AND ${col} > ?`).bind(id, v).first<{ r: number }>();
        return json({ value: v, rank: rank?.r ?? 1 });
      }
      const { results } = await env.DB.prepare(`SELECT user_id, ${col} AS v FROM levels WHERE guild_id = ? AND ${col} > 0 ORDER BY ${col} DESC LIMIT 10`).bind(id).all();
      return json({ top: results });
    }
    if (m === "DELETE" && id) {
      const user = url.searchParams.get("user");
      if (user) await env.DB.prepare("DELETE FROM levels WHERE guild_id = ? AND user_id = ?").bind(id, user).run();
      else await env.DB.prepare("DELETE FROM levels WHERE guild_id = ?").bind(id).run();
      return json({ ok: true });
    }
  }

  if (area === "kv") {
    if (m === "GET" && !id) {
      const prefix = url.searchParams.get("prefix") ?? "";
      const before = Number(url.searchParams.get("before") ?? "9e15");
      const { results } = await env.DB.prepare("SELECT k, v, at FROM kv WHERE k LIKE ? AND at <= ? ORDER BY at LIMIT 100")
        .bind(`${prefix.replace(/[%_]/g, "")}%`, before)
        .all();
      return json({ items: results });
    }
    const key = decodeURIComponent(url.pathname.split("/").slice(3).join("/"));
    if (key && m === "GET") {
      const row = await env.DB.prepare("SELECT v FROM kv WHERE k = ?").bind(key).first<{ v: string }>();
      return json({ value: row?.v ?? null });
    }
    if (key && m === "PUT") {
      const b = (await request.json()) as { value: string; at?: number };
      await env.DB.prepare("INSERT INTO kv (k, v, at) VALUES (?1, ?2, ?3) ON CONFLICT(k) DO UPDATE SET v = ?2, at = ?3")
        .bind(key, String(b.value).slice(0, 8000), b.at ?? 0)
        .run();
      return json({ ok: true });
    }
    if (key && m === "DELETE") {
      await env.DB.prepare("DELETE FROM kv WHERE k = ?").bind(key).run();
      return json({ ok: true });
    }
  }

  return json({ error: "not_found" }, { status: 404 });
}

/** how the status page reads the bot: its last heartbeat, saved by the bot every 30 seconds */
async function botStatus(env: Env): Promise<{ state: "online" | "unknown" | "offline" | "prelaunch"; guilds?: number; ping?: number; seen?: number }> {
  if (!inviteUrl(env)) return { state: "prelaunch" };
  const row = await env.DB.prepare("SELECT v, at FROM kv WHERE k = 'heartbeat'").first<{ v: string; at: number }>();
  if (!row) return { state: "unknown" };
  const age = Date.now() - row.at;
  const beat = JSON.parse(row.v) as { guilds?: number; ping?: number };
  return { state: age < 90_000 ? "online" : age < 300_000 ? "unknown" : "offline", guilds: beat.guilds, ping: beat.ping, seen: row.at };
}

export default {
  /** every five minutes: make sure the bot container is awake */
  async scheduled(_event: ScheduledController, env: Env): Promise<void> {
    if (!env.DISCORD_BOT_TOKEN) return;
    try {
      await getContainer(env.BOT).startAndWaitForPorts();
    } catch (e) {
      console.error("bot container did not start", e);
    }
  },

  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    if (pathname === "/api/health") {
      return json({ ok: true, service: "pup-web", at: new Date().toISOString() });
    }

    if (pathname === "/api/config") {
      // the same for everybody, so the edge may keep it for a minute
      return json(
        {
          invite: inviteUrl(env),
          support: supportUrl(env),
          prefix: prefix(env),
          checkout: false,
        },
        { cache: "public, max-age=60, s-maxage=60" },
      );
    }

    if (pathname.startsWith("/api/auth/") || pathname === "/api/me" || pathname.startsWith("/api/guilds/")) {
      return dash(request, env, url);
    }

    if (pathname.startsWith("/internal/")) {
      return internal(request, env, url);
    }

    if (pathname === "/api/status") {
      const bot = await botStatus(env);
      return json(
        {
          site: "ok",
          bot: bot.state,
          guilds: bot.guilds,
          ping: bot.ping,
          at: new Date().toISOString(),
        },
        { cache: "public, max-age=15, s-maxage=15" },
      );
    }

    if (pathname === "/api/checkout") {
      if (request.method !== "POST") {
        return json({ error: "method_not_allowed" }, { status: 405 });
      }
      // Stripe checkout is decided later. The pricing page already calls this and
      // handles the answer, so wiring it up is a change to this branch only.
      return json(
        { error: "checkout_not_ready", message: "premium opens at launch" },
        { status: 501 },
      );
    }

    if (pathname === "/invite" || pathname === "/support") {
      const target = pathname === "/invite" ? inviteUrl(env) : supportUrl(env);
      // no bot or server yet: send people home with a note, not to a dead end
      const to = target ?? new URL("/?soon=1", url).toString();
      return new Response(null, {
        status: 302,
        headers: { location: to, "cache-control": "no-store" },
      });
    }

    if (pathname.startsWith("/api/")) {
      return json({ error: "not_found" }, { status: 404 });
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
