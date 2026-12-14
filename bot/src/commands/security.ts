import { AuditLogEvent, ButtonBuilder, ButtonStyle, ActionRowBuilder, ChannelType, PermissionFlagsBits as P, type Client, type Guild, type GuildMember, type TextChannel } from "discord.js";
import { bit, getSettings, kvDel, kvGet, kvSet, setBit } from "../api.js";
import { logTo } from "../logging.js";
import type { Cmd, Toy } from "../types.js";
import { dv, on as dashOn, snows } from "../dash.js";
import { embed, idFrom, onOff, parseDuration, humanDuration, resolveMember, ts } from "../util.js";

const M = "watch";
const SV = P.ManageGuild;
const off = (s: { modules?: Record<string, { enabled?: boolean }> }) => s.modules?.[M]?.enabled === false;
/** a protection is on when the command turned it on or the dashboard switch is on */
const prot = (s: import("../api.js").Settings, cmdKey: string, dashKey: string) => bit<boolean>(s, cmdKey, false) === true || dashOn(s, M, dashKey, false);

const spam = new Map<string, number[]>();
const joins = new Map<string, number[]>();
const raidUntil = new Map<string, number>();
const nukes = new Map<string, number[]>();

const flag = (name: string, label: string): Cmd => ({
  name, module: M, perms: SV,
  run: async (c) => {
    const v = onOff(c.args[0]);
    if (v === null) return c.msg.reply(`${label} is ${bit(c.settings, name, false) ? "on" : "off"}. \`${c.prefix}${name} on\` or \`off\`.`);
    await setBit(c.msg.guildId, name, v);
    return c.msg.reply(`${label} is ${v ? "on" : "off"}.`);
  },
});

async function setLockdown(guild: Guild, lock: boolean): Promise<number> {
  let n = 0;
  for (const ch of guild.channels.cache.values()) {
    if (ch.type !== ChannelType.GuildText) continue;
    await (ch as TextChannel).permissionOverwrites.edit(guild.roles.everyone, { SendMessages: lock ? false : null }).then(() => n++).catch(() => null);
  }
  return n;
}

async function quarantineRole(guild: Guild) {
  const id = bit<string | null>(await getSettings(guild.id), "quarantine:role", null);
  const found = id ? guild.roles.cache.get(id) : undefined;
  if (found) return found;
  const role = await guild.roles.create({ name: "quarantined", permissions: [], reason: "pup quarantine" });
  await setBit(guild.id, "quarantine:role", role.id);
  for (const ch of guild.channels.cache.values()) {
    if ("permissionOverwrites" in ch) await ch.permissionOverwrites.edit(role, { ViewChannel: false, SendMessages: false }).catch(() => null);
  }
  return role;
}

