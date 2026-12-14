import { ActionRowBuilder, AttachmentBuilder, ButtonBuilder, ButtonStyle, ChannelType, PermissionFlagsBits as P, type Client, type TextChannel } from "discord.js";
import { bit, getSettings, kvDel, kvGet, kvSet, setBit } from "../api.js";
import type { Cmd, Ctx, Toy } from "../types.js";
import { dv, on, snow, snows } from "../dash.js";
import { embed, idFrom, resolveMember } from "../util.js";

const M = "tickets";
const SV = P.ManageGuild;

interface T { owner: string; claimed?: string; priority: string }

async function current(c: Ctx): Promise<{ t: T; ch: TextChannel } | null> {
  const t = await kvGet<T>(`ticket:${c.msg.channelId}`);
  if (!t) {
    await c.msg.reply("this is not a ticket channel.");
    return null;
  }
  return { t, ch: c.msg.channel as TextChannel };
}

const staffRoles = (s: import("../api.js").Settings): string[] => [...snows(dv(s, "tickets", "staff", [])), ...(snow(bit<string | null>(s, "ticket:staff", null)) ? [bit<string>(s, "ticket:staff", "")] : [])];
const isStaff = (c: Ctx) => c.msg.member?.permissions.has(P.ManageMessages) || staffRoles(c.settings).some((r) => c.msg.member?.roles.cache.has(r)) === true;

async function transcript(ch: TextChannel): Promise<AttachmentBuilder> {
  const all = [...(await ch.messages.fetch({ limit: 100 })).values()].reverse();
  const text = all.map((m) => `[${m.createdAt.toISOString()}] ${m.author.tag}: ${m.content}${m.attachments.size ? ` (${m.attachments.map((a) => a.url).join(" ")})` : ""}`).join("\n");
  return new AttachmentBuilder(Buffer.from(text || "empty"), { name: `${ch.name}.txt` });
}

async function closeTicket(ch: TextChannel, closer: string, reason: string, settings: import("../api.js").Settings) {
  const log = bit<string | null>(settings, "ticket:log", null);
  const file = await transcript(ch);
  const t = await kvGet<T>(`ticket:${ch.id}`);
  if (log) {
    const lc = (await ch.guild.channels.fetch(log).catch(() => null)) as TextChannel | null;
    await lc?.send({ embeds: [embed(`closed ${ch.name}`, `by <@${closer}>${t ? `\nopened by <@${t.owner}>` : ""}\n${reason || "no reason given"}`)], files: [file] }).catch(() => null);
  }
  await kvDel(`ticket:${ch.id}`);
  await ch.send("closing in 5 seconds.");
  setTimeout(() => ch.delete().catch(() => null), 5000);
}

