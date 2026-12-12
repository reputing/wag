import { PermissionFlagsBits as P, type Client, type TextChannel } from "discord.js";
import { bit, getSettings, saveSettings, setBit } from "../api.js";
import type { Cmd, Toy } from "../types.js";
import { embed, idFrom } from "../util.js";

const M = "feeds";
const SV = P.ManageGuild;

interface Feed { id: string; kind: "youtube" | "reddit" | "bluesky"; target: string; channel: string; msg?: string; last?: string }
interface Item { id: string; title: string; url: string }

const UA = { "user-agent": "pup-discord-bot (https://wag.moe)" };

async function latest(f: Feed): Promise<Item | null> {
  if (f.kind === "youtube" || f.kind === "reddit") {
    const url = f.kind === "youtube" ? `https://www.youtube.com/feeds/videos.xml?channel_id=${f.target}` : `https://www.reddit.com/r/${f.target}/new.rss?limit=1`;
    const xml = await fetch(url, { headers: UA }).then((r) => (r.ok ? r.text() : "")).catch(() => "");
    const entry = /<entry>([\s\S]*?)<\/entry>/.exec(xml)?.[1];
    if (!entry) return null;
    const id = /<id>([^<]+)<\/id>/.exec(entry)?.[1];
    const title = /<title[^>]*>([^<]*)<\/title>/.exec(entry)?.[1];
    const link = /<link[^>]*href="([^"]+)"/.exec(entry)?.[1];
    return id && title && link ? { id, title: title.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"'), url: link } : null;
  }
  const j = (await fetch(`https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed?actor=${encodeURIComponent(f.target)}&limit=1&filter=posts_no_replies`, { headers: UA }).then((r) => (r.ok ? r.json() : null)).catch(() => null)) as { feed?: { post: { uri: string; record: { text?: string } } }[] } | null;
  const p = j?.feed?.[0]?.post;
  return p ? { id: p.uri, title: p.record.text ?? "new post", url: `https://bsky.app/profile/${f.target}/post/${p.uri.split("/").pop()}` } : null;
}

async function add(c: import("../types.js").Ctx, kind: Feed["kind"], target: string | null, chArg: string | undefined) {
  const channel = idFrom(chArg);
  if (!target || !channel) return c.msg.reply(`\`${c.msg.content.slice(c.prefix.length).split(/\s+/).slice(0, 2).join(" ")} name #channel\``);
  const feed: Feed = { id: Math.random().toString(36).slice(2, 6), kind, target, channel };
  const first = await latest(feed);
  if (first) feed.last = first.id;
  await setBit(c.msg.guildId, "feeds", [...bit<Feed[]>(c.settings, "feeds", []), feed]);
  return c.msg.reply(`following ${kind} ${target} in <#${channel}>. id \`${feed.id}\`.`);
}

const unavailable = (name: string, why: string): Cmd => ({
  name, module: M, perms: SV,
  run: (c) => c.msg.reply(why),
});

const commands: Cmd[] = [
  {
    name: "youtube add", module: M, perms: SV,
    run: async (c) => {
      let id = /^UC[\w-]{22}$/.test(c.args[0] ?? "") ? (c.args[0] as string) : null;
      if (!id && c.args[0]) {
        const handle = c.args[0].replace(/^@?/, "@");
        const html = await fetch(`https://www.youtube.com/${handle}`, { headers: UA }).then((r) => r.text()).catch(() => "");
        id = /"channelId":"(UC[\w-]{22})"/.exec(html)?.[1] ?? /channel_id=(UC[\w-]{22})/.exec(html)?.[1] ?? null;
      }
      if (!id) return c.msg.reply("i could not find that channel. give me a channel id (starts with UC) or a @handle.");
      return add(c, "youtube", id, c.args[1]);
    },
  },
  { name: "reddit add", module: M, perms: SV, run: (c) => add(c, "reddit", /^(?:r\/)?(\w{2,21})$/.exec(c.args[0] ?? "")?.[1] ?? null, c.args[1]) },
  { name: "bluesky add", module: M, perms: SV, run: (c) => add(c, "bluesky", c.args[0]?.replace(/^@/, "") ?? null, c.args[1]) },
  unavailable("twitch add", "twitch alerts need twitch api keys, which are not set on pup yet."),
  unavailable("tiktok add", "tiktok has no public feed pup can follow."),
  unavailable("x add", "x closed its free feeds, so pup can not follow it."),
  unavailable("instagram add", "instagram has no public feed pup can follow."),
  {
    name: "feeds list", module: M,
    run: async (c) => {
      const f = bit<Feed[]>(c.settings, "feeds", []);
      return c.msg.reply(f.length ? { embeds: [embed("feeds", f.map((x) => `\`${x.id}\` ${x.kind} **${x.target}** → <#${x.channel}>`).join("\n"))] } : "no feeds yet.");
    },
  },
  {
    name: "feeds remove", module: M, perms: SV,
    run: async (c) => {
      const f = bit<Feed[]>(c.settings, "feeds", []);
      if (!f.some((x) => x.id === c.args[0])) return c.msg.reply("no feed with that id.");
      await setBit(c.msg.guildId, "feeds", f.filter((x) => x.id !== c.args[0]));
      return c.msg.reply("removed.");
    },
  },
  {
    name: "feeds message", module: M, perms: SV,
    run: async (c) => {
      const f = bit<Feed[]>(c.settings, "feeds", []);
      const hit = f.find((x) => x.id === c.args[0]);
      if (!hit) return c.msg.reply("`feeds message id text` with {title} and {url}.");
      hit.msg = c.args.slice(1).join(" ");
      await setBit(c.msg.guildId, "feeds", f);
      return c.msg.reply("saved.");
    },
  },
];

let beat = 0;
async function tick(client: Client): Promise<void> {
  if (++beat % 10) return;
  for (const g of client.guilds.cache.values()) {
    const s = await getSettings(g.id);
    const feeds = bit<Feed[]>(s, "feeds", []);
    let dirty = false;
    for (const f of feeds) {
      const item = await latest(f);
      if (!item || item.id === f.last) continue;
      f.last = item.id;
      dirty = true;
      const ch = (await g.channels.fetch(f.channel).catch(() => null)) as TextChannel | null;
      await ch?.send((f.msg ?? "{title}\n{url}").replaceAll("{title}", item.title).replaceAll("{url}", item.url)).catch(() => null);
    }
    if (dirty) await saveSettings(g.id, s);
  }
}

export const feeds: Toy = { commands, tick };
