import { COMMANDS, usage } from "@/data/commands";
import { MODULE_BY_ID } from "@/data/modules";
import type { Command } from "@/data/types";

export type Tone = "cherry" | "sky" | "mint" | "butter" | "lilac";

export interface DemoEmbed {
  tone: Tone;
  title?: string;
  description?: string;
  fields?: { name: string; value: string; inline?: boolean }[];
  footer?: string;
  /** a progress bar, like an xp bar */
  bar?: { label: string; pct: number };
  /** poll results */
  options?: { label: string; pct: number; votes: number }[];
  /** a row of buttons under the embed */
  buttons?: string[];
}

export interface DemoReply {
  text?: string;
  embed?: DemoEmbed;
}

interface Ctx {
  args: string;
  prefix: string;
  /** the first @mention in the arguments, or a friendly default */
  target: string;
  /** everything after the target */
  rest: string;
}

type Demo = (c: Ctx) => DemoReply;

const ME = "you";

/** a number from a string, so the same question always gets the same answer */
function seed(s: string): number {
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0;
  return h;
}

const EIGHT = [
  "it is certain",
  "without a doubt",
  "yes, definitely",
  "most likely",
  "signs point to yes",
  "ask again later",
  "better not tell you now",
  "don’t count on it",
  "my sources say no",
  "very doubtful",
];

