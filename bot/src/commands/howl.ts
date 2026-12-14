import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, PermissionFlagsBits as P, type Client, type TextChannel } from "discord.js";
import { bit, getSettings, kvDel, kvGet, kvList, kvSet, setBit } from "../api.js";
import type { Cmd, Toy } from "../types.js";
import { dv, on, snow } from "../dash.js";
import { embed, humanDuration, idFrom, parseDuration, ts } from "../util.js";

const M = "howl";
const SV = P.ManageGuild;
const NUM = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣", "🔟"];

interface Giveaway { guild: string; channel: string; prize: string; winners: number; end: number; host: string; done?: boolean }

async function draw(client: Client, id: string, g: Giveaway): Promise<string[]> {
  const ch = (await client.channels.fetch(g.channel).catch(() => null)) as TextChannel | null;
  const m = await ch?.messages.fetch(id).catch(() => null);
  const users = await m?.reactions.cache.get("🎉")?.users.fetch().catch(() => null);
  const pool = [...(users?.values() ?? [])].filter((u) => !u.bot).map((u) => u.id);
  return pool.sort(() => Math.random() - 0.5).slice(0, g.winners);
}

async function finish(client: Client, id: string, g: Giveaway): Promise<void> {
  const winners = await draw(client, id, g);
  const ch = (await client.channels.fetch(g.channel).catch(() => null)) as TextChannel | null;
  await ch?.send(winners.length ? `🎉 ${winners.map((w) => `<@${w}>`).join(" ")} won **${g.prize}**!` : `nobody entered for **${g.prize}**.`).catch(() => null);
  await kvSet(`giveaway:${id}`, { ...g, done: true }, 0);
}