const commands: Cmd[] = [
  {
    name: "antinuke", module: M, perms: P.Administrator,
    run: async (c) => {
      const v = onOff(c.args[0]);
      if (v === null) {
        const wl = bit<string[]>(c.settings, "antinuke:wl", []);
        return c.msg.reply(`antinuke is ${bit(c.settings, "antinuke", false) ? "on" : "off"}. trusted: ${wl.map((i) => `<@${i}>`).join(" ") || "nobody"}.`);
      }
      await setBit(c.msg.guildId, "antinuke", v);
      return c.msg.reply(`antinuke is ${v ? "on. three bans or channel deletes in ten seconds and i strip their roles." : "off."}`);
    },
  },
  {
    name: "antinuke whitelist", module: M, perms: P.Administrator,
    run: async (c) => {
      const id = idFrom(c.args[0]);
      if (!id) return c.msg.reply("who do i trust?");
      await setBit(c.msg.guildId, "antinuke:wl", [...new Set([...bit<string[]>(c.settings, "antinuke:wl", []), id])]);
      return c.msg.reply("trusted.");
    },
  },
  {
    name: "antiraid", module: M, perms: SV,
    run: async (c) => {
      if (c.args[0] === "threshold") {
        const m = /^(\d+)\/(\d+)s$/.exec(c.args[1] ?? "");
        if (!m) return c.msg.reply("like `threshold 10/10s`.");
        await setBit(c.msg.guildId, "antiraid:t", [Number(m[1]), Number(m[2])]);
        return c.msg.reply("saved.");
      }
      const v = onOff(c.args[0]);
      if (v === null) return c.msg.reply(`antiraid is ${bit(c.settings, "antiraid", false) ? "on" : "off"}. \`on\`, \`off\` or \`threshold 10/10s\`.`);
      await setBit(c.msg.guildId, "antiraid", v);
      return c.msg.reply(`antiraid is ${v ? "on" : "off"}.`);
    },
  },
  {
    name: "joingate", module: M, perms: SV,
    run: async (c) => {
      if (c.args[0] === "off") {
        await setBit(c.msg.guildId, "joingate", 0);
        return c.msg.reply("join gate is off.");
      }
      const ms = parseDuration(c.args[0]);
      if (!ms) return c.msg.reply("minimum account age, like `7d`, or `off`.");
      await setBit(c.msg.guildId, "joingate", ms);
      return c.msg.reply(`accounts younger than ${humanDuration(ms)} are turned away.`);
    },
  },
  {
    name: "verify setup", module: M, perms: SV,
    run: async (c) => {
      let id = idFrom(c.args[0]);
      if (!id) id = (await c.msg.guild.roles.create({ name: "verified", reason: "pup verify" })).id;
      await setBit(c.msg.guildId, "verify:role", id);
      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(new ButtonBuilder().setCustomId("verify").setLabel("verify me").setStyle(ButtonStyle.Success));
      await (c.msg.channel as TextChannel).send({ embeds: [embed("verify", "press the button to get in.")], components: [row] });
    },
  },
  {
    name: "quarantine", module: M, perms: P.ModerateMembers,
    run: async (c) => {
      const m = await resolveMember(c.msg.guild, c.args[0]);
      if (!m) return c.msg.reply("who?");
      if (m.id === c.msg.guild.ownerId || m.permissions.has(P.Administrator)) return c.msg.reply("not that one.");
      const role = await quarantineRole(c.msg.guild);
      const keep = m.roles.cache.filter((r) => r.id !== c.msg.guildId && !r.managed).map((r) => r.id);
      await kvSet(`quar:${c.msg.guildId}:${m.id}`, keep);
      await m.roles.set([role.id], c.args.slice(1).join(" ") || "quarantine");
      return c.msg.reply(`${m.user.tag} is parked.`);
    },
  },
  {
    name: "unquarantine", module: M, perms: P.ModerateMembers,
    run: async (c) => {
      const m = await resolveMember(c.msg.guild, c.args[0]);
      if (!m) return c.msg.reply("who?");
      const keep = (await kvGet<string[]>(`quar:${c.msg.guildId}:${m.id}`)) ?? [];
      await m.roles.set(keep);
      await kvDel(`quar:${c.msg.guildId}:${m.id}`);
      return c.msg.reply(`${m.user.tag} has their roles back.`);
    },
  },
  {
    name: "lockdown", module: M, perms: P.Administrator,
    run: async (c) => {
      const lock = c.args[0] === "start";
      if (!lock && c.args[0] !== "end") return c.msg.reply("`lockdown start` or `lockdown end`.");
      const n = await setLockdown(c.msg.guild, lock);
      return c.msg.reply(lock ? `locked ${n} channels.` : `opened ${n} channels.`);
    },
  },
  flag("antiinvite", "anti invite"),
  flag("antispam", "anti spam"),
  {
    name: "filter add", module: M, perms: SV,
    run: async (c) => {
      const w = c.rest.toLowerCase().trim();
      if (!w) return c.msg.reply("which word?");
      await setBit(c.msg.guildId, "filter:words", [...new Set([...bit<string[]>(c.settings, "filter:words", []), w])]);
      await c.msg.delete().catch(() => null);
      return (c.msg.channel as TextChannel).send("added to the filter.");
    },
  },
  {
    name: "filter links", module: M, perms: SV,
    run: async (c) => {
      const cur = bit<{ on: boolean; allow: string[] }>(c.settings, "filter:links", { on: false, allow: [] });
      if (c.args[0] === "allow" && c.args[1]) {
        cur.allow = [...new Set([...cur.allow, c.args[1].toLowerCase()])];
        await setBit(c.msg.guildId, "filter:links", cur);
        return c.msg.reply(`${c.args[1]} is allowed.`);
      }
      const v = onOff(c.args[0]);
      if (v === null) return c.msg.reply(`link filter is ${cur.on ? "on" : "off"}. allowed: ${cur.allow.join(", ") || "none"}.`);
      await setBit(c.msg.guildId, "filter:links", { ...cur, on: v });
      return c.msg.reply(`link filter is ${v ? "on" : "off"}.`);
    },
  },
  {
    name: "maxmentions", module: M, perms: SV,
    run: async (c) => {
      const n = Number(c.args[0]);
      if (!Number.isInteger(n) || n < 0) return c.msg.reply("a number, or 0 for off.");
      await setBit(c.msg.guildId, "maxmentions", n);
      return c.msg.reply(n ? `more than ${n} mentions gets deleted.` : "mention limit is off.");
    },
  },
  {
    name: "altcheck", module: M, perms: P.ModerateMembers,
    run: async (c) => {
      const m = await resolveMember(c.msg.guild, c.args[0]);
      if (!m) return c.msg.reply("who?");
      const age = Date.now() - m.user.createdTimestamp;
      const flags = [age < 7 * 86400_000 && "account is under a week old", !m.user.avatar && "default avatar", !m.user.banner && age < 30 * 86400_000 && "young with no banner"].filter(Boolean);
      return c.msg.reply({ embeds: [embed(`altcheck: ${m.user.tag}`, `created ${ts(m.user.createdTimestamp)}\n${flags.length ? flags.map((f) => `- ${f}`).join("\n") : "looks like a normal account."}`)] });
    },
  },
];