const DEMOS: Record<string, Demo> = {
  rank: () => ({
    embed: {
      tone: "cherry",
      title: `${ME} is level 12`,
      description: "2,340 / 3,000 xp to level 13",
      bar: { label: "78%", pct: 78 },
      fields: [
        { name: "server rank", value: "#4", inline: true },
        { name: "voice rank", value: "#9", inline: true },
        { name: "next reward", value: "level 15 gets @regular", inline: true },
      ],
    },
  }),

  ban: ({ target, rest }) => ({
    embed: {
      tone: "cherry",
      title: `${target} was banned`,
      description: `reason: ${rest || "no reason given"}`,
      fields: [
        { name: "case", value: "#37", inline: true },
        { name: "moderator", value: ME, inline: true },
        { name: "messages", value: "last 24h cleared", inline: true },
      ],
      footer: "they were sent a dm first. it’s in the mod log too.",
    },
  }),

  kick: ({ target, rest }) => ({
    embed: {
      tone: "cherry",
      title: `${target} was kicked`,
      description: `reason: ${rest || "no reason given"}`,
      fields: [
        { name: "case", value: "#38", inline: true },
        { name: "moderator", value: ME, inline: true },
      ],
    },
  }),

  timeout: ({ target, rest }) => {
    const m = rest.match(/^(\d+\s*[smhdw])\b\s*(.*)$/i);
    const length = (m?.[1] ?? "10m").replace(/\s+/g, "");
    const why = (m?.[2] ?? "").trim();
    return {
      embed: {
        tone: "butter",
        title: `${target} is in the doghouse`,
        description: `for ${length}. ${why ? `reason: ${why}` : "no reason given."}`,
        fields: [
          { name: "case", value: "#39", inline: true },
          { name: "moderator", value: ME, inline: true },
        ],
        footer: `${"`"}untimeout${"`"} lets them out early`,
      },
    };
  },

  warn: ({ target, rest }) => ({
    embed: {
      tone: "butter",
      title: `${target} was warned`,
      description: `reason: ${rest || "no reason given"}`,
      fields: [
        { name: "warnings", value: "2", inline: true },
        { name: "case", value: "#40", inline: true },
      ],
      footer: "three warnings sends them to the doghouse by itself",
    },
  }),

  purge: ({ args }) => {
    const n = Number.parseInt(args, 10);
    const count = Number.isFinite(n) ? Math.min(Math.max(n, 1), 1000) : 25;
    return { text: `swept up ${count} message${count === 1 ? "" : "s"}. nice and tidy.` };
  },

  lock: () => ({
    embed: {
      tone: "sky",
      title: "this channel is locked",
      description: "only staff can talk now. `unlock` opens it again.",
    },
  }),

  antinuke: ({ args }) => {
    const off = /^\s*off\b/i.test(args);
    return {
      embed: {
        tone: off ? "butter" : "mint",
        title: off ? "antinuke is off" : "antinuke is on",
        description: off ? "your server is not protected from mass actions right now." : "wag is watching for mass bans, kicks and channel deletes.",
        fields: off
          ? undefined
          : [
              { name: "mass bans", value: "3 in 10s strips roles", inline: true },
              { name: "channel deletes", value: "2 in 10s strips roles", inline: true },
              { name: "trusted", value: "2 people", inline: true },
            ],
      },
    };
  },

  userinfo: ({ target }) => ({
    embed: {
      tone: "sky",
      title: target === "@mochi" ? "mochi" : target.replace(/^@/, ""),
      fields: [
        { name: "joined", value: "3 weeks ago", inline: true },
        { name: "account made", value: "2 years ago", inline: true },
        { name: "roles", value: "@regular, @artist", inline: true },
        { name: "warnings", value: "0", inline: true },
      ],
    },
  }),

  serverinfo: () => ({
    embed: {
      tone: "sky",
      title: "your server",
      fields: [
        { name: "members", value: "1,284", inline: true },
        { name: "channels", value: "31", inline: true },
        { name: "boost level", value: "2", inline: true },
        { name: "protected by", value: "antinuke, antiraid, joingate", inline: false },
      ],
    },
  }),

  "8ball": ({ args }) => ({
    embed: {
      tone: "lilac",
      title: args ? args : "ask me something",
      description: args ? `**${EIGHT[seed(args) % EIGHT.length]}**` : "try `8ball will it rain on saturday`",
    },
  }),

  pat: ({ target }) => ({ embed: { tone: "cherry", description: `${ME} patted ${target}. that is ${12 + (seed(target) % 40)} pats so far.` } }),
  boop: ({ target }) => ({ embed: { tone: "cherry", description: `${ME} booped ${target}'s snoot. boop count: ${3 + (seed(target) % 30)}.` } }),
  hug: ({ target }) => ({ embed: { tone: "cherry", description: `${ME} gave ${target} a big hug.` } }),

  daily: () => ({
    embed: {
      tone: "butter",
      title: "daily bones",
      description: "you got **250 bones**.",
      fields: [
        { name: "balance", value: "1,430", inline: true },
        { name: "streak", value: "6 days", inline: true },
      ],
      footer: "come back tomorrow for a bigger stack",
    },
  }),

  balance: ({ target }) => ({
    embed: { tone: "butter", description: `${target === "@mochi" ? ME : target} ${target === "@mochi" ? "have" : "has"} **1,430 bones**.` },
  }),

  coinflip: ({ args }) => {
    const heads = seed(args || "x") % 2 === 0;
    return { text: `the coin spins and lands on **${heads ? "heads" : "tails"}**.` };
  },

  poll: ({ args }) => {
    const q = args.match(/"([^"]+)"/)?.[1] ?? "friday movie night?";
    const opts = (args.replace(/"[^"]*"/, "").split("|").map((s) => s.trim()).filter(Boolean));
    const labels = opts.length >= 2 ? opts.slice(0, 5) : ["yes", "no"];
    const raw = labels.map((l, i) => 40 + ((seed(l + i) % 50) | 0));
    const sum = raw.reduce((a, b) => a + b, 0);
    return {
      embed: {
        tone: "lilac",
        title: q,
        options: labels.map((label, i) => {
          const pct = Math.round(((raw[i] ?? 1) / sum) * 100);
          return { label, pct, votes: Math.round(pct * 0.9) };
        }),
        footer: "ends in 24 hours",
      },
    };
  },

  "giveaway start": ({ args }) => {
    const m = args.match(/^(\d+\s*[smhdw])\s+(\d+)\s+(.+)$/i);
    return {
      embed: {
        tone: "butter",
        title: m?.[3] ?? "a surprise prize",
        description: `ends in **${(m?.[1] ?? "1d").replace(/\s+/g, "")}**. ${m?.[2] ?? "1"} winner.\nhosted by ${ME}`,
        buttons: ["enter"],
      },
    };
  },

  "ticket setup": () => ({
    embed: {
      tone: "mint",
      title: "need a paw?",
      description: "press the button and a private channel opens just for you and the staff.",
      buttons: ["open a ticket"],
      footer: "transcripts are saved when a ticket closes",
    },
  }),
  "ticket panel": () => DEMOS["ticket setup"]!({ args: "", prefix: ",", target: "", rest: "" }),

  "welcome test": () => ({
    embed: {
      tone: "mint",
      title: `welcome, ${ME}`,
      description: "you are member **#1,285**. read #rules, grab your roles in #roles and say hi in #general.",
      footer: "this is a preview of your welcome message",
    },
  }),

  np: () => ({
    embed: {
      tone: "lilac",
      title: "now spinning",
      description: "**paper moons** by *hush little satellite*",
      fields: [
        { name: "plays", value: "42", inline: true },
        { name: "this week", value: "7", inline: true },
      ],
      footer: "scrobbling on last.fm",
    },
  }),

  remind: ({ args }) => {
    const m = args.match(/^(\d+\s*[smhdw])\s*(.*)$/i);
    const when = (m?.[1] ?? "1h").replace(/\s+/g, "");
    const what = (m?.[2] ?? "").trim() || "that thing";
    return { text: `okay, i’ll remind you in **${when}**: ${what}` };
  },

  weather: ({ args }) => ({
    embed: {
      tone: "sky",
      title: args ? `weather in ${args}` : "weather",
      description: "**18°C** and light rain. good day for a walk if you have a coat.",
      footer: "sample data in this preview",
    },
  }),

  snipe: () => ({
    embed: {
      tone: "sky",
      description: "i definitely did not say that",
      footer: "deleted by mochi 12 seconds ago",
    },
  }),

  "vc lock": () => ({ text: "your voice channel is locked. only people you invite can join." }),

  invite: () => ({ text: "add wag to your server: **wag.moe/invite**" }),

  ping: () => ({ text: "pong. quick as a pup." }),

  help: ({ args, prefix }) => {
    const found = args ? findCommand(args.trim().toLowerCase())?.cmd : undefined;
    if (found) {
      return {
        embed: {
          tone: "sky",
          title: `${prefix}${found.name}`,
          description: found.summary,
          fields: [
            { name: "usage", value: "`" + usage(found, prefix) + "`", inline: false },
            ...(found.perms ? [{ name: "you need", value: found.perms.join(", "), inline: true }] : []),
            ...(found.aliases ? [{ name: "also", value: found.aliases.join(", "), inline: true }] : []),
          ],
        },
      };
    }
    return {
      embed: {
        tone: "sky",
        title: "wag help",
        description: `there are **${COMMANDS.length} commands**. try \`${prefix}help ban\`, or browse them all at wag.moe/commands.`,
        fields: [{ name: "start here", value: `\`${prefix}rank\`  \`${prefix}ban\`  \`${prefix}poll\`  \`${prefix}antinuke\``, inline: false }],
      },
    };
  },
};