const commands: Cmd[] = [
  {
    name: "starboard setup", module: M, perms: SV,
    run: async (c) => {
      const ch = idFrom(c.args[0]);
      const n = Number(c.args[1] ?? 3);
      if (!ch || !Number.isInteger(n) || n < 1) return c.msg.reply("`starboard setup #channel 3`");
      await setBit(c.msg.guildId, "starboard", { channel: ch, min: n });
      return c.msg.reply(`messages with ${n} ⭐ go to <#${ch}>.`);
    },
  },
  {
    name: "poll", module: M,
    run: async (c) => {
      const parts = c.rest.split("|").map((x) => x.trim()).filter(Boolean);
      if (parts.length < 3 || parts.length > 11) return c.msg.reply("`poll question | option | option` (up to 10 options)");
      const [q, ...opts] = parts as [string, ...string[]];
      const m = await (c.msg.channel as TextChannel).send({ embeds: [embed(q, opts.map((o, i) => `${NUM[i]} ${o}`).join("\n")).setFooter({ text: `poll by ${c.msg.author.username}` })] });
      for (let i = 0; i < opts.length; i++) await m.react(NUM[i] as string);
      await c.msg.delete().catch(() => null);
    },
  },
  {
    name: "giveaway start", module: M, perms: SV,
    run: async (c) => {
      const ms = parseDuration(c.args[0]);
      const winners = Number(c.args[1]);
      const prize = c.args.slice(2).join(" ");
      if (!ms || !Number.isInteger(winners) || winners < 1 || !prize) return c.msg.reply("`giveaway start 1h 1 prize`");
      const end = Date.now() + ms;
      const m = await (c.msg.channel as TextChannel).send({ embeds: [embed(`🎉 ${prize}`, `react with 🎉 to enter.\n${winners} winner${winners > 1 ? "s" : ""}, ends ${ts(end)}`)] });
      await m.react("🎉");
      await kvSet(`giveaway:${m.id}`, { guild: c.msg.guildId, channel: c.msg.channelId, prize, winners, end, host: c.msg.author.id } satisfies Giveaway, end);
      await c.msg.delete().catch(() => null);
    },
  },
  {
    name: "giveaway end", module: M, perms: SV,
    run: async (c) => {
      const g = await kvGet<Giveaway>(`giveaway:${c.args[0]}`);
      if (!g || g.done) return c.msg.reply("no running giveaway with that id.");
      await finish(c.msg.client, c.args[0] as string, g);
    },
  },
  {
    name: "giveaway reroll", module: M, perms: SV,
    run: async (c) => {
      const g = await kvGet<Giveaway>(`giveaway:${c.args[0]}`);
      if (!g) return c.msg.reply("i do not know that giveaway.");
      const w = await draw(c.msg.client, c.args[0] as string, { ...g, winners: 1 });
      return c.msg.reply(w[0] ? `new winner: <@${w[0]}> 🎉` : "nobody to pick.");
    },
  },
  {
    name: "suggestions setup", module: M, perms: SV,
    run: async (c) => {
      const ch = idFrom(c.args[0]);
      if (!ch) return c.msg.reply("which channel?");
      await setBit(c.msg.guildId, "suggest:channel", ch);
      return c.msg.reply(`suggestions go to <#${ch}>.`);
    },
  },
  {
    name: "suggest", module: M,
    run: async (c) => {
      const ch = bit<string | null>(c.settings, "suggest:channel", null);
      if (!ch || !c.rest) return c.msg.reply(ch ? "what is the idea?" : "suggestions are not set up.");
      const t = (await c.msg.guild.channels.fetch(ch).catch(() => null)) as TextChannel | null;
      const m = await t?.send({ embeds: [embed("suggestion", c.rest).setFooter({ text: c.msg.author.tag })] });
      await m?.react("👍");
      await m?.react("👎");
      return c.msg.reply("sent!");
    },
  },
  {
    name: "counter add", module: M, perms: P.ManageChannels,
    run: async (c) => {
      const kind = c.args[0];
      if (!["members", "boosts", "bots"].includes(kind ?? "")) return c.msg.reply("members, boosts or bots.");
      const ch = await c.msg.guild.channels.create({ name: `${kind}: ...`, type: ChannelType.GuildVoice, permissionOverwrites: [{ id: c.msg.guild.roles.everyone, deny: [P.Connect] }] });
      await setBit(c.msg.guildId, "counters", [...bit<{ ch: string; kind: string }[]>(c.settings, "counters", []), { ch: ch.id, kind }]);
      return c.msg.reply("counter made. it updates every few minutes.");
    },
  },
  {
    name: "birthday set", module: M,
    run: async (c) => {
      const m = /^(\d{1,2})\/(\d{1,2})$/.exec(c.args[0] ?? "");
      const mo = Number(m?.[1]);
      const d = Number(m?.[2]);
      if (!m || mo < 1 || mo > 12 || d < 1 || d > 31) return c.msg.reply("like `birthday set 12/24` (month/day).");
      await kvSet(`bday:${c.msg.guildId}:${c.msg.author.id}`, { mo, d });
      return c.msg.reply("remembered. 🎂");
    },
  },
  {
    name: "birthdays", module: M,
    run: async (c) => {
      const rows = await kvList(`bday:${c.msg.guildId}:`);
      const list = rows.map((r) => ({ id: r.k.split(":")[2], ...(JSON.parse(r.v) as { mo: number; d: number }) })).sort((a, b) => a.mo - b.mo || a.d - b.d);
      return c.msg.reply(list.length ? { embeds: [embed("birthdays", list.map((b) => `${b.mo}/${b.d}  <@${b.id}>`).join("\n"))] } : "no birthdays yet.");
    },
  },
  {
    name: "sticky", module: M, perms: P.ManageMessages,
    run: async (c) => {
      if (c.rest === "off" || !c.rest) {
        await kvDel(`sticky:${c.msg.channelId}`);
        return c.msg.reply("sticky removed.");
      }
      const m = await (c.msg.channel as TextChannel).send(c.rest);
      await kvSet(`sticky:${c.msg.channelId}`, { text: c.rest, last: m.id });
      await c.msg.delete().catch(() => null);
    },
  },
];

