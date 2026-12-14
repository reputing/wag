import http from "node:http";
import { Client, Events, GatewayIntentBits, Partials, PermissionsBitField, type Message } from "discord.js";
import { bit, getSettings, kvDel, kvGet, kvList, kvSet } from "./api.js";
import { editSnipes, remember } from "./commands/community.js";
import { feeds } from "./commands/feeds.js";
import { howl } from "./commands/howl.js";
import { levels } from "./commands/levels.js";
import { logs } from "./commands/logs.js";
import { moderation } from "./commands/moderation.js";
import { music } from "./commands/music.js";
import { play } from "./commands/play.js";
import { roles } from "./commands/roles.js";
import { security } from "./commands/security.js";
import { tickets } from "./commands/tickets.js";
import { tricks } from "./commands/tricks.js";
import { utilityToy } from "./commands/utility.js";
import { voice } from "./commands/voice.js";
import { onJoin, onLeave, welcome } from "./commands/welcome.js";
import { logTo } from "./logging.js";
import type { Cmd, Toy } from "./types.js";
import { embed } from "./util.js";
import { fakeMessage, registerSlash, resolveSlash } from "./slash.js";
import { installV2 } from "./v2.js";
import { ALWAYS, TOY_NAMES, registry } from "./registry.js";

installV2();

const token = process.env.DISCORD_BOT_TOKEN;
if (!token) throw new Error("DISCORD_BOT_TOKEN is not set");
const DEFAULT_PREFIX = process.env.BOT_PREFIX || ",";

// the container wants something to answer on its port
http.createServer((_, res) => res.end("pup ok")).listen(8080);

const toys: Toy[] = [{ commands: moderation }, { commands: welcome }, security, roles, tickets, levels, play, howl, feeds, music, voice, tricks, logs, utilityToy];
const commands: Cmd[] = toys.flatMap((t) => t.commands);
registry.cmds = commands;
const byName = new Map<string, Cmd>();
for (const c of commands) {
  byName.set(c.name, c);
  for (const a of c.aliases ?? []) byName.set(a, c);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildModeration,
  ],
  partials: [Partials.Message, Partials.Channel],
});

/** "warn @a x" into the longest known name ("welcome setup" beats "welcome") plus its arguments */
function match(line: string): { cmd: Cmd; rest: string } | null {
  const words = line.trim().split(/\s+/);
  for (let n = Math.min(2, words.length); n >= 1; n--) {
    const cmd = byName.get(words.slice(0, n).join(" ").toLowerCase());
    if (cmd) return { cmd, rest: words.slice(n).join(" ") };
  }
  return null;
}

client.on("messageCreate", async (msg: Message) => {
  if (msg.author.bot || !msg.inGuild()) return;
  try {
    const settings = await getSettings(msg.guildId);
    // someone who was afk is back
    const afkKey = `afk:${msg.guildId}:${msg.author.id}`;
    if (await kvGet(afkKey)) {
      await kvDel(afkKey);
      await msg.reply("welcome back, i cleared your afk.").catch(() => null);
    }
    for (const u of msg.mentions.users.values()) {
      const a = await kvGet<{ reason: string }>(`afk:${msg.guildId}:${u.id}`);
      if (a) await msg.reply(`${u.username} is afk: ${a.reason}`).catch(() => null);
    }

    const prefix = settings.general?.prefix || DEFAULT_PREFIX;
    if (!msg.content.startsWith(prefix)) return;
    let line = msg.content.slice(prefix.length);
    // a server's own aliases run the command they point at
    const al = bit<Record<string, string>>(settings, "aliases", {})[line.trim().split(/\s+/)[0]?.toLowerCase() ?? ""];
    if (al) line = `${al} ${line.trim().split(/\s+/).slice(1).join(" ")}`;
    const hit = match(line);
    if (!hit) return;
    const { cmd, rest } = hit;
    if (settings.modules?.[cmd.module]?.enabled === false && !ALWAYS.has(cmd.name)) {
      await msg.reply(`${TOY_NAMES[cmd.module] ?? cmd.module} is switched off here. turn it on in the dashboard: https://wag.moe/dashboard/${msg.guildId}/toys/${cmd.module}`);
      return;
    }
    if (cmd.perms && !msg.member?.permissions.has(cmd.perms)) {
      const need = new PermissionsBitField(cmd.perms as bigint).toArray().join(", ");
      await msg.reply(`you need ${need} for that.`);
      return;
    }
    await cmd.run({ msg, args: rest.split(/\s+/).filter(Boolean), rest, settings, prefix });
  } catch (e) {
    console.error("command failed", e);
    await msg.reply("something tripped me up. try again in a moment.").catch(() => null);
  }
});

