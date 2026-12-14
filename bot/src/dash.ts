import { EmbedBuilder } from "discord.js";
import type { Settings } from "./api.js";

/** a value the dashboard saved for a toy, or the fallback while it is unset */
export function dv<T>(s: Settings, mod: string, key: string, def: T): T {
  const v = s.modules?.[mod]?.values?.[key];
  return v === undefined || v === null || v === "" ? def : (v as T);
}

export const snow = (v: unknown): string | null => (typeof v === "string" && /^\d{15,22}$/.test(v) ? v : null);
export const snows = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => snow(x) !== null) : []);

/** is a dashboard switch on. A switch nobody touched counts as its default. */
export const on = (s: Settings, mod: string, key: string, def = false): boolean => dv<boolean>(s, mod, key, def) === true;

interface MessageValue {
  content?: string;
  embed?: boolean;
  title?: string;
  description?: string;
  color?: string;
  footer?: string;
}

export type Vars = Record<string, string | number>;

export function fillVars(text: string, vars: Vars): string {
  return text.replace(/\{([\w.]+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** what the dashboard's message builder saved, turned into something discord can send */
export function render(v: unknown, vars: Vars): { content?: string; embeds?: EmbedBuilder[] } | null {
  if (!v || typeof v !== "object") return null;
  const m = v as MessageValue;
  const out: { content?: string; embeds?: EmbedBuilder[] } = {};
  if (m.content) out.content = fillVars(m.content, vars);
  if (m.embed && (m.title || m.description)) {
    const e = new EmbedBuilder();
    if (m.title) e.setTitle(fillVars(m.title, vars).slice(0, 256));
    if (m.description) e.setDescription(fillVars(m.description, vars).slice(0, 4000));
    if (m.color && /^#?[0-9a-f]{6}$/i.test(m.color)) e.setColor(parseInt(m.color.replace("#", ""), 16));
    if (m.footer) e.setFooter({ text: fillVars(m.footer, vars).slice(0, 2000) });
    out.embeds = [e];
  }
  return out.content || out.embeds ? out : null;
}

export function memberVars(m: { toString(): string; user: { username: string }; guild: { name: string; memberCount: number } }, extra: Vars = {}): Vars {
  return { user: m.toString(), "user.name": m.user.username, name: m.user.username, server: m.guild.name, "server.members": m.guild.memberCount, count: m.guild.memberCount, ...extra };
}
