import {
  ApplicationCommandOptionType as T, Collection, type ChatInputCommandInteraction, type Client, type Message,
} from "discord.js";
import cat from "./catalogue.json" with { type: "json" };
import type { Cmd } from "./types.js";

type Opt = { type: number; name: string; description: string; required?: boolean; choices?: { name: string; value: string }[]; options?: any[] };
interface Slot { name: string; kind: "user" | "channel" | "role" | "text"; }
const CAT = cat as Record<string, { args: string; summary: string }>;
const MAX_TOP = 100;

/** "@user 10m [reason]" into its parts. quoted text and "a | b" stay together. */
function tokens(hint: string): string[] {
  const raw = hint.match(/"[^"]*"|\[[^\]]*\]|\S+/g) ?? [];
  const out: string[] = [];
  for (let i = 0; i < raw.length; i++) {
    let t = raw[i]!;
    while (raw[i + 1] === "|" && raw[i + 2]) { t += ` | ${raw[i + 2]}`; i += 2; }
    out.push(t);
  }
  // a run of loose words ("new name") is one piece of text
  const merged: string[] = [];
  for (const t of out) {
    const last = merged[merged.length - 1];
    if (last && !/^[@#\[]/.test(t) && !/^[@#\[]/.test(last) && !t.includes("|") && !last.includes("|") && !t.startsWith('"') && !last.startsWith('"') && /^[a-z_]+$/i.test(t)) merged[merged.length - 1] = `${last} ${t}`;
    else merged.push(t);
  }
  return merged;
}

function build(cmd: Cmd): { opts: Opt[]; slots: Slot[] } {
  const meta = CAT[cmd.name];
  const opts: (Opt & { i: number })[] = [];
  const slots: Slot[] = [];
  const seen = new Set<string>();
  tokens(meta?.args ?? "").slice(0, 25).forEach((tok, i) => {
    const optional = tok.startsWith("[");
    const core = tok.replace(/^\[|\]$/g, "").trim();
    const alts = core.split("|").map((s) => s.trim());
    let kind: Slot["kind"] = "text";
    let type: number = T.String;
    if (alts.length === 1) {
      if (/^@role/i.test(core)) { kind = "role"; type = T.Role; }
      else if (/^@/.test(core)) { kind = "user"; type = T.User; }
      else if (/^#/.test(core)) { kind = "channel"; type = T.Channel; }
    }
    let name = core.replace(/^[@#"]+|"+$/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 32) || `arg${i + 1}`;
    if (/^\d/.test(name)) name = /^\d+[smhdw]$/.test(name) ? "time" : "value";
    if (kind === "user") name = "user"; else if (kind === "channel") name = "channel"; else if (kind === "role") name = "role";
    while (seen.has(name)) name = `${name.slice(0, 29)}_${i}`;
    seen.add(name);
    const o: Opt & { i: number } = { i, type, name, description: (core.replace(/"/g, "") || name).slice(0, 100), required: !optional };
    if (alts.length > 1 && alts.every((a) => /^[a-z0-9_-]+$/i.test(a)) && alts.length <= 25) o.choices = alts.map((a) => ({ name: a, value: a }));
    opts.push(o);
    slots.push({ name, kind });
  });
  // discord wants required options first; slots keep the written order
  const sorted = [...opts].sort((a, b) => Number(!!b.required) - Number(!!a.required) || a.i - b.i).map(({ i: _i, ...o }) => o);
  return { opts: sorted, slots };
}

const desc = (c: Cmd) => (CAT[c.name]?.summary ?? c.name).slice(0, 100) || "run it";

/** the bodies to register: one slash command per first word, subcommands for two word names. the overflow lands under /more. */
export function slashBodies(cmds: Cmd[]): any[] {
  const groups = new Map<string, { bare?: Cmd; subs: Cmd[] }>();
  for (const c of cmds) {
    if (!/^[a-z0-9_-]{1,32}( [a-z0-9_-]{1,32})?$/.test(c.name)) continue;
    const [a, b] = c.name.split(" ") as [string, string | undefined];
    const g = groups.get(a) ?? { subs: [] };
    if (b) g.subs.push(c); else g.bare = c;
    groups.set(a, g);
  }
  const subOf = (c: Cmd, name: string) => ({ type: T.Subcommand, name, description: desc(c), options: build(c).opts });
  const full = (word: string, g: { bare?: Cmd; subs: Cmd[] }) => {
    if (!g.subs.length) return { name: word, description: desc(g.bare!), options: build(g.bare!).opts };
    const options = g.subs.slice(0, 24).map((c) => subOf(c, c.name.split(" ")[1]!));
    if (g.bare) options.unshift(subOf(g.bare, "run"));
    return { name: word, description: (CAT[g.bare?.name ?? g.subs[0]!.name]?.summary ?? word).slice(0, 100), options };
  };
  const words = [...groups.keys()];
  const keep = words.length > MAX_TOP ? words.slice(0, MAX_TOP - 1) : words;
  const rest = words.slice(keep.length);
  const out = keep.map((w) => full(w, groups.get(w)!));
  if (rest.length) {
    const options = rest.slice(0, 25).map((w) => {
      const g = groups.get(w)!;
      if (!g.subs.length) return subOf(g.bare!, w);
      const f = full(w, g);
      return { type: T.SubcommandGroup, name: w, description: f.description, options: f.options };
    });
    out.push({ name: "more", description: "the rest of pup's commands", options });
  }
  return out;
}

export async function registerSlash(client: Client, cmds: Cmd[]) {
  const bodies = slashBodies(cmds);
  await client.application!.commands.set(bodies as any);
  console.log(`slash commands registered: ${bodies.length}`);
}

/** which Cmd a slash path points at, plus the written args */
export function resolveSlash(i: ChatInputCommandInteraction, byName: Map<string, Cmd>): { cmd: Cmd; rest: string } | null {
  let first = i.commandName;
  let group: string | null = null;
  let sub: string | null = null;
  try { group = i.options.getSubcommandGroup(false); sub = i.options.getSubcommand(false); } catch { /* none */ }
  const path = [first, group, sub].filter(Boolean) as string[];
  if (path[0] === "more") path.shift();
  let cmd = byName.get(path.join(" "));
  if (!cmd && path[path.length - 1] === "run") cmd = byName.get(path.slice(0, -1).join(" "));
  if (!cmd) return null;
  first = cmd.name;
  const { slots } = build(cmd);
  const parts: string[] = [];
  for (const s of slots) {
    const o = i.options.get(s.name);
    if (!o || o.value == null) continue;
    if (s.kind === "user") parts.push(`<@${o.value}>`);
    else if (s.kind === "channel") parts.push(`<#${o.value}>`);
    else if (s.kind === "role") parts.push(`<@&${o.value}>`);
    else parts.push(String(o.value));
  }
  return { cmd, rest: parts.join(" ") };
}

/** a message-shaped stand-in so every command runs unchanged from a slash command */
export function fakeMessage(i: ChatInputCommandInteraction<"cached">, line: string): Message<true> {
  let first = true;
  const send = async (p: any) => {
    const body = typeof p === "string" ? { content: p } : { ...p };
    delete body.failIfNotExists; delete body.reply;
    if (first) { first = false; return i.deferred || i.replied ? i.editReply(body) : i.reply({ ...body, fetchReply: true }); }
    return i.followUp(body);
  };
  const users = new Collection<string, any>();
  const members = new Collection<string, any>();
  const channels = new Collection<string, any>();
  const roles = new Collection<string, any>();
  for (const o of i.options.data.flatMap((d) => [d, ...(d.options ?? []), ...(d.options?.flatMap((x) => x.options ?? []) ?? [])])) {
    if (o.user) users.set(o.user.id, o.user);
    if (o.member) members.set((o.member as any).id ?? o.user!.id, o.member);
    if (o.channel) channels.set(o.channel.id, o.channel);
    if (o.role) roles.set(o.role.id, o.role);
  }
  const fake: any = {
    id: i.id,
    content: line,
    url: "",
    guild: i.guild,
    guildId: i.guildId,
    member: i.member,
    author: i.user,
    channel: i.channel,
    channelId: i.channelId,
    client: i.client,
    createdTimestamp: i.createdTimestamp,
    attachments: new Collection(),
    mentions: { users, members, channels, roles, everyone: false, repliedUser: null },
    inGuild: () => true,
    reply: send,
    delete: async () => fake,
    react: async () => null,
    fetch: async () => fake,
  };
  return fake as Message<true>;
}
