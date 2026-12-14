import { PermissionFlagsBits as P, type Client } from "discord.js";
import { bit, getSettings, setBit, xpAdd, xpGet, xpReset, xpSet, xpTop } from "../api.js";
import type { Cmd, Toy } from "../types.js";
import { dv, fillVars, on, render, snow, snows } from "../dash.js";
import { embed, humanDuration, idFrom, onOff, parseDuration, resolveMember } from "../util.js";

const M = "levels";
const SV = P.ManageGuild;
const cooldown = new Map<string, number>();

export const levelOf = (xp: number) => Math.floor(Math.sqrt(xp / 100));
const xpFor = (lvl: number) => lvl * lvl * 100;

const bar = (xp: number) => {
  const l = levelOf(xp);
  const pct = (xp - xpFor(l)) / (xpFor(l + 1) - xpFor(l));
  const n = Math.round(pct * 12);
  return `${"▰".repeat(n)}${"▱".repeat(12 - n)}`;
};

const commands: Cmd[] = [
  {
    name: "rank", module: M,
    run: async (c) => {
      const m = c.args[0] ? await resolveMember(c.msg.guild, c.args[0]) : c.msg.member;
      if (!m) return c.msg.reply("who?");
      const { value, rank } = await xpGet(c.msg.guildId, m.id);
      const l = levelOf(value);
      const style = bit<string>(c.settings, "rankcard", "cherry");
      const e = embed(`${m.displayName}`, `level **${l}**  ·  rank **#${rank}**\n${bar(value)}\n${value - xpFor(l)} / ${xpFor(l + 1) - xpFor(l)} xp to level ${l + 1}`).setThumbnail(m.displayAvatarURL());
      if (style !== "cherry" && /^#?[0-9a-f]{6}$/i.test(style)) e.setColor(parseInt(style.replace("#", ""), 16));
      return c.msg.reply({ embeds: [e] });
    },
  },
  {
    name: "leaderboard", aliases: ["lb", "top"], module: M,
    run: async (c) => {
      const kind = c.args[0] === "voice" ? "voice" : "xp";
      const top = await xpTop(c.msg.guildId, kind);
      if (!top.length) return c.msg.reply("nobody has any xp yet.");
      const lines = top.map((r, i) => `**${i + 1}.** <@${r.user_id}>  ${kind === "voice" ? `${r.v} min` : `level ${levelOf(r.v)}  (${r.v} xp)`}`);
      return c.msg.reply({ embeds: [embed(kind === "voice" ? "voice leaderboard" : "leaderboard", lines.join("\n"))] });
    },
  },
  {
    name: "levels", module: M, perms: SV,
    run: async (c) => {
      const v = onOff(c.args[0]);
      if (v === null) return c.msg.reply(`levels are ${bit(c.settings, "levels:on", true) ? "on" : "off"}.`);
      await setBit(c.msg.guildId, "levels:on", v);
      return c.msg.reply(`levels are ${v ? "on" : "off"}.`);
    },
  },
  {
    name: "levelroles add", module: M, perms: P.ManageRoles,
    run: async (c) => {
      const lvl = Number(c.args[0]);
      const role = idFrom(c.args[1]);
      if (!Number.isInteger(lvl) || lvl < 1 || !role) return c.msg.reply("`levelroles add 10 @role`");
      const cur = bit<{ lvl: number; role: string }[]>(c.settings, "levels:roles", []).filter((r) => r.lvl !== lvl);
      await setBit(c.msg.guildId, "levels:roles", [...cur, { lvl, role }]);
      return c.msg.reply(`level ${lvl} earns that role.`);
    },
  },
  {
    name: "levelmsg", module: M, perms: SV,
    run: async (c) => {
      if (!c.rest) return c.msg.reply("a message, with {user} and {level}. `off` to silence.");
      await setBit(c.msg.guildId, "levels:msg", c.rest === "off" ? "" : c.rest);
      return c.msg.reply(c.rest === "off" ? "no level up messages." : "saved.");
    },
  },
  {
    name: "setlevel", module: M, perms: SV,
    run: async (c) => {
      const m = await resolveMember(c.msg.guild, c.args[0]);
      const l = Number(c.args[1]);
      if (!m || !Number.isInteger(l) || l < 0) return c.msg.reply("`setlevel @user 12`");
      await xpSet(c.msg.guildId, m.id, xpFor(l));
      return c.msg.reply(`${m.user.tag} is level ${l}.`);
    },
  },
  {
    name: "xpignore", module: M, perms: SV,
    run: async (c) => {
      const id = idFrom(c.args[0]) ?? c.msg.channelId;
      const cur = bit<string[]>(c.settings, "xp:ignore", []);
      const on = !cur.includes(id);
      await setBit(c.msg.guildId, "xp:ignore", on ? [...cur, id] : cur.filter((x) => x !== id));
      return c.msg.reply(on ? `no xp in <#${id}>.` : `xp is back in <#${id}>.`);
    },
  },
  {
    name: "xpboost", module: M, perms: SV,
    run: async (c) => {
      const mult = Number(/^(\d+(?:\.\d+)?)x$/.exec(c.args[0] ?? "")?.[1]);
      const ms = parseDuration(c.args[1]);
      if (!mult || !ms) return c.msg.reply("like `xpboost 2x 1h`.");
      await setBit(c.msg.guildId, "xp:boost", { mult, until: Date.now() + ms });
      return c.msg.reply(`${mult}x xp for ${humanDuration(ms)}.`);
    },
  },
  {
    name: "rankcard", module: M, perms: SV,
    run: async (c) => {
      if (!/^#?[0-9a-f]{6}$/i.test(c.args[0] ?? "")) return c.msg.reply("pick a hex colour, like `rankcard #ff6b86`.");
      await setBit(c.msg.guildId, "rankcard", c.args[0]);
      return c.msg.reply("rank cards use that colour now.");
    },
  },
  {
    name: "resetxp", module: M, perms: P.Administrator,
    run: async (c) => {
      if (c.args[0] === "all") {
        await xpReset(c.msg.guildId);
        return c.msg.reply("everyone starts over.");
      }
      const m = await resolveMember(c.msg.guild, c.args[0]);
      if (!m) return c.msg.reply("`resetxp @user` or `resetxp all`");
      await xpReset(c.msg.guildId, m.id);
      return c.msg.reply(`${m.user.tag} starts over.`);
    },
  },
];

function register(client: Client): void {
  client.on("messageCreate", async (msg) => {
    if (!msg.inGuild() || msg.author.bot || !msg.member) return;
    const s = await getSettings(msg.guildId);
    if (s.modules?.[M]?.enabled === false || !bit(s, "levels:on", true)) return;
    if (bit<string[]>(s, "xp:ignore", []).includes(msg.channelId)) return;
    if (snows(dv(s, "levels", "noxproles", [])).some((r) => msg.member?.roles.cache.has(r))) return;
    const k = `${msg.guildId}:${msg.author.id}`;
    const wait = Number(dv(s, "levels", "cd", 60)) * 1000;
    if (Date.now() - (cooldown.get(k) ?? 0) < wait) return;
    cooldown.set(k, Date.now());
    const boost = bit<{ mult: number; until: number }>(s, "xp:boost", { mult: 1, until: 0 });
    const base = Number(dv(s, "levels", "xp", 20));
    const gain = Math.round((base - 5 + Math.floor(Math.random() * 11)) * (boost.until > Date.now() ? boost.mult : 1));
    const after = await xpAdd(msg.guildId, msg.author.id, gain);
    const was = levelOf(after - gain);
    const now = levelOf(after);
    if (now <= was) return;
    for (const r of bit<{ lvl: number; role: string }[]>(s, "levels:roles", [])) {
      if (now >= r.lvl) await msg.member.roles.add(r.role).catch(() => null);
    }
    const rewards = dv<{ level?: number; lvl?: number; role?: string }[]>(s, "levels", "rewards", []);
    for (const r of rewards) {
      const need = Number(r.level ?? r.lvl);
      if (need && now >= need && snow(r.role)) await msg.member.roles.add(r.role as string).catch(() => null);
    }
    const mode = dv<string>(s, "levels", "announce", "same");
    if (mode === "off") return;
    const vars = { user: msg.author.toString(), "user.name": msg.author.username, level: now, xp: after };
    const text = bit<string>(s, "levels:msg", "");
    const built = text ? { content: fillVars(text, vars) } : render(dv(s, "levels", "lmsg", null), vars) ?? { content: fillVars("{user} reached level {level}!", vars) };
    if (mode === "dm") return void (await msg.author.send(built).catch(() => null));
    const where = mode === "channel" ? snow(dv(s, "levels", "lchannel", "")) : null;
    const target = where ? await msg.guild.channels.fetch(where).catch(() => null) : msg.channel;
    if (target?.isTextBased()) await target.send(built).catch(() => null);
  });
}

/** a minute of voice time per two ticks, for people who are not alone, deaf or in the afk channel */
let beat = 0;
async function tick(client: Client): Promise<void> {
  if (++beat % 2) return;
  for (const g of client.guilds.cache.values()) {
    const s = await getSettings(g.id);
    if (s.modules?.[M]?.enabled === false || !on(s, "levels", "voice", true)) continue;
    const rate = Number(dv(s, "levels", "voicerate", 1)) || 1;
    for (const ch of g.channels.cache.values()) {
      if (!ch.isVoiceBased() || ch.id === g.afkChannelId || ch.members.size < 2) continue;
      for (const m of ch.members.values()) if (!m.user.bot && !m.voice.selfDeaf) await xpAdd(g.id, m.id, rate, true).catch(() => null);
    }
  }
}

export const levels: Toy = { commands, register, tick };
