import { PermissionFlagsBits, type GuildMember, type GuildTextBasedChannel } from "discord.js";
import { addCase, listCases } from "../api.js";
import type { Cmd, Ctx } from "../types.js";
import { clip, embed, humanDuration, idFrom, parseDuration, resolveMember, ts } from "../util.js";
import { logTo } from "../logging.js";
import { dv, on } from "../dash.js";

const M = "guard";

/** a mod can only act on someone ranked below them, and below pup */
function allowed(c: Ctx, target: GuildMember): string | null {
  const { msg } = c;
  if (target.id === msg.author.id) return "you can not do that to yourself.";
  if (target.id === msg.guild.ownerId) return "that is the server owner.";
  if (target.id === msg.client.user.id) return "nice try.";
  if (msg.author.id !== msg.guild.ownerId && target.roles.highest.position >= (msg.member?.roles.highest.position ?? 0)) return "they rank at or above you.";
  const me = msg.guild.members.me;
  if (me && target.roles.highest.position >= me.roles.highest.position) return "they rank at or above pup. move pup's role higher.";
  return null;
}

async function record(c: Ctx, kind: string, user: string, reason: string, length?: string): Promise<number> {
  const n = await addCase({ guild: c.msg.guildId, kind, user, mod: c.msg.author.id, reason, length });
  if (kind !== "unban" && on(c.settings, "guard", "dm", true)) {
    const u = await c.msg.client.users.fetch(user).catch(() => null);
    const past = kind === "ban" ? "banned from" : kind === "kick" ? "kicked from" : kind === "timeout" ? "timed out in" : "warned in";
    if (kind !== "warn") await u?.send(`you were ${past} ${c.msg.guild.name}. ${reason || "no reason given"}${length ? ` (${length})` : ""}${kind === "ban" && dv(c.settings, "guard", "appeal", "") ? `\nappeal: ${dv(c.settings, "guard", "appeal", "")}` : ""}`).catch(() => null);
  }
  await logTo(c.msg.guild, c.settings, "modlog", embed(`case ${n}: ${kind}`, `<@${user}> by <@${c.msg.author.id}>\n${reason || "no reason given"}${length ? `\nfor ${length}` : ""}`));
  return n;
}

async function target(c: Ctx): Promise<GuildMember | null> {
  const m = await resolveMember(c.msg.guild, c.args[0]);
  if (!m) {
    await c.msg.reply(`who? try \`${c.prefix}${c.msg.content.slice(c.prefix.length).split(/\s+/)[0]} @user\`.`);
    return null;
  }
  const why = allowed(c, m);
  if (why) {
    await c.msg.reply(why);
    return null;
  }
  return m;
}

const reasonFrom = (c: Ctx, skip: number) => clip(c.args.slice(skip).join(" "), 400);
/** the dashboard can make mods give a reason */
const needsReason = (c: Ctx, reason: string) => on(c.settings, "guard", "needreason", false) && !reason;