/** strip a leading prefix or slash */
function bare(input: string, prefix: string): string {
  const t = input.trim();
  if (t.startsWith("/")) return t.slice(1).trim();
  if (prefix && t.startsWith(prefix)) return t.slice(prefix.length).trim();
  return t;
}

/** longest command name that the input starts with, so `ticket close` beats `ticket` */
export function findCommand(text: string): { cmd: Command; args: string } | null {
  const t = text.trim().toLowerCase();
  let best: Command | null = null;
  for (const c of COMMANDS) {
    const hit = t === c.name || t.startsWith(c.name + " ") || c.aliases?.some((a) => t === a || t.startsWith(a + " "));
    if (hit && (!best || c.name.length > best.name.length)) best = c;
  }
  if (!best) return null;
  const used = [best.name, ...(best.aliases ?? [])].find((n) => t === n || t.startsWith(n + " ")) ?? best.name;
  return { cmd: best, args: text.trim().slice(used.length).trim() };
}

export function runDemo(input: string, prefix: string): { reply: DemoReply; cmd: Command | null } {
  const text = bare(input, prefix);
  const hit = findCommand(text);
  if (!hit) {
    return {
      cmd: null,
      reply: { text: `hm, i don’t know that one yet. try \`${prefix}help\` or pick a command below.` },
    };
  }
  const { cmd, args } = hit;
  const mention = args.match(/@[\w.]+/)?.[0] ?? "@mochi";
  const rest = args.replace(/@[\w.]+/, "").trim();
  const ctx: Ctx = { args, prefix, target: mention, rest };
  const fn = DEMOS[cmd.name];
  if (fn) return { cmd, reply: fn(ctx) };

  const mod = MODULE_BY_ID[cmd.module];
  return {
    cmd,
    reply: {
      embed: {
        tone: "sky",
        title: `${prefix}${cmd.name}`,
        description: `${cmd.summary}.`,
        fields: [
          { name: "usage", value: "`" + usage(cmd, prefix) + "`", inline: false },
          ...(cmd.perms ? [{ name: "you need", value: cmd.perms.join(", "), inline: true }] : []),
          ...(mod ? [{ name: "part of", value: mod.name, inline: true }] : []),
        ],
        footer: "this one has no animated demo yet, so here is how it works",
      },
    },
  };
}

/** commands worth showing as one tap chips beside the chat, in a friendly order.
 *  `label` is what the chip says; `cmd` is what actually gets sent. */
export const CHIPS: readonly { label: string; cmd: string }[] = [
  { label: "rank", cmd: "rank" },
  { label: "ban @mochi", cmd: "ban @mochi spamming invites" },
  { label: "timeout @mochi", cmd: "timeout @mochi 10m cool off" },
  { label: "poll", cmd: 'poll "friday movie?" yes | no' },
  { label: "antinuke on", cmd: "antinuke on" },
  { label: "giveaway start", cmd: "giveaway start 1d 1 nitro" },
  { label: "8ball", cmd: "8ball will it rain on saturday" },
  { label: "daily", cmd: "daily" },
  { label: "np", cmd: "np" },
  { label: "ticket setup", cmd: "ticket setup" },
  { label: "welcome test", cmd: "welcome test" },
  { label: "remind", cmd: "remind 1h stretch" },
];
