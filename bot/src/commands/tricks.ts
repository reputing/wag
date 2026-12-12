import { PermissionFlagsBits as P, type Client, type GuildMember, type Message, type TextChannel } from "discord.js";
import { bit, getSettings, kvDel, kvList, kvSet, setBit } from "../api.js";
import type { Cmd, Toy } from "../types.js";
import { embed, idFrom, onOff, parseDuration, humanDuration } from "../util.js";

const M = "tricks";
const SV = P.ManageGuild;

type Skin = { name: string; avatar: string };
type Saved = { title: string; description: string; color?: string };

export function fillText(text: string, m: GuildMember | null, guildName: string, count: number): string {
  return text.replaceAll("{user}", m?.toString() ?? "").replaceAll("{name}", m?.user.username ?? "").replaceAll("{server}", guildName).replaceAll("{count}", String(count));
}

/** send as the reskin if one is set, through a webhook; plain otherwise */
async function speak(msg: Message<true>, text: string, skin: Skin | null): Promise<void> {
  const ch = msg.channel as TextChannel;
  if (skin && "fetchWebhooks" in ch) {
    try {
      const hooks = await ch.fetchWebhooks();
      const hook = hooks.find((h) => h.owner?.id === msg.client.user.id) ?? (await ch.createWebhook({ name: "pup" }));
      await hook.send({ content: text, username: skin.name, avatarURL: skin.avatar });
      return;
    } catch {
      /* fall through to a plain message */
    }
  }
  await ch.send(text).catch(() => null);
}