function register(client: Client): void {
  client.on("messageCreate", async (msg) => {
    if (!msg.inGuild() || msg.author.bot || !msg.member) return;
    const s = await getSettings(msg.guildId);
    if (off(s) || msg.member.permissions.has(P.ManageMessages)) return;
    const strike = async (why: string, mute = 0) => {
      await msg.delete().catch(() => null);
      if (mute) await msg.member?.timeout(mute, why).catch(() => null);
      await (msg.channel as TextChannel).send(`${msg.author}, ${why}.`).then((m) => setTimeout(() => m.delete().catch(() => null), 5000)).catch(() => null);
      await logTo(msg.guild, s, "modlog", embed("automod", `${msg.author} ${why}`));
    };
    if (snows(dv(s, M, "exempt", [])).some((r) => msg.member?.roles.cache.has(r))) return;
    const act = dv<string>(s, M, "filteract", "delete");
    const mute = act === "timeout" ? 600_000 : 0;
    if (dashOn(s, M, "caps", false) && msg.content.length >= 10 && msg.content.replace(/[^A-Za-z]/g, "").length >= 8 && msg.content.replace(/[^A-Z]/g, "").length / msg.content.replace(/[^A-Za-z]/g, "").length > 0.7) return strike("no shouting", mute);
    if (dashOn(s, M, "links", false) && /https?:\/\//i.test(msg.content)) return strike("links are off here", mute);
    if (prot(s, "antiinvite", "invites") && /(discord\.gg|discord(app)?\.com\/invite)\/\w+/i.test(msg.content)) return strike("no invite links here", mute);
    const max = bit(s, "maxmentions", 0) || (dashOn(s, M, "mentions", false) ? Number(dv(s, M, "maxmentions", 5)) : 0);
    if (max && msg.mentions.users.size > max) return strike("too many mentions", 600_000);
    const words = [...bit<string[]>(s, "filter:words", []), ...dv<string[]>(s, M, "badwords", []).map((w) => String(w).toLowerCase())];
    const low = msg.content.toLowerCase();
    if (words.some((w) => w && low.includes(w))) return strike("that word is filtered", mute);
    const lf = bit<{ on: boolean; allow: string[] }>(s, "filter:links", { on: false, allow: [] });
    if (lf.on) {
      for (const m of msg.content.matchAll(/https?:\/\/([^\s/]+)/gi)) {
        const host = (m[1] ?? "").toLowerCase();
        if (!lf.allow.some((a) => host === a || host.endsWith(`.${a}`))) return strike("that link is not allowed");
      }
    }
    if (prot(s, "antispam", "spam")) {
      const k = `${msg.guildId}:${msg.author.id}`;
      const now = Date.now();
      const list = [...(spam.get(k) ?? []).filter((t) => now - t < 5000), now];
      spam.set(k, list);
      if (list.length >= 6) {
        spam.delete(k);
        return strike("slow down, that is spam", 300_000);
      }
    }
  });

  client.on("guildMemberAdd", async (m: GuildMember) => {
    const s = await getSettings(m.guild.id);
    if (off(s)) return;
    const gate = bit(s, "joingate", 0) || (dashOn(s, M, "gate", false) ? Number(dv(s, M, "age", 3)) * 86400_000 : 0);
    if (gate && Date.now() - m.user.createdTimestamp < gate) {
      await m.send(`${m.guild.name} only lets in accounts older than ${humanDuration(gate)}. come back later.`).catch(() => null);
      await m.kick("join gate").catch(() => null);
      return logTo(m.guild, s, "modlog", embed("join gate", `turned away ${m.user.tag}`));
    }
    if (prot(s, "antiraid", "raid")) {
      const [count, secs] = (bit<number[]>(s, "antiraid:t", [Number(dv(s, M, "joins", 8)), 10]) as [number, number]);
      const now = Date.now();
      const list = [...(joins.get(m.guild.id) ?? []).filter((t) => now - t < secs * 1000), now];
      joins.set(m.guild.id, list);
      if (list.length >= count && !raidUntil.has(m.guild.id)) {
        raidUntil.set(m.guild.id, now + 600_000);
        await logTo(m.guild, s, "modlog", embed("raid mode", "too many joins at once. new members are kicked for ten minutes."));
      }
      if ((raidUntil.get(m.guild.id) ?? 0) > now) await m.kick("antiraid").catch(() => null);
      else raidUntil.delete(m.guild.id);
    }
  });

  const nuke = async (guild: Guild, type: AuditLogEvent) => {
    const s = await getSettings(guild.id);
    if (off(s) || !prot(s, "antinuke", "nuke")) return;
    const log = (await guild.fetchAuditLogs({ type, limit: 1 }).catch(() => null))?.entries.first();
    const who = log?.executor;
    if (!who || who.id === guild.ownerId || who.id === guild.client.user.id || bit<string[]>(s, "antinuke:wl", []).includes(who.id)) return;
    const trusted = snows(dv(s, M, "trusted", []));
    if (trusted.length && (await guild.members.fetch(who.id).catch(() => null))?.roles.cache.some((r) => trusted.includes(r.id))) return;
    const now = Date.now();
    const list = [...(nukes.get(who.id) ?? []).filter((t) => now - t < 10_000), now];
    nukes.set(who.id, list);
    if (list.length < (type === AuditLogEvent.MemberBanAdd ? Number(dv(s, M, "bans", 3)) : Number(dv(s, M, "chdel", 3)))) return;
    nukes.delete(who.id);
    const m = await guild.members.fetch(who.id).catch(() => null);
    await m?.roles.set([], "antinuke").catch(() => null);
    await logTo(guild, s, "modlog", embed("antinuke", `${who.tag} did too much, too fast. their roles are gone.`));
  };
  client.on("guildBanAdd", (b) => void nuke(b.guild, AuditLogEvent.MemberBanAdd));
  client.on("channelDelete", (ch) => "guild" in ch && void nuke(ch.guild, AuditLogEvent.ChannelDelete));

  client.on("interactionCreate", async (i) => {
    if (!i.isButton() || i.customId !== "verify" || !i.inCachedGuild()) return;
    const id = bit<string | null>(await getSettings(i.guildId), "verify:role", null);
    if (!id) return void i.reply({ content: "verification is not set up.", ephemeral: true });
    await i.member.roles.add(id).catch(() => null);
    await i.reply({ content: "you are in. welcome!", ephemeral: true });
  });
}

export const security: Toy = { commands, register };