const commands: Cmd[] = [
  {
    name: "ticket setup", module: M, perms: SV,
    run: async (c) => {
      const g = c.msg.guild;
      const cat = await g.channels.create({ name: "tickets", type: ChannelType.GuildCategory, permissionOverwrites: [{ id: g.roles.everyone, deny: [P.ViewChannel] }] });
      const log = await g.channels.create({ name: "ticket-logs", type: ChannelType.GuildText, parent: cat.id });
      await setBit(g.id, "ticket:category", cat.id);
      await setBit(g.id, "ticket:log", log.id);
      return c.msg.reply(`set up. set who answers with \`${c.prefix}ticket staff @role\`, then \`${c.prefix}ticket panel #channel\`.`);
    },
  },
  {
    name: "ticket staff", module: M, perms: SV,
    run: async (c) => {
      const id = idFrom(c.args[0]);
      if (!id) return c.msg.reply("mention the staff role.");
      await setBit(c.msg.guildId, "ticket:staff", id);
      return c.msg.reply("that role sees every ticket.");
    },
  },
  {
    name: "ticket panel", module: M, perms: SV,
    run: async (c) => {
      const id = idFrom(c.args[0]) ?? snow(dv(c.settings, "tickets", "pchannel", "")) ?? c.msg.channelId;
      const ch = (await c.msg.guild.channels.fetch(id).catch(() => null)) as TextChannel | null;
      if (!ch?.isTextBased()) return c.msg.reply("which channel?");
      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(new ButtonBuilder().setCustomId("ticket:open").setLabel("open a ticket").setStyle(ButtonStyle.Primary));
      await ch.send({ embeds: [embed("need a hand?", "press the button and a private channel opens for you and the staff.")], components: [row] });
    },
  },
  {
    name: "ticket close", module: M,
    run: async (c) => {
      const cur = await current(c);
      if (!cur) return;
      if (cur.t.owner !== c.msg.author.id && !isStaff(c)) return c.msg.reply("only staff or the opener can close this.");
      await closeTicket(cur.ch, c.msg.author.id, c.rest, c.settings);
    },
  },
  {
    name: "ticket add", module: M,
    run: async (c) => {
      const cur = await current(c);
      const m = await resolveMember(c.msg.guild, c.args[0]);
      if (!cur || !m) return cur && c.msg.reply("who?");
      if (!isStaff(c)) return c.msg.reply("staff only.");
      await cur.ch.permissionOverwrites.edit(m.id, { ViewChannel: true, SendMessages: true });
      return c.msg.reply(`added ${m.user.tag}.`);
    },
  },
  {
    name: "ticket remove", module: M,
    run: async (c) => {
      const cur = await current(c);
      const id = idFrom(c.args[0]);
      if (!cur || !id) return cur && c.msg.reply("who?");
      if (!isStaff(c)) return c.msg.reply("staff only.");
      await cur.ch.permissionOverwrites.delete(id);
      return c.msg.reply("removed.");
    },
  },
  {
    name: "ticket claim", module: M,
    run: async (c) => {
      const cur = await current(c);
      if (!cur) return;
      if (!isStaff(c)) return c.msg.reply("staff only.");
      await kvSet(`ticket:${cur.ch.id}`, { ...cur.t, claimed: c.msg.author.id });
      return c.msg.reply(`${c.msg.author} has this one.`);
    },
  },
  {
    name: "ticket rename", module: M,
    run: async (c) => {
      const cur = await current(c);
      if (!cur) return;
      if (!isStaff(c)) return c.msg.reply("staff only.");
      await cur.ch.setName(c.rest.slice(0, 90) || cur.ch.name);
      return c.msg.reply("renamed.");
    },
  },
  {
    name: "ticket transcript", module: M,
    run: async (c) => {
      const cur = await current(c);
      if (!cur) return;
      return c.msg.reply({ files: [await transcript(cur.ch)] });
    },
  },
  {
    name: "ticket priority", module: M,
    run: async (c) => {
      const cur = await current(c);
      const p = c.args[0];
      if (!cur) return;
      if (!isStaff(c)) return c.msg.reply("staff only.");
      if (!["low", "normal", "high"].includes(p ?? "")) return c.msg.reply("low, normal or high.");
      await kvSet(`ticket:${cur.ch.id}`, { ...cur.t, priority: p });
      await cur.ch.setName(`${p === "high" ? "high-" : p === "low" ? "low-" : ""}${cur.ch.name.replace(/^(high|low)-/, "")}`).catch(() => null);
      return c.msg.reply(`priority is ${p}.`);
    },
  },
];

function register(client: Client): void {
  client.on("interactionCreate", async (i) => {
    if (!i.isButton() || !i.inCachedGuild()) return;
    if (i.customId === "ticket:open") {
      const s = await getSettings(i.guildId);
      const parent = bit<string | null>(s, "ticket:category", null);
      const staffIds = staffRoles(s);
      const staff = staffIds[0] ?? null;
      const limit = Number(dv(s, "tickets", "limit", 2));
      const open = i.guild.channels.cache.filter((ch) => ch.name.includes(`-${i.user.username.toLowerCase().replace(/[^a-z0-9]/g, "")}`) && ch.name.startsWith("ticket")).size;
      if (open >= limit) return void i.reply({ content: `you already have ${open} open. close one first.`, ephemeral: true });
      const name = `ticket-${i.user.username}-${Math.floor(Math.random() * 900 + 100)}`.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 80);
      const ch = await i.guild.channels.create({
        name,
        type: ChannelType.GuildText,
        parent: parent ?? undefined,
        permissionOverwrites: [
          { id: i.guild.roles.everyone, deny: [P.ViewChannel] },
          { id: i.user.id, allow: [P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.AttachFiles] },
          { id: i.client.user.id, allow: [P.ViewChannel, P.SendMessages, P.ManageChannels] },
          ...staffIds.map((id) => ({ id, allow: [P.ViewChannel, P.SendMessages, P.ReadMessageHistory] })),
        ],
      });
      await kvSet(`ticket:${ch.id}`, { owner: i.user.id, priority: "normal" });
      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(new ButtonBuilder().setCustomId("ticket:close").setLabel("close").setStyle(ButtonStyle.Danger));
      await ch.send({ content: `${i.user}${staff ? ` <@&${staff}>` : ""}`, embeds: [embed("hi!", "tell us what is going on and someone will be along soon.")], components: [row] });
      return void i.reply({ content: `opened ${ch}`, ephemeral: true });
    }
    if (i.customId === "ticket:close") {
      const t = await kvGet<T>(`ticket:${i.channelId}`);
      if (!t) return;
      const s = await getSettings(i.guildId);
      await i.reply({ content: "closing.", ephemeral: true });
      await closeTicket(i.channel as TextChannel, i.user.id, "closed with the button", s);
    }
  });
}

export const tickets: Toy = { commands, register };
