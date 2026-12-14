import { ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits as P, StringSelectMenuBuilder, type Client, type TextChannel } from "discord.js";
import { bit, getSettings, kvDel, kvGet, kvList, kvSet, setBit } from "../api.js";
import type { Cmd, Toy } from "../types.js";
import { embed, idFrom, parseDuration, humanDuration, resolveMember } from "../util.js";
import { on } from "../dash.js";

const M = "roles";
const MR = P.ManageRoles;

const roleOf = (c: { msg: { guild: import("discord.js").Guild } }, arg: string | undefined) => {
  const id = idFrom(arg);
  return id ? c.msg.guild.roles.cache.get(id) : undefined;
};

/** can pup and the author hand out this role */
function givable(msgMemberPos: number, ownerId: string, authorId: string, role: import("discord.js").Role): string | null {
  const me = role.guild.members.me;
  if (role.managed || role.id === role.guild.id) return "that role can not be handed out.";
  if (me && role.position >= me.roles.highest.position) return "that role is above pup. move pup's role higher.";
  if (authorId !== ownerId && role.position >= msgMemberPos) return "that role is at or above yours.";
  return null;
}

const commands: Cmd[] = [
  {
    name: "reactionrole add", module: M, perms: MR,
    run: async (c) => {
      const ch = idFrom(c.args[0]);
      const msgId = c.args[1];
      const emoji = c.args[2];
      const role = roleOf(c, c.args[3]);
      if (!ch || !msgId || !emoji || !role) return c.msg.reply("`reactionrole add #channel message_id :emoji: @role`");
      const target = (await c.msg.guild.channels.fetch(ch).catch(() => null)) as TextChannel | null;
      const m = await target?.messages.fetch(msgId).catch(() => null);
      if (!m) return c.msg.reply("i can not find that message.");
      await m.react(emoji).catch(() => null);
      const key = emoji.replace(/^<a?:|>$/g, "").split(":").pop() ?? emoji;
      await kvSet(`rr:${msgId}:${key}`, role.id);
      return c.msg.reply("done. reacting gives the role.");
    },
  },
  {
    name: "buttonrole add", module: M, perms: MR,
    run: async (c) => {
      const msgId = c.args[0];
      const role = roleOf(c, c.args[1]);
      const label = c.args.slice(2).join(" ") || role?.name;
      if (!msgId || !role || !label) return c.msg.reply("`buttonrole add message_id @role label` in the same channel as the message.");
      const m = await c.msg.channel.messages.fetch(msgId).catch(() => null);
      if (!m || m.author.id !== c.msg.client.user.id) return c.msg.reply("that has to be a message from pup. use `embed send` or `say` first.");
      const rows = m.components.map((r) => ActionRowBuilder.from<ButtonBuilder>(r as never));
      const last = rows.at(-1);
      const btn = new ButtonBuilder().setCustomId(`br:${role.id}`).setLabel(label.slice(0, 80)).setStyle(ButtonStyle.Secondary);
      if (last && last.components.length < 5) last.addComponents(btn);
      else rows.push(new ActionRowBuilder<ButtonBuilder>().addComponents(btn));
      await m.edit({ components: rows });
      return c.msg.reply("button added.");
    },
  },
  {
    name: "rolemenu create", module: M, perms: MR,
    run: async (c) => {
      const roles = [...c.msg.mentions.roles.values()].slice(0, 25);
      if (!roles.length) return c.msg.reply("mention the roles for the menu: `rolemenu create @a @b @c`");
      const menu = new StringSelectMenuBuilder().setCustomId("rm").setPlaceholder("pick your roles").setMinValues(0).setMaxValues(roles.length).addOptions(roles.map((r) => ({ label: r.name.slice(0, 100), value: r.id })));
      await (c.msg.channel as TextChannel).send({ embeds: [embed("pick your roles")], components: [new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu)] });
    },
  },
  {
    name: "role", module: M, perms: MR,
    run: async (c) => {
      const m = await resolveMember(c.msg.guild, c.args[0]);
      const r = roleOf(c, c.args[1]);
      if (!m || !r) return c.msg.reply("`role @user @role` toggles it.");
      const why = givable(c.msg.member?.roles.highest.position ?? 0, c.msg.guild.ownerId, c.msg.author.id, r);
      if (why) return c.msg.reply(why);
      if (m.roles.cache.has(r.id)) {
        await m.roles.remove(r);
        return c.msg.reply(`took ${r.name} from ${m.user.tag}.`);
      }
      await m.roles.add(r);
      return c.msg.reply(`gave ${r.name} to ${m.user.tag}.`);
    },
  },
  {
    name: "temprole", module: M, perms: MR,
    run: async (c) => {
      const m = await resolveMember(c.msg.guild, c.args[0]);
      const r = roleOf(c, c.args[1]);
      const ms = parseDuration(c.args[2]);
      if (!m || !r || !ms) return c.msg.reply("`temprole @user @role 1d`");
      const why = givable(c.msg.member?.roles.highest.position ?? 0, c.msg.guild.ownerId, c.msg.author.id, r);
      if (why) return c.msg.reply(why);
      await m.roles.add(r);
      const at = Date.now() + ms;
      await kvSet(`temprole:${at}:${m.id}:${r.id}`, { guild: c.msg.guildId, user: m.id, role: r.id }, at);
      return c.msg.reply(`${m.user.tag} has ${r.name} for ${humanDuration(ms)}.`);
    },
  },
  {
    name: "stickyrole", module: M, perms: MR,
    run: async (c) => {
      const r = roleOf(c, c.args[0]);
      if (!r) return c.msg.reply("mention a role.");
      const cur = bit<string[]>(c.settings, "sticky:roles", []);
      const on = !cur.includes(r.id);
      await setBit(c.msg.guildId, "sticky:roles", on ? [...cur, r.id] : cur.filter((x) => x !== r.id));
      return c.msg.reply(on ? `${r.name} comes back when people rejoin.` : `${r.name} is no longer sticky.`);
    },
  },
  {
    name: "selfrole add", module: M, perms: MR,
    run: async (c) => {
      const r = roleOf(c, c.args[0]);
      if (!r) return c.msg.reply("mention a role.");
      const why = givable(c.msg.member?.roles.highest.position ?? 0, c.msg.guild.ownerId, c.msg.author.id, r);
      if (why) return c.msg.reply(why);
      await setBit(c.msg.guildId, "selfroles", [...new Set([...bit<string[]>(c.settings, "selfroles", []), r.id])]);
      return c.msg.reply(`anyone can take ${r.name} with \`${c.prefix}iam ${r.name}\`.`);
    },
  },
  {
    name: "iam", module: M,
    run: async (c) => selfRole(c, true),
  },
  {
    name: "iamnot", module: M,
    run: async (c) => selfRole(c, false),
  },
  {
    name: "roles", module: M,
    run: async (c) => {
      const ids = bit<string[]>(c.settings, "selfroles", []);
      const list = ids.map((i) => c.msg.guild.roles.cache.get(i)?.name).filter(Boolean);
      return c.msg.reply(list.length ? { embeds: [embed("roles you can take", list.join("\n"))] } : "no self roles yet.");
    },
  },
];