export const moderation: Cmd[] = [
  {
    name: "ban", module: M, perms: PermissionFlagsBits.BanMembers,
    run: async (c) => {
      const id = idFrom(c.args[0]);
      if (!id) return c.msg.reply("who? give me a mention or an id.");
      const m = await resolveMember(c.msg.guild, id);
      if (m) {
        const why = allowed(c, m);
        if (why) return c.msg.reply(why);
      }
      const reason = reasonFrom(c, 1);
      if (needsReason(c, reason)) return c.msg.reply("this server asks for a reason.");
      await c.msg.guild.members.ban(id, { reason: `${c.msg.author.tag}: ${reason}`, deleteMessageSeconds: 3600 });
      const n = await record(c, "ban", id, reason);
      return c.msg.reply(`banned <@${id}>. case ${n}.`);
    },
  },
  {
    name: "unban", module: M, perms: PermissionFlagsBits.BanMembers,
    run: async (c) => {
      const id = idFrom(c.args[0]);
      if (!id) return c.msg.reply("i need the user id to unban.");
      await c.msg.guild.members.unban(id, reasonFrom(c, 1)).catch(() => null);
      const n = await record(c, "unban", id, reasonFrom(c, 1));
      return c.msg.reply(`unbanned <@${id}>. case ${n}.`);
    },
  },
  {
    name: "kick", module: M, perms: PermissionFlagsBits.KickMembers,
    run: async (c) => {
      const m = await target(c);
      if (!m) return;
      const reason = reasonFrom(c, 1);
      await m.kick(`${c.msg.author.tag}: ${reason}`);
      const n = await record(c, "kick", m.id, reason);
      return c.msg.reply(`kicked ${m.user.tag}. case ${n}.`);
    },
  },
  {
    name: "timeout", aliases: ["mute"], module: M, perms: PermissionFlagsBits.ModerateMembers,
    run: async (c) => {
      const m = await target(c);
      if (!m) return;
      const given = parseDuration(c.args[1]);
      const ms = given ?? Number(dv(c.settings, "guard", "timeout", 600)) * 1000;
      if (!ms || ms > 28 * 86400_000) return c.msg.reply("how long? like `10m`, `2h` or `1d` (up to 28d).");
      const reason = reasonFrom(c, given ? 2 : 1);
      if (needsReason(c, reason)) return c.msg.reply("this server asks for a reason.");
      await m.timeout(ms, `${c.msg.author.tag}: ${reason}`);
      const n = await record(c, "timeout", m.id, reason, humanDuration(ms));
      return c.msg.reply(`${m.user.tag} is in the doghouse for ${humanDuration(ms)}. case ${n}.`);
    },
  },
  {
    name: "untimeout", aliases: ["unmute"], module: M, perms: PermissionFlagsBits.ModerateMembers,
    run: async (c) => {
      const m = await resolveMember(c.msg.guild, c.args[0]);
      if (!m) return c.msg.reply("who?");
      await m.timeout(null);
      return c.msg.reply(`${m.user.tag} is out of the doghouse.`);
    },
  },
  {
    name: "warn", module: M, perms: PermissionFlagsBits.ModerateMembers,
    run: async (c) => {
      const m = await target(c);
      if (!m) return;
      const reason = reasonFrom(c, 1);
      if (!reason) return c.msg.reply("add a reason so the record means something.");
      const n = await record(c, "warn", m.id, reason);
      await m.send(`you were warned in ${c.msg.guild.name}: ${reason}`).catch(() => null);
      return c.msg.reply(`warned ${m.user.tag}. case ${n}.`);
    },
  },
  {
    name: "warnings", module: M, perms: PermissionFlagsBits.ModerateMembers,
    run: async (c) => {
      const id = idFrom(c.args[0]) ?? c.msg.author.id;
      const rows = (await listCases(c.msg.guildId, { user: id })).filter((r) => r.kind === "warn");
      if (!rows.length) return c.msg.reply("no warnings. good pup.");
      return c.msg.reply({ embeds: [embed(`warnings for ${id}`, rows.map((r) => `**${r.n}** ${ts(r.at)} ${clip(r.reason, 120)}`).join("\n"))] });
    },
  },
  {
    name: "purge", module: M, perms: PermissionFlagsBits.ManageMessages,
    run: async (c) => {
      const n = Number(c.args[0]);
      if (!Number.isInteger(n) || n < 1 || n > 100) return c.msg.reply("pick a number from 1 to 100.");
      const only = idFrom(c.args[1]);
      const ch = c.msg.channel as GuildTextBasedChannel;
      const fetched = await ch.messages.fetch({ limit: 100 });
      const pick = [...fetched.values()].filter((m) => m.id !== c.msg.id && (!only || m.author.id === only)).slice(0, n);
      await c.msg.delete().catch(() => null);
      if ("bulkDelete" in ch) await ch.bulkDelete(pick, true);
      const done = await ch.send(`swept ${pick.length} messages.`);
      setTimeout(() => done.delete().catch(() => null), 4000);
    },
  },
  {
    name: "slowmode", module: M, perms: PermissionFlagsBits.ManageChannels,
    run: async (c) => {
      const ms = c.args[0] === "off" ? 0 : parseDuration(c.args[0]);
      if (ms === null || ms > 21600_000) return c.msg.reply("like `5s`, `1m`, or `off` (up to 6h).");
      await (c.msg.channel as import("discord.js").TextChannel).setRateLimitPerUser(ms / 1000);
      return c.msg.reply(ms ? `slowmode is ${humanDuration(ms)}.` : "slowmode is off.");
    },
  },
  {
    name: "lock", module: M, perms: PermissionFlagsBits.ManageChannels,
    run: async (c) => setLock(c, false),
  },
  {
    name: "unlock", module: M, perms: PermissionFlagsBits.ManageChannels,
    run: async (c) => setLock(c, true),
  },
  {
    name: "nick", module: M, perms: PermissionFlagsBits.ManageNicknames,
    run: async (c) => {
      const m = await target(c);
      if (!m) return;
      const name = c.args.slice(1).join(" ");
      await m.setNickname(name || null);
      return c.msg.reply(name ? `renamed to ${name}.` : "nickname cleared.");
    },
  },
  {
    name: "case", module: M, perms: PermissionFlagsBits.ModerateMembers,
    run: async (c) => {
      const n = Number(c.args[0]);
      if (!n) return c.msg.reply("which case number?");
      const [r] = await listCases(c.msg.guildId, { n });
      if (!r) return c.msg.reply("no such case.");
      return c.msg.reply({ embeds: [embed(`case ${r.n}: ${r.kind}`, `<@${r.user_id}> by <@${r.mod_id}> ${ts(r.at)}\n${r.reason || "no reason given"}${r.length ? `\nfor ${r.length}` : ""}`)] });
    },
  },
  {
    name: "modlogs", module: M, perms: PermissionFlagsBits.ModerateMembers,
    run: async (c) => {
      const id = idFrom(c.args[0]);
      if (!id) return c.msg.reply("whose history?");
      const rows = await listCases(c.msg.guildId, { user: id });
      if (!rows.length) return c.msg.reply("clean record.");
      return c.msg.reply({ embeds: [embed(`history for ${id}`, rows.map((r) => `**${r.n}** ${r.kind} ${ts(r.at)} ${clip(r.reason, 100)}`).join("\n"))] });
    },
  },
  {
    name: "note", module: M, perms: PermissionFlagsBits.ModerateMembers,
    run: async (c) => {
      const id = idFrom(c.args[0]);
      const text = reasonFrom(c, 1);
      if (!id || !text) return c.msg.reply("`note @user text`");
      const n = await addCase({ guild: c.msg.guildId, kind: "note", user: id, mod: c.msg.author.id, reason: text });
      return c.msg.reply(`noted. case ${n}.`);
    },
  },
];

async function setLock(c: Ctx, open: boolean) {
  const ch = (c.msg.mentions.channels.first() ?? c.msg.channel) as import("discord.js").TextChannel;
  await ch.permissionOverwrites.edit(c.msg.guild.roles.everyone, { SendMessages: open ? null : false });
  return c.msg.reply(open ? `${ch} is open again.` : `${ch} is locked.`);
}
