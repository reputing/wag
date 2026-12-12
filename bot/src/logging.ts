import type { EmbedBuilder, Guild, TextChannel } from "discord.js";
import { bit, type Settings } from "./api.js";

/** send an embed to the channel saved for a log kind ("modlog", "joinlog") */
export async function logTo(guild: Guild, settings: Settings, kind: string, e: EmbedBuilder): Promise<void> {
  const id = bit<string | null>(settings, `log:${kind}`, null);
  if (!id) return;
  const ch = (await guild.channels.fetch(id).catch(() => null)) as TextChannel | null;
  await ch?.send({ embeds: [e] }).catch(() => null);
}