const commands: Cmd[] = [
  {
    name: "embed", module: M, perms: P.ManageMessages,
    run: async (c) => {
      const [name, title, description, color] = c.rest.split("|").map((x) => x.trim());
      if (!name || !title) return c.msg.reply("`embed name | title | description | #colour` saves it. send it with `embed send name #channel`. or build one visually at https://wag.moe/tools/embed");
      await setBit(c.msg.guildId, `embed:${name.toLowerCase()}`, { title, description: description ?? "", color } satisfies Saved);
      const e = embed(title, description);
      if (color && /^#?[0-9a-f]{6}$/i.test(color)) e.setColor(parseInt(color.replace("#", ""), 16));
      return c.msg.reply({ content: `saved as \`${name.toLowerCase()}\`:`, embeds: [e] });
    },
  },
  {
    name: "embed send", module: M, perms: P.ManageMessages,
    run: async (c) => {
      const saved = bit<Saved | null>(c.settings, `embed:${(c.args[0] ?? "").toLowerCase()}`, null);
      const id = idFrom(c.args[1]) ?? c.msg.channelId;
      if (!saved) return c.msg.reply("no embed with that name.");
      const ch = (await c.msg.guild.channels.fetch(id).catch(() => null)) as TextChannel | null;
      const e = embed(saved.title, saved.description);
      if (saved.color && /^#?[0-9a-f]{6}$/i.test(saved.color)) e.setColor(parseInt(saved.color.replace("#", ""), 16));
      await ch?.send({ embeds: [e] });
    },
  },
  {
    name: "autoresponder add", module: M, perms: SV,
    run: async (c) => {
      const [trig, ...rest] = c.rest.split("|").map((x) => x.trim());
      if (!trig || !rest.length) return c.msg.reply("`autoresponder add trigger | reply`");
      const cur = bit<Record<string, string>>(c.settings, "autoresponders", {});
      await setBit(c.msg.guildId, "autoresponders", { ...cur, [trig.toLowerCase()]: rest.join(" | ") });
      return c.msg.reply("done.");
    },
  },
  {
    name: "autoresponder list", module: M,
    run: async (c) => {
      const cur = Object.entries(bit<Record<string, string>>(c.settings, "autoresponders", {}));
      return c.msg.reply(cur.length ? { embeds: [embed("autoresponders", cur.map(([k, v]) => `**${k}** → ${v}`).join("\n").slice(0, 3900))] } : "none yet.");
    },
  },
  {
    name: "customcommand add", module: M, perms: SV,
    run: async (c) => {
      const name = c.args[0]?.toLowerCase();
      const reply = c.args.slice(1).join(" ");
      if (!name || !reply) return c.msg.reply("`customcommand add name reply`");
      await setBit(c.msg.guildId, "cc", { ...bit<Record<string, string>>(c.settings, "cc", {}), [name]: reply });
      return c.msg.reply(`\`${c.prefix}${name}\` works now.`);
    },
  },
  {
    name: "alias add", module: M, perms: SV,
    run: async (c) => {
      const [cmd, alias] = [c.args[0]?.toLowerCase(), c.args[1]?.toLowerCase()];
      if (!cmd || !alias) return c.msg.reply("`alias add command alias`");
      await setBit(c.msg.guildId, "aliases", { ...bit<Record<string, string>>(c.settings, "aliases", {}), [alias]: cmd });
      return c.msg.reply(`\`${c.prefix}${alias}\` runs \`${c.prefix}${cmd}\`.`);
    },
  },
  {
    name: "schedule add", module: M, perms: SV,
    run: async (c) => {
      const ms = parseDuration(c.args[0]);
      const id = idFrom(c.args[1]);
      const text = c.args.slice(2).join(" ");
      if (!ms || !id || !text) return c.msg.reply("`schedule add 1d #channel text`");
      const at = Date.now() + ms;
      await kvSet(`schedule:${at}:${c.msg.id}`, { guild: c.msg.guildId, channel: id, text }, at);
      return c.msg.reply(`will post in ${humanDuration(ms)}.`);
    },
  },
  {
    name: "prefix", module: M,
    run: async (c) => {
      if (!c.args[0]) return c.msg.reply(`the prefix is \`${c.prefix}\`.`);
      if (!c.msg.member?.permissions.has(SV)) return c.msg.reply("you need Manage Server to change it.");
      if (c.args[0].length > 3) return c.msg.reply("up to 3 characters.");
      c.settings.general = { ...(c.settings.general ?? {}), prefix: c.args[0] };
      const { saveSettings } = await import("../api.js");
      await saveSettings(c.msg.guildId, c.settings);
      return c.msg.reply(`the prefix is \`${c.args[0]}\` now.`);
    },
  },
  {
    name: "variables", module: M,
    run: (c) => c.msg.reply("{user} mention, {name} username, {server} server name, {count} member count"),
  },
  {
    name: "tag", module: M,
    run: async (c) => {
      const r = bit<Record<string, string>>(c.settings, "cc", {})[(c.args[0] ?? "").toLowerCase()];
      return c.msg.reply(r ? fillText(r, c.msg.member, c.msg.guild.name, c.msg.guild.memberCount) : "no tag with that name.");
    },
  },
  {
    name: "reskin", module: M, perms: SV,
    run: async (c) => {
      if (c.args[0] === "off") {
        await setBit(c.msg.guildId, "reskin", null);
        return c.msg.reply("custom commands speak as pup again.");
      }
      const [name, avatar] = c.rest.split("|").map((x) => x.trim());
      if (!name || !avatar || !/^https:\/\//.test(avatar)) return c.msg.reply("`reskin name | https://avatar.link/pic.png`, or `reskin off`. needs Manage Webhooks.");
      await setBit(c.msg.guildId, "reskin", { name, avatar } satisfies Skin);
      return c.msg.reply("custom commands and autoresponders speak as that now.");
    },
  },
];

function register(client: Client): void {
  client.on("messageCreate", async (msg) => {
    if (!msg.inGuild() || msg.author.bot) return;
    const s = await getSettings(msg.guildId);
    if (s.modules?.[M]?.enabled === false) return;
    const skin = bit<Skin | null>(s, "reskin", null);
    const low = msg.content.toLowerCase();
    const prefix = s.general?.prefix || process.env.BOT_PREFIX || ",";
    const say = (t: string) => speak(msg, fillText(t, msg.member, msg.guild.name, msg.guild.memberCount), skin);
    if (low.startsWith(prefix)) {
      const name = low.slice(prefix.length).split(/\s+/)[0] ?? "";
      const r = bit<Record<string, string>>(s, "cc", {})[name];
      if (r) return void say(r);
    }
    for (const [trig, reply] of Object.entries(bit<Record<string, string>>(s, "autoresponders", {}))) {
      if (low.includes(trig)) return void say(reply);
    }
  });
}

async function tick(client: Client): Promise<void> {
  for (const r of await kvList("schedule:", Date.now())) {
    const v = JSON.parse(r.v) as { guild: string; channel: string; text: string };
    const ch = (await client.channels.fetch(v.channel).catch(() => null)) as TextChannel | null;
    await ch?.send(v.text).catch(() => null);
    await kvDel(r.k);
  }
}

export const tricks: Toy = { commands, register, tick };
export { onOff };
