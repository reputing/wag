import { EmbedBuilder, type Guild, type GuildMember, type Message } from "discord.js";

/** pup's colour, the cherry from the site */
export const CHERRY = 0xff6b86;

export function embed(title: string, description?: string): EmbedBuilder {
  const e = new EmbedBuilder().setColor(CHERRY).setTitle(title);
  if (description) e.setDescription(description);
  return e;
}

const UNITS: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400, w: 604800 };

/** "10m", "2h", "1d", "1w" into milliseconds, or null when it is not a duration */
export function parseDuration(text: string | undefined): number | null {
  const m = /^(\d+)\s*([smhdw])$/i.exec(text ?? "");
  if (!m) return null;
  const unit = UNITS[(m[2] ?? "").toLowerCase()];
  return unit ? Number(m[1]) * unit * 1000 : null;
}

export function humanDuration(ms: number): string {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.round(s / 60)}m`;
  if (s < 86400) return `${Math.round(s / 3600)}h`;
  return `${Math.round(s / 86400)}d`;
}

const ID = /^<?[@#&!]*(\d{15,22})>?$/;

export function idFrom(arg: string | undefined): string | null {
  const m = ID.exec(arg ?? "");
  return m?.[1] ?? null;
}

export async function resolveMember(guild: Guild, arg: string | undefined): Promise<GuildMember | null> {
  const id = idFrom(arg);
  if (!id) return null;
  return guild.members.fetch(id).catch(() => null);
}

/** the first argument that looks like a user or id, falling back to the author */
export async function memberOrSelf(msg: Message<true>, arg: string | undefined): Promise<GuildMember | null> {
  if (!arg) return msg.member;
  return resolveMember(msg.guild, arg);
}

export function ts(ms: number, style: "R" | "f" | "D" = "R"): string {
  return `<t:${Math.floor(ms / 1000)}:${style}>`;
}

export function clip(text: string, n: number): string {
  return text.length > n ? `${text.slice(0, n - 1)}...` : text;
}

/** "on" / "off" into true / false, anything else null */
export function onOff(arg: string | undefined): boolean | null {
  const a = (arg ?? "").toLowerCase();
  return a === "on" ? true : a === "off" ? false : null;
}

export function xid(arg: string | undefined): string | null {
  return idFrom(arg);
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