async function selfRole(c: import("../types.js").Ctx, add: boolean) {
  const name = c.rest.toLowerCase();
  const ids = bit<string[]>(c.settings, "selfroles", []);
  const r = ids.map((i) => c.msg.guild.roles.cache.get(i)).find((x) => x?.name.toLowerCase() === name);
  if (!r) return c.msg.reply(`no self role called that. see \`${c.prefix}roles\`.`);
  if (add) await c.msg.member?.roles.add(r);
  else await c.msg.member?.roles.remove(r);
  return c.msg.reply(add ? `you have ${r.name}.` : `${r.name} is gone.`);
}

function register(client: Client): void {
  const react = (add: boolean) => async (r: import("discord.js").MessageReaction | import("discord.js").PartialMessageReaction, u: import("discord.js").User | import("discord.js").PartialUser) => {
    if (u.bot || !r.message.guild) return;
    const key = r.emoji.id ?? r.emoji.name ?? "";
    const role = await kvGet<string>(`rr:${r.message.id}:${key}`);
    if (!role) return;
    const m = await r.message.guild.members.fetch(u.id).catch(() => null);
    if (add) await m?.roles.add(role).catch(() => null);
    else await m?.roles.remove(role).catch(() => null);
  };
  client.on("messageReactionAdd", react(true));
  client.on("messageReactionRemove", react(false));

  client.on("interactionCreate", async (i) => {
    if (!i.inCachedGuild()) return;
    if (i.isButton() && i.customId.startsWith("br:")) {
      const id = i.customId.slice(3);
      const has = i.member.roles.cache.has(id);
      await (has ? i.member.roles.remove(id) : i.member.roles.add(id)).catch(() => null);
      await i.reply({ content: has ? "role removed." : "role added.", ephemeral: true });
    }
    if (i.isStringSelectMenu() && i.customId === "rm") {
      const all = (i.component.options ?? []).map((o) => o.value);
      const keep = i.member.roles.cache.filter((r) => !all.includes(r.id)).map((r) => r.id);
      await i.member.roles.set([...keep, ...i.values]).catch(() => null);
      await i.reply({ content: "roles updated.", ephemeral: true });
    }
  });

  client.on("guildMemberRemove", async (m) => {
    const ss = await getSettings(m.guild.id);
    const sticky = bit<string[]>(ss, "sticky:roles", []);
    const all = on(ss, "roles", "sticky", false);
    const mine = m.roles?.cache.filter((r) => r.id !== m.guild.id && !r.managed && (all || sticky.includes(r.id))).map((r) => r.id) ?? [];
    if (mine.length) await kvSet(`sticky:${m.guild.id}:${m.id}`, mine);
  });
  client.on("guildMemberAdd", async (m) => {
    const saved = await kvGet<string[]>(`sticky:${m.guild.id}:${m.id}`);
    if (saved) {
      await m.roles.add(saved).catch(() => null);
      await kvDel(`sticky:${m.guild.id}:${m.id}`);
    }
  });
}

async function tick(client: Client): Promise<void> {
  for (const r of await kvList("temprole:", Date.now())) {
    const v = JSON.parse(r.v) as { guild: string; user: string; role: string };
    const g = client.guilds.cache.get(v.guild);
    const m = await g?.members.fetch(v.user).catch(() => null);
    await m?.roles.remove(v.role).catch(() => null);
    await kvDel(r.k);
  }
}

export const roles: Toy = { commands, register, tick };
