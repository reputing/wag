import { PermissionFlagsBits, type GuildMember } from "discord.js";
import { bit, getSettings, setBit, type Settings } from "../api.js";
import type { Cmd } from "../types.js";
import { dv, memberVars, on, render, snow, snows } from "../dash.js";
import { embed, idFrom } from "../util.js";

const M = "welcome";
const SV = PermissionFlagsBits.ManageGuild;

export function fill(text: string, m: GuildMember): string {
  return text
    .replaceAll("{user}", m.toString())
    .replaceAll("{name}", m.user.username)
    .replaceAll("{server}", m.guild.name)
    .replaceAll("{count}", String(m.guild.memberCount));
}

const VARS = "{user} mention, {name} username, {server} server name, {count} member count";

async function say(m: GuildMember, s: Settings, kind: "welcome" | "goodbye"): Promise<void> {
  const dashCh = snow(dv(s, "welcome", "wchannel", ""));
  const ch = dashCh ?? bit<string | null>(s, `${kind}:channel`, null);
  if (!ch) return;
  if (dashCh && !on(s, "welcome", kind === "welcome" ? "send" : "bye", true)) return;
  const channel = await m.guild.channels.fetch(ch).catch(() => null);
  if (!channel?.isTextBased()) return;
  const dash = dashCh ? render(dv(s, "welcome", kind === "welcome" ? "wmsg" : "bmsg", null), memberVars(m)) : null;
  if (dash) return void (await channel.send(dash).catch(() => null));
  const text = bit<string>(s, `${kind}:text`, kind === "welcome" ? "welcome to {server}, {user}!" : "{name} left {server}.");
  await channel.send({ content: kind === "welcome" ? fill(text, m) : undefined, embeds: kind === "goodbye" ? [embed("goodbye", fill(text, m))] : [] }).catch(() => null);
}

/** called by the gateway when someone joins */
export async function onJoin(m: GuildMember): Promise<void> {
  const s = await getSettings(m.guild.id);
  if (s.modules?.welcome?.enabled === false) return;
  await say(m, s, "welcome");
  const roles = [...new Set([...bit<string[]>(s, "autorole:roles", []), ...snows(dv(s, "roles", "autoroles", []))])];
  const botRole = snow(dv(s, "roles", "botroles", [] as string[])[0]) ?? bit<string | null>(s, "autorole:bots", null);
  const give = m.user.bot ? (botRole ? [botRole] : []) : roles;
  if (give.length) await m.roles.add(give).catch(() => null);
  const dm = bit<string | null>(s, "joindm", null);
  if (dm && !m.user.bot) await m.send(fill(dm, m)).catch(() => null);
}

export async function onLeave(m: GuildMember): Promise<void> {
  const s = await getSettings(m.guild.id);
  if (s.modules?.welcome?.enabled === false) return;
  await say(m, s, "goodbye");
}

const setup = (kind: "welcome" | "goodbye"): Cmd["run"] => async (c) => {
  const id = idFrom(c.args[0]);
  if (!id) return c.msg.reply(`\`${c.prefix}${kind} setup #channel your message\`. variables: ${VARS}`);
  await setBit(c.msg.guildId, `${kind}:channel`, id);
  const text = c.args.slice(1).join(" ");
  if (text) await setBit(c.msg.guildId, `${kind}:text`, text);
  return c.msg.reply(`${kind} messages go to <#${id}>.`);
};

export const welcome: Cmd[] = [
  { name: "welcome setup", module: M, perms: SV, run: setup("welcome") },
  { name: "goodbye setup", module: M, perms: SV, run: setup("goodbye") },
  { name: "welcome variables", module: M, run: (c) => c.msg.reply(VARS) },
  {
    name: "welcome test", module: M, perms: SV,
    run: async (c) => {
      if (c.msg.member) await say(c.msg.member, c.settings, "welcome");
    },
  },
  {
    name: "autorole add", module: M, perms: PermissionFlagsBits.ManageRoles,
    run: async (c) => {
      const id = idFrom(c.args[0]);
      if (!id) return c.msg.reply("mention a role.");
      const cur = bit<string[]>(c.settings, "autorole:roles", []);
      await setBit(c.msg.guildId, "autorole:roles", [...new Set([...cur, id])]);
      return c.msg.reply("new members get that role.");
    },
  },
  {
    name: "autorole remove", module: M, perms: PermissionFlagsBits.ManageRoles,
    run: async (c) => {
      const id = idFrom(c.args[0]);
      const cur = bit<string[]>(c.settings, "autorole:roles", []);
      await setBit(c.msg.guildId, "autorole:roles", cur.filter((r) => r !== id));
      return c.msg.reply("done.");
    },
  },
  {
    name: "autorole bots", module: M, perms: PermissionFlagsBits.ManageRoles,
    run: async (c) => {
      const id = idFrom(c.args[0]);
      if (!id) return c.msg.reply("mention a role.");
      await setBit(c.msg.guildId, "autorole:bots", id);
      return c.msg.reply("bots get that role.");
    },
  },
  {
    name: "joindm", module: M, perms: SV,
    run: async (c) => {
      await setBit(c.msg.guildId, "joindm", c.rest || null);
      return c.msg.reply(c.rest ? "new members get that dm." : "join dm is off.");
    },
  },
];
