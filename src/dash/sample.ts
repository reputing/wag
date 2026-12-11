import type { Tint } from "@/data/types";
import type { Channel, RoleItem, SampleActivity, SampleCase, SampleGuild, SampleMember, PreviewUser, CaseKind } from "@/dash/types";

/**
 * Everything the dashboard shows before there is a bot. It is all made up, it is all labelled "sample"
 * where people can see it, and it is deterministic, so the charts and tables look the same on every visit.
 * When the bot exists, the store in store.tsx swaps these for what Discord and the bot report.
 */

export const PREVIEW_USER: PreviewUser = { name: "mochi", tint: "pink" };

export const GUILDS: readonly SampleGuild[] = [
  { id: "mochis-den", name: "mochi’s den", initial: "m", tint: "pink", members: 1284, online: 312, role: "owner", pup: true, plus: false },
  { id: "pixel-pals", name: "pixel pals", initial: "p", tint: "sky", members: 342, online: 71, role: "admin", pup: true, plus: true },
  { id: "late-night-club", name: "late night club", initial: "l", tint: "lilac", members: 5120, online: 1294, role: "manager", pup: true, plus: false },
  { id: "tiny-garden", name: "tiny garden", initial: "t", tint: "mint", members: 58, online: 9, role: "owner", pup: false, plus: false },
];

export const GUILD_BY_ID: Readonly<Record<string, SampleGuild>> = Object.fromEntries(GUILDS.map((g) => [g.id, g]));

/* ---------------------------------------------------------------------------- channels and roles */

const t = (id: string, parent?: string): Channel => ({ id, name: id, kind: "text", ...(parent ? { parent } : {}) });
const v = (id: string, parent?: string): Channel => ({ id, name: id, kind: "voice", ...(parent ? { parent } : {}) });
const cat = (id: string): Channel => ({ id, name: id, kind: "category" });

export const CHANNELS: readonly Channel[] = [
  cat("info"),
  t("rules", "info"),
  t("welcome", "info"),
  t("announcements", "info"),
  cat("community"),
  t("general", "community"),
  t("memes", "community"),
  t("bot-commands", "community"),
  t("level-ups", "community"),
  t("starboard", "community"),
  t("polls", "community"),
  t("suggestions", "community"),
  t("game-night", "community"),
  cat("support"),
  t("tickets", "support"),
  t("transcripts", "support"),
  cat("staff"),
  t("mod-log", "staff"),
  t("member-log", "staff"),
  t("message-log", "staff"),
  t("voice-log", "staff"),
  t("staff-chat", "staff"),
  cat("voice"),
  v("lounge", "voice"),
  v("gaming", "voice"),
  v("music", "voice"),
  v("study", "voice"),
  v("join to create", "voice"),
];

export const CHANNEL_BY_ID: Readonly<Record<string, Channel>> = Object.fromEntries(CHANNELS.map((c) => [c.id, c]));

export const ROLES: readonly RoleItem[] = [
  { id: "admins", name: "admins", color: "#ff6b86", members: 3 },
  { id: "mods", name: "mods", color: "#5fb9ff", members: 9 },
  { id: "helpers", name: "helpers", color: "#6fd68a", members: 14 },
  { id: "vip", name: "vip", color: "#ffd84d", members: 61 },
  { id: "members", name: "members", color: "#b49bff", members: 1120 },
  { id: "newcomer", name: "newcomer", color: "#9aa5b1", members: 87 },
  { id: "muted", name: "muted", color: "#6b6b6b", members: 2 },
  { id: "level 5", name: "level 5", color: "#f0a85a", members: 540 },
  { id: "level 10", name: "level 10", color: "#e39a45", members: 233 },
  { id: "level 20", name: "level 20", color: "#c97b2a", members: 71 },
  { id: "level 30", name: "level 30", color: "#a85f14", members: 18 },
  { id: "bots", name: "bots", color: "#7289da", members: 6 },
];

export const ROLE_BY_ID: Readonly<Record<string, RoleItem>> = Object.fromEntries(ROLES.map((r) => [r.id, r]));

/* ---------------------------------------------------------------------------- people */

const NAMES = ["mochi", "biscuit", "pixel", "nori", "sprout", "bean", "juno", "pico", "ziggy", "taro", "miso", "kiko", "waffle", "pudding", "maple", "olive", "clover", "tofu", "boba", "sushi"] as const;
const TINTS: readonly Tint[] = ["pink", "sky", "butter", "mint", "lilac", "peach"];

export const MEMBERS: readonly SampleMember[] = NAMES.map((name, i) => ({ id: `u${i}`, name, tint: TINTS[i % TINTS.length] ?? "pink" }));

/* ---------------------------------------------------------------------------- a repeatable dice */

/** a small seeded random number generator, so "random" data is the same every time */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function seedOf(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}

/* ---------------------------------------------------------------------------- time series */

export interface Series {
  /** one value per day, oldest first */
  data: number[];
  total: number;
  /** percent change of the last seven days against the seven before */
  delta: number;
}

function series(guildId: string, salt: string, base: number, wobble: number, trend = 0): Series {
  const r = rng(seedOf(guildId + salt));
  const data = Array.from({ length: 30 }, (_, i) => {
    const week = 1 + 0.22 * Math.sin(((i % 7) / 7) * Math.PI * 2 + 1.2);
    const grow = 1 + trend * (i / 29);
    return Math.max(0, Math.round(base * week * grow * (1 + (r() - 0.5) * wobble)));
  });
  const last = data.slice(-7).reduce((a, b) => a + b, 0);
  const before = data.slice(-14, -7).reduce((a, b) => a + b, 0) || 1;
  return { data, total: data.reduce((a, b) => a + b, 0), delta: Math.round(((last - before) / before) * 100) };
}

