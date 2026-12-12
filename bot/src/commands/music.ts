import { kvDel, kvGet, kvList, kvSet } from "../api.js";
import type { Cmd, Ctx, Toy } from "../types.js";
import { embed, resolveMember } from "../util.js";

const M = "music";
const KEY = () => process.env.LASTFM_API_KEY ?? "";

async function lf<T>(method: string, params: Record<string, string>): Promise<T | null> {
  const q = new URLSearchParams({ method, api_key: KEY(), format: "json", ...params });
  const r = await fetch(`https://ws.audioscrobbler.com/2.0/?${q}`).catch(() => null);
  return r?.ok ? ((await r.json()) as T) : null;
}

async function who(c: Ctx, arg?: string): Promise<string | null> {
  if (!KEY()) {
    await c.msg.reply("last.fm is not connected on pup yet.");
    return null;
  }
  const m = arg ? await resolveMember(c.msg.guild, arg) : c.msg.member;
  const name = m && (await kvGet<string>(`lastfm:${m.id}`));
  if (!name) await c.msg.reply(m?.id === c.msg.author.id || !arg ? `link yours first: \`${c.prefix}lastfm set username\`` : "they have not linked last.fm.");
  return name ?? null;
}

const PERIODS: Record<string, string> = { "7d": "7day", "1m": "1month", "12m": "12month", all: "overall" };
const period = (a?: string) => PERIODS[a ?? ""] ?? "overall";

interface Track { name: string; artist: { "#text"?: string; name?: string }; "@attr"?: { nowplaying?: string }; album?: { "#text": string } }

const commands: Cmd[] = [
  {
    name: "lastfm set", module: M,
    run: async (c) => {
      if (!KEY()) return c.msg.reply("last.fm is not connected on pup yet.");
      const name = c.args[0];
      if (!name) return c.msg.reply("`lastfm set username`");
      const ok = await lf<{ user?: unknown }>("user.getinfo", { user: name });
      if (!ok?.user) return c.msg.reply("last.fm does not know that user.");
      await kvSet(`lastfm:${c.msg.author.id}`, name);
      await kvSet(`lastfmg:${c.msg.guildId}:${c.msg.author.id}`, name);
      return c.msg.reply(`linked to ${name}.`);
    },
  },
  {
    name: "lastfm unlink", module: M,
    run: async (c) => {
      await kvDel(`lastfm:${c.msg.author.id}`);
      await kvDel(`lastfmg:${c.msg.guildId}:${c.msg.author.id}`);
      return c.msg.reply("unlinked.");
    },
  },
  {
    name: "np", aliases: ["nowplaying"], module: M,
    run: async (c) => {
      const u = await who(c, c.args[0]);
      if (!u) return;
      const r = await lf<{ recenttracks?: { track?: Track[] } }>("user.getrecenttracks", { user: u, limit: "1" });
      const t = r?.recenttracks?.track?.[0];
      if (!t) return c.msg.reply("nothing scrobbled yet.");
      return c.msg.reply({ embeds: [embed(t["@attr"]?.nowplaying ? "now playing" : "last played", `**${t.name}**\n${t.artist["#text"] ?? t.artist.name}${t.album?.["#text"] ? `\n${t.album["#text"]}` : ""}`).setFooter({ text: u })] });
    },
  },
  {
    name: "recent", module: M,
    run: async (c) => {
      const u = await who(c);
      if (!u) return;
      const r = await lf<{ recenttracks?: { track?: Track[] } }>("user.getrecenttracks", { user: u, limit: "10" });
      return c.msg.reply({ embeds: [embed("recent tracks", (r?.recenttracks?.track ?? []).map((t) => `${t.name} · ${t.artist["#text"] ?? t.artist.name}`).join("\n") || "nothing yet")] });
    },
  },
  top("topartists", "user.gettopartists", "topartists", "artist"),
  top("toptracks", "user.gettoptracks", "toptracks", "track"),
  top("topalbums", "user.gettopalbums", "topalbums", "album"),
  {
    name: "chart", module: M,
    run: async (c) => {
      const u = await who(c);
      if (!u) return;
      const m = /^(\d)x(\d)$/.exec(c.args[0] ?? "3x3");
      const n = Math.min(25, Number(m?.[1] ?? 3) * Number(m?.[2] ?? 3));
      const r = await lf<{ topalbums?: { album: { name: string; artist: { name: string }; playcount: string }[] } }>("user.gettopalbums", { user: u, period: period(c.args[1]), limit: String(n) });
      const list = r?.topalbums?.album ?? [];
      return c.msg.reply({ embeds: [embed(`${u}'s top ${list.length} albums`, list.map((a, i) => `${i + 1}. ${a.name} · ${a.artist.name} (${a.playcount})`).join("\n") || "nothing yet")] });
    },
  },
  {
    name: "whoknows", module: M,
    run: async (c) => {
      if (!KEY()) return c.msg.reply("last.fm is not connected on pup yet.");
      let artist = c.rest;
      if (!artist) {
        const u = await who(c);
        if (!u) return;
        artist = (await lf<{ recenttracks?: { track?: Track[] } }>("user.getrecenttracks", { user: u, limit: "1" }))?.recenttracks?.track?.[0]?.artist["#text"] ?? "";
      }
      if (!artist) return c.msg.reply("which artist?");
      const linked = (await kvList(`lastfmg:${c.msg.guildId}:`)).slice(0, 40);
      const rows: { id: string; n: number }[] = [];
      for (const l of linked) {
        const r = await lf<{ artist?: { stats?: { userplaycount?: string } } }>("artist.getinfo", { artist, username: JSON.parse(l.v) as string });
        const n = Number(r?.artist?.stats?.userplaycount ?? 0);
        if (n > 0) rows.push({ id: l.k.split(":")[2] ?? "", n });
      }
      rows.sort((a, b) => b.n - a.n);
      return c.msg.reply({ embeds: [embed(`who knows ${artist}`, rows.slice(0, 10).map((r, i) => `${i + 1}. <@${r.id}> ${r.n} plays`).join("\n") || "nobody here has played them.")] });
    },
  },
  {
    name: "taste", module: M,
    run: async (c) => {
      const a = await who(c);
      const b = await who(c, c.args[0]);
      if (!a || !b) return;
      const get = async (u: string) => new Set(((await lf<{ topartists?: { artist: { name: string }[] } }>("user.gettopartists", { user: u, limit: "50", period: "overall" }))?.topartists?.artist ?? []).map((x) => x.name));
      const [x, y] = [await get(a), await get(b)];
      const both = [...x].filter((n) => y.has(n));
      return c.msg.reply({ embeds: [embed(`taste: ${a} and ${b}`, `${Math.round((both.length / Math.max(1, Math.min(x.size, y.size))) * 100)}% match\n${both.slice(0, 10).join(", ") || "nothing in common yet"}`)] });
    },
  },
];

function top(name: string, method: string, key: string, kind: string): Cmd {
  return {
    name, module: M,
    run: async (c) => {
      const u = await who(c);
      if (!u) return;
      const r = await lf<Record<string, Record<string, { name: string; playcount: string; artist?: { name: string } }[]>>>(method, { user: u, period: period(c.args[0]), limit: "10" });
      const list = r?.[key]?.[kind] ?? [];
      return c.msg.reply({ embeds: [embed(`${u}'s ${name}`, list.map((x, i) => `${i + 1}. ${x.name}${x.artist ? ` · ${x.artist.name}` : ""} (${x.playcount})`).join("\n") || "nothing yet")] });
    },
  };
}

export const music: Toy = { commands };