function register(client: Client): void {
  client.on("messageReactionAdd", async (r, u) => {
    if (u.bot) return;
    const full = r.partial ? await r.fetch().catch(() => null) : r;
    const m = full?.message.partial ? await full.message.fetch().catch(() => null) : full?.message;
    if (!full || !m?.guild) return;
    const s = await getSettings(m.guild.id);
    const dashCh = snow(dv(s, "howl", "starchan", ""));
    const emoji = dashCh ? String(dv(s, "howl", "emoji", "⭐")) : "⭐";
    if (full.emoji.name !== emoji) return;
    if (dashCh && !on(s, "howl", "star", true)) return;
    if (dashCh && !on(s, "howl", "selfstar", false) && m.author?.id === u.id) return;
    const sb = dashCh ? { channel: dashCh, min: Number(dv(s, "howl", "stars", 3)) } : bit<{ channel: string; min: number } | null>(s, "starboard", null);
    if (!sb || (full.count ?? 0) < sb.min || m.channelId === sb.channel) return;
    if (await kvGet(`star:${m.id}`)) return;
    await kvSet(`star:${m.id}`, 1);
    const t = (await m.guild.channels.fetch(sb.channel).catch(() => null)) as TextChannel | null;
    await t?.send({ embeds: [embed(`⭐ ${m.author?.username ?? "someone"}`, `${m.content || "(attachment)"}\n\n[jump to message](${m.url})`).setThumbnail(m.author?.displayAvatarURL() ?? null)] });
  });

  client.on("messageCreate", async (msg) => {
    if (!msg.inGuild() || msg.author.bot) return;
    const st = await kvGet<{ text: string; last: string }>(`sticky:${msg.channelId}`);
    if (!st) return;
    await (msg.channel as TextChannel).messages.delete(st.last).catch(() => null);
    const m = await (msg.channel as TextChannel).send(st.text);
    await kvSet(`sticky:${msg.channelId}`, { text: st.text, last: m.id });
  });
}

let beat = 0;
async function tick(client: Client): Promise<void> {
  for (const r of await kvList("giveaway:", Date.now())) {
    const g = JSON.parse(r.v) as Giveaway;
    if (!g.done && g.end <= Date.now()) await finish(client, r.k.slice("giveaway:".length), g);
  }
  if (++beat % 10) return;
  for (const g of client.guilds.cache.values()) {
    const s = await getSettings(g.id);
    for (const c of bit<{ ch: string; kind: string }[]>(s, "counters", [])) {
      const ch = g.channels.cache.get(c.ch);
      const n = c.kind === "members" ? g.memberCount : c.kind === "boosts" ? (g.premiumSubscriptionCount ?? 0) : g.members.cache.filter((m) => m.user.bot).size;
      if (ch && ch.name !== `${c.kind}: ${n}`) await ch.setName(`${c.kind}: ${n}`).catch(() => null);
    }
  }
  // birthdays, announced once a day in the first channel the server marked as its joinlog or system channel
  const now = new Date();
  if (now.getUTCHours() === 12 && now.getUTCMinutes() < 5) {
    for (const r of await kvList("bday:")) {
      const [, gid, uid] = r.k.split(":");
      const b = JSON.parse(r.v) as { mo: number; d: number };
      if (b.mo !== now.getUTCMonth() + 1 || b.d !== now.getUTCDate() || (await kvGet(`bdayfired:${r.k}:${now.getUTCFullYear()}`))) continue;
      await kvSet(`bdayfired:${r.k}:${now.getUTCFullYear()}`, 1);
      const ch = client.guilds.cache.get(gid ?? "")?.systemChannel;
      await ch?.send(`🎂 happy birthday <@${uid}>!`).catch(() => null);
    }
  }
}

export const howl: Toy = { commands, register, tick };
export { humanDuration };
