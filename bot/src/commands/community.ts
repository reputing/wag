import { PermissionFlagsBits, type Message } from "discord.js";
import { bit, setBit } from "../api.js";
import type { Cmd } from "../types.js";
import { embed, idFrom } from "../util.js";

/** the last deleted and edited message per channel, kept in memory */
export const snipes = new Map<string, { author: string; content: string; at: number }>();
export const editSnipes = new Map<string, { author: string; before: string; after: string; at: number }>();

export function remember(deleted: Message): void {
  if (!deleted.content || deleted.author?.bot) return;
  snipes.set(deleted.channelId, { author: deleted.author?.tag ?? "someone", content: deleted.content, at: Date.now() });
}

const setChannel = (kind: string, label: string): Cmd["run"] => async (c) => {
  const id = idFrom(c.args[0]);
  if (!id) return c.msg.reply(`which channel? \`${c.prefix}${label} #channel\``);
  await setBit(c.msg.guildId, `log:${kind}`, id);
  return c.msg.reply(`${label} goes to <#${id}>.`);
};

const MS = PermissionFlagsBits.ManageMessages;
const SV = PermissionFlagsBits.ManageGuild;

export const logging: Cmd[] = [
  { name: "modlog", module: "trail", perms: SV, run: setChannel("modlog", "modlog") },
  { name: "joinlog", module: "trail", perms: SV, run: setChannel("joinlog", "joinlog") },
  {
    name: "snipe", aliases: ["s"], module: "trail", perms: MS,
    run: (c) => {
      const s = snipes.get(c.msg.channelId);
      return c.msg.reply(s ? { embeds: [embed(s.author, s.content)] } : "nothing to snipe.");
    },
  },
  {
    name: "editsnipe", aliases: ["es"], module: "trail", perms: MS,
    run: (c) => {
      const s = editSnipes.get(c.msg.channelId);
      return c.msg.reply(s ? { embeds: [embed(s.author, `before: ${s.before}\nafter: ${s.after}`)] } : "nothing to snipe.");
    },
  },
  {
    name: "clearsnipes", module: "trail", perms: MS,
    run: (c) => {
      snipes.delete(c.msg.channelId);
      editSnipes.delete(c.msg.channelId);
      return c.msg.reply("cleared.");
    },
  },
];

export { bit };
