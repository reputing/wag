// The only server code on wag.moe. Static files are answered by Cloudflare
// before this runs (see "run_worker_first" in wrangler.jsonc), so this file
// only sees /api/*, /invite and /support.
//
// Everything the site needs to know about the bot comes from here, never from
// the bundle, so going live is a settings change and not a rebuild: set
// DISCORD_CLIENT_ID and every "fetch wag" button on the site becomes the real
// invite within a minute.

export interface Env {
  ASSETS: Fetcher;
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

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    if (pathname === "/api/health") {
      return json({ ok: true, service: "wag-web", at: new Date().toISOString() });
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

    if (pathname === "/api/status") {
      return json(
        {
          site: "ok",
          // there is no bot to ask yet; once there is, its heartbeat is read here
          bot: inviteUrl(env) ? "unknown" : "prelaunch",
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
