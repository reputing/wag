import { ChannelType, PermissionFlagsBits as P, type Client, type Message, type PartialMessage } from "discord.js";
import { bit, getSettings, setBit } from "../api.js";
import { logTo } from "../logging.js";
import type { Cmd, Toy } from "../types.js";
import { embed, idFrom } from "../util.js";
import { logging } from "./community.js";

const M = "trail";
const SV = P.ManageGuild;
const KINDS = ["messages", "modlog", "joinlog", "voicelog"] as const;

const commands: Cmd[] = [
  ...logging,
  {
    name: "voicelog", module: M, perms: SV,
    run: async (c) => {
      const id = idFrom(c.args[0]);
      if (!id) return c.msg.reply("which channel?");
      await setBit(c.msg.guildId, "log:voicelog", id);
      return c.msg.reply(`voice activity goes to <#${id}>.`);
    },
  },
  {
    name: "logs setup", module: M, perms: P.ManageChannels,
    run: async (c) => {
      const g = c.msg.guild;
      const cat = await g.channels.create({ name: "pup logs", type: ChannelType.GuildCategory, permissionOverwrites: [{ id: g.roles.everyone, deny: [P.ViewChannel] }] });
      for (const k of KINDS) {
        const ch = await g.channels.create({ name: k === "messages" ? "message-logs" : k.replace("log", "-log"), type: ChannelType.GuildText, parent: cat.id });
        await setBit(g.id, `log:${k}`, ch.id);
      }
      return c.msg.reply("made a private category with a channel for every log. rename or move them however you like.");
    },
  },
  {
    name: "logs set", module: M, perms: SV,
    run: async (c) => {
      const kind = c.args[0] as (typeof KINDS)[number];
      const id = idFrom(c.args[1]);
      if (!KINDS.includes(kind) || !id) return c.msg.reply(`\`logs set ${KINDS.join("|")} #channel\``);
      await setBit(c.msg.guildId, `log:${kind}`, id);
      return c.msg.reply(`${kind} go to <#${id}>.`);
    },
  },
  {
    name: "logs ignore", module: M, perms: SV,
    run: async (c) => {
      const id = idFrom(c.args[0]);
      if (!id) return c.msg.reply("a channel or a member.");
      const cur = bit<string[]>(c.settings, "log:ignore", []);
      const on = !cur.includes(id);
      await setBit(c.msg.guildId, "log:ignore", on ? [...cur, id] : cur.filter((x) => x !== id));
      return c.msg.reply(on ? "ignored." : "logging it again.");
    },
  },
  {
    name: "logs list", module: M, perms: SV,
    run: async (c) => c.msg.reply({ embeds: [embed("logs", KINDS.map((k) => `**${k}**  ${bit<string | null>(c.settings, `log:${k}`, null) ? `<#${bit<string>(c.settings, `log:${k}`, "")}>` : "not set"}`).join("\n"))] }),
  },
];

function register(client: Client): void {
  const skip = (m: Message | PartialMessage, ignore: string[]) => !m.guild || m.author?.bot || ignore.includes(m.channelId) || (m.author && ignore.includes(m.author.id));
  client.on("messageDelete", async (m) => {
    if (!m.guild) return;
    const s = await getSettings(m.guild.id);
    if (skip(m, bit<string[]>(s, "log:ignore", [])) || !m.content) return;
    await logTo(m.guild, s, "messages", embed("message deleted", `${m.author} in <#${m.channelId}>\n${m.content.slice(0, 1500)}`));
  });
  client.on("messageUpdate", async (a, b) => {
    if (!a.guild || a.content === b.content) return;
    const s = await getSettings(a.guild.id);
    if (skip(a, bit<string[]>(s, "log:ignore", [])) || !a.content || !b.content) return;
    await logTo(a.guild, s, "messages", embed("message edited", `${a.author} in <#${a.channelId}>\nbefore: ${a.content.slice(0, 900)}\nafter: ${b.content.slice(0, 900)}`));
  });
}

export const logs: Toy = { commands, register };
