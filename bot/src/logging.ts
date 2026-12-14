import type { EmbedBuilder, Guild, TextChannel } from "discord.js";
import { bit, type Settings } from "./api.js";
import { dv, snow } from "./dash.js";

/** where a kind of log goes: the dashboard's pick first, then what ,logs set saved */
export function logChannel(settings: Settings, kind: string): string | null {
  const events = dv<Record<string, string>>(settings, "trail", "events", {});
  const dash =
    kind === "modlog" ? snow(dv(settings, "guard", "modlog", "")) ?? snow(events.ban) :
    kind === "messages" ? snow(events.msgdelete) ?? snow(events.msgedit) :
    kind === "joinlog" ? snow(events.join) ?? snow(events.leave) :
    kind === "voicelog" ? snow(events.voice) : null;
  return dash ?? bit<string | null>(settings, `log:${kind}`, null);
}

/** send an embed to the channel saved for a log kind ("modlog", "messages", "joinlog", "voicelog") */
export async function logTo(guild: Guild, settings: Settings, kind: string, e: EmbedBuilder): Promise<void> {
  const id = logChannel(settings, kind);
  if (!id) return;
  const ch = (await guild.channels.fetch(id).catch(() => null)) as TextChannel | null;
  await ch?.send({ embeds: [e] }).catch(() => null);
}