client.on("guildMemberAdd", async (m) => {
  try {
    await onJoin(m);
    const s = await getSettings(m.guild.id);
    await logTo(m.guild, s, "joinlog", embed("joined", `${m} ${m.user.tag}`));
  } catch (e) {
    console.error("join handler failed", e);
  }
});
client.on("guildMemberRemove", async (m) => {
  try {
    if (m.partial) return;
    await onLeave(m);
    const s = await getSettings(m.guild.id);
    await logTo(m.guild, s, "joinlog", embed("left", `${m.user.tag}`));
  } catch (e) {
    console.error("leave handler failed", e);
  }
});
client.on("messageDelete", (m) => remember(m as Message));
client.on("messageUpdate", (a, b) => {
  if (a.content && b.content && a.content !== b.content && !a.author?.bot) editSnipes.set(a.channelId, { author: a.author?.tag ?? "someone", before: a.content, after: b.content, at: Date.now() });
});

/** every 30 seconds: say hello to the site, and deliver reminders that came due */
async function tick(): Promise<void> {
  try {
    await kvSet("heartbeat", { guilds: client.guilds.cache.size, ping: Math.round(client.ws.ping) }, Date.now());
    for (const r of await kvList("remind:", Date.now())) {
      const v = JSON.parse(r.v) as { user: string; channel: string; text: string; link: string };
      const ch = await client.channels.fetch(v.channel).catch(() => null);
      if (ch?.isSendable()) await ch.send(`<@${v.user}> reminder: ${v.text}\n${v.link}`).catch(() => null);
      await kvDel(r.k);
    }
  } catch (e) {
    console.error("tick failed", e);
  }
  for (const t of toys) await t.tick?.(client).catch((e) => console.error("toy tick failed", e));
}

for (const t of toys) t.register?.(client);

client.on(Events.InteractionCreate, async (i) => {
  if (!i.isChatInputCommand()) return;
  try {
    if (!i.inCachedGuild()) {
      await i.reply({ content: "slash commands work inside a server.", ephemeral: true });
      return;
    }
    const hit = resolveSlash(i, byName);
    if (!hit) {
      await i.reply({ content: "i don't know that one yet.", ephemeral: true });
      return;
    }
    const { cmd, rest } = hit;
    const settings = await getSettings(i.guildId);
    const prefix = settings.general?.prefix || DEFAULT_PREFIX;
    if (settings.modules?.[cmd.module]?.enabled === false && !ALWAYS.has(cmd.name)) {
      await i.reply({ content: `${TOY_NAMES[cmd.module] ?? cmd.module} is switched off here. turn it on in the dashboard: https://wag.moe/dashboard/${i.guildId}/toys/${cmd.module}`, ephemeral: true });
      return;
    }
    if (cmd.perms && !i.memberPermissions?.has(cmd.perms)) {
      const need = new PermissionsBitField(cmd.perms as bigint).toArray().join(", ");
      await i.reply({ content: `you need ${need} for that.`, ephemeral: true });
      return;
    }
    await i.deferReply();
    const msg = fakeMessage(i, `${prefix}${cmd.name} ${rest}`);
    await cmd.run({ msg, args: rest.split(/\s+/).filter(Boolean), rest, settings, prefix });
    // a command that said nothing still owes the slash a reply
    if (i.deferred && !i.replied) await i.editReply("done.").catch(() => null);
  } catch (e) {
    console.error("slash failed", e);
    const body = { content: "something tripped me up. try again in a moment." };
    if (i.deferred || i.replied) await i.editReply(body).catch(() => null);
    else await i.reply(body).catch(() => null);
  }
});

client.once("clientReady", () => {
  console.log(`pup is up as ${client.user?.tag}`);
  registerSlash(client, commands).catch((e) => console.error("slash register failed", e));
  void tick();
  setInterval(() => void tick(), 30_000);
});

await client.login(token);