export interface GuildStats {
  members: Series;
  messages: Series;
  commands: Series;
  actions: Series;
}

export function statsFor(g: SampleGuild): GuildStats {
  const size = Math.max(g.members, 20);
  return {
    members: series(g.id, "m", Math.max(2, Math.round(size / 60)), 0.5, 0.35),
    messages: series(g.id, "x", Math.round(size * 1.6), 0.35, 0.1),
    commands: series(g.id, "c", Math.round(size / 9), 0.45, 0.2),
    actions: series(g.id, "a", Math.max(2, Math.round(size / 80)), 0.7, -0.1),
  };
}

/* ---------------------------------------------------------------------------- moderation cases */

const REASONS: Record<CaseKind, readonly string[]> = {
  warn: ["spamming invites", "being rude in #general", "repeated caps", "off topic in #game-night", "posting spoilers", "ignoring a mod"],
  timeout: ["spam in #memes", "arguing after a warning", "pinging everyone", "raid behaviour", "too many warnings"],
  kick: ["alt of a banned member", "inactive bot account", "joined to advertise"],
  ban: ["posting scam links", "ban evasion", "harassing a member", "raid joiner", "doxxing"],
  unban: ["appeal accepted", "banned by mistake", "served the time"],
};
const LENGTHS: Partial<Record<CaseKind, readonly string[]>> = { timeout: ["10 minutes", "1 hour", "1 day"], ban: ["permanent", "7 days", "permanent"] };

export function casesFor(guildId: string): SampleCase[] {
  const r = rng(seedOf(guildId + "cases"));
  const kinds: CaseKind[] = ["warn", "warn", "warn", "warn", "timeout", "timeout", "kick", "ban", "ban", "unban"];
  const mods = MEMBERS.slice(0, 5);
  let ago = 14;
  const out: SampleCase[] = [];
  for (let n = 48; n >= 1; n--) {
    const kind = kinds[Math.floor(r() * kinds.length)] ?? "warn";
    const reasons = REASONS[kind];
    const lens = LENGTHS[kind];
    ago += Math.round(20 + r() * 420);
    out.push({
      n,
      kind,
      member: MEMBERS[5 + Math.floor(r() * (MEMBERS.length - 5))] ?? MEMBERS[5]!,
      mod: mods[Math.floor(r() * mods.length)] ?? mods[0]!,
      reason: reasons[Math.floor(r() * reasons.length)] ?? "no reason given",
      ago,
      ...(lens ? { length: lens[Math.floor(r() * lens.length)] } : {}),
    });
  }
  return out;
}

/* ---------------------------------------------------------------------------- recent activity */

export function activityFor(guildId: string): SampleActivity[] {
  const r = rng(seedOf(guildId + "act"));
  const m = (): string => MEMBERS[Math.floor(r() * MEMBERS.length)]?.name ?? "mochi";
  const rows: Omit<SampleActivity, "id" | "ago">[] = [
    { icon: "join", text: `**${m()}** joined and got the newcomer role` },
    { icon: "filter", text: `an invite link from **${m()}** was removed in #general` },
    { icon: "level", text: `**${m()}** reached level 12` },
    { icon: "mod", text: `**${m()}** was timed out for 10 minutes by **${m()}**` },
    { icon: "ticket", text: `**${m()}** opened ticket #0041 in #tickets` },
    { icon: "star", text: `a message by **${m()}** reached the starboard` },
    { icon: "role", text: `**${m()}** picked up the vip role` },
    { icon: "leave", text: `**${m()}** left the server` },
    { icon: "join", text: `**${m()}** joined and got the newcomer role` },
    { icon: "level", text: `**${m()}** reached level 8` },
  ];
  let ago = 2;
  return rows.map((row, i) => {
    ago += Math.round(3 + r() * 40);
    return { ...row, id: `a${i}`, ago };
  });
}

/* ---------------------------------------------------------------------------- levels */

export interface Ranked {
  member: SampleMember;
  xp: number;
  level: number;
  /** xp inside the current level, and what the level needs */
  into: number;
  need: number;
  messages: number;
}

/** the xp a level asks for, the way most bots curve it */
export function xpForLevel(level: number): number {
  return Math.round(5 * level * level + 50 * level + 100);
}

export function levelFromXp(xp: number): { level: number; into: number; need: number } {
  let level = 0;
  let left = xp;
  while (left >= xpForLevel(level)) {
    left -= xpForLevel(level);
    level += 1;
  }
  return { level, into: left, need: xpForLevel(level) };
}

export function leaderboardFor(guildId: string): Ranked[] {
  const r = rng(seedOf(guildId + "lb"));
  let xp = 52000 + Math.floor(r() * 20000);
  return MEMBERS.slice(0, 15).map((member) => {
    xp = Math.round(xp * (0.7 + r() * 0.22));
    const lv = levelFromXp(xp);
    return { member, xp, ...lv, messages: Math.round(xp / (14 + r() * 8)) };
  });
}

/** "3h ago", "2d ago" */
export function ago(minutes: number): string {
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${Math.round(minutes)}m ago`;
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)}h ago`;
  return `${Math.round(minutes / 60 / 24)}d ago`;
}

export const nf = new Intl.NumberFormat("en-US");
