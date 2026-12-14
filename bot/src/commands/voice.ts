import { ChannelType, PermissionFlagsBits as P, type Client, type VoiceChannel } from "discord.js";
import { bit, getSettings, kvDel, kvGet, kvSet, setBit } from "../api.js";
import type { Cmd, Ctx, Toy } from "../types.js";
import { idFrom, resolveMember } from "../util.js";
import { logChannel } from "../logging.js";
import { dv, on } from "../dash.js";

const M = "voice";

async function mine(c: Ctx): Promise<VoiceChannel | null> {
  const vc = c.msg.member?.voice.channel as VoiceChannel | null | undefined;
  if (!vc) {
    await c.msg.reply("join your own voice channel first.");
    return null;
  }
  const owner = await kvGet<string>(`vc:${vc.id}`);
  if (!owner) {
    await c.msg.reply("that is not a voicemaster channel.");
    return null;
  }
  if (owner !== c.msg.author.id) {
    await c.msg.reply(`only <@${owner}> can do that. try \`${c.prefix}vc claim\` if they left.`);
    return null;
  }
  return vc;
}

const each = (name: string, fn: (vc: VoiceChannel, c: Ctx) => Promise<string>): Cmd => ({
  name, module: M,
  run: async (c) => {
    const vc = await mine(c);
    if (vc) return c.msg.reply(await fn(vc, c));
  },
});

const commands: Cmd[] = [
  {
    name: "voicemaster setup", module: M, perms: P.ManageChannels,
    run: async (c) => {
      const cat = await c.msg.guild.channels.create({ name: "voice", type: ChannelType.GuildCategory });
      const hub = await c.msg.guild.channels.create({ name: "join to create", type: ChannelType.GuildVoice, parent: cat.id });
      await setBit(c.msg.guildId, "voicemaster", { hub: hub.id, category: cat.id });
      return c.msg.reply("done. join the new channel and you get your own.");
    },
  },
  each("vc lock", async (vc) => (await vc.permissionOverwrites.edit(vc.guild.roles.everyone, { Connect: false }), "locked.")),
  each("vc unlock", async (vc) => (await vc.permissionOverwrites.edit(vc.guild.roles.everyone, { Connect: null }), "unlocked.")),
  each("vc limit", async (vc, c) => {
    const n = Number(c.args[0]);
    if (!Number.isInteger(n) || n < 0 || n > 99) return "a number from 0 to 99.";
    await vc.setUserLimit(n);
    return n ? `limit is ${n}.` : "no limit.";
  }),
  each("vc rename", async (vc, c) => (c.rest ? (await vc.setName(c.rest.slice(0, 90)), "renamed.") : "what name?")),
  {
    name: "vc claim", module: M,
    run: async (c) => {
      const vc = c.msg.member?.voice.channel;
      const owner = vc && (await kvGet<string>(`vc:${vc.id}`));
      if (!vc || !owner) return c.msg.reply("join a voicemaster channel first.");
      if (vc.members.has(owner)) return c.msg.reply("the owner is still here.");
      await kvSet(`vc:${vc.id}`, c.msg.author.id);
      return c.msg.reply("it is yours now.");
    },
  },
  each("vc transfer", async (vc, c) => {
    const m = await resolveMember(vc.guild, c.args[0]);
    if (!m || !vc.members.has(m.id)) return "they need to be in the channel.";
    await kvSet(`vc:${vc.id}`, m.id);
    return `${m.displayName} owns it now.`;
  }),
  each("vc hide", async (vc) => (await vc.permissionOverwrites.edit(vc.guild.roles.everyone, { ViewChannel: false }), "hidden.")),
  each("vc reveal", async (vc) => (await vc.permissionOverwrites.edit(vc.guild.roles.everyone, { ViewChannel: null }), "visible.")),
  each("vc invite", async (vc, c) => {
    const id = idFrom(c.args[0]);
    if (!id) return "who?";
    await vc.permissionOverwrites.edit(id, { ViewChannel: true, Connect: true });
    return `<@${id}> can join.`;
  }),
  each("vc kick", async (vc, c) => {
    const m = await resolveMember(vc.guild, c.args[0]);
    if (!m || !vc.members.has(m.id) || m.id === c.msg.author.id) return "who?";
    await m.voice.disconnect();
    await vc.permissionOverwrites.edit(m.id, { Connect: false });
    return `${m.displayName} is out.`;
  }),
];

function register(client: Client): void {
  client.on("voiceStateUpdate", async (before, after) => {
    const g = after.guild;
    const s = await getSettings(g.id);
    if (s.modules?.[M]?.enabled === false) return;
    const vm = bit<{ hub: string; category: string } | null>(s, "voicemaster", null);
    if (vm && after.channelId === vm.hub && after.member) {
      const ch = await g.channels.create({
        name: String(dv(s, "voice", "vname", "{user.name}'s den")).replaceAll("{user.name}", after.member.displayName).slice(0, 90),
        userLimit: Number(dv(s, "voice", "vlimit", 0)) || 0,
        type: ChannelType.GuildVoice,
        parent: vm.category,
        permissionOverwrites: [{ id: after.member.id, allow: [P.ManageChannels, P.MoveMembers] }],
      });
      await kvSet(`vc:${ch.id}`, after.member.id);
      await after.member.voice.setChannel(ch).catch(() => null);
    }
    const old = before.channel;
    if (old && old.id !== vm?.hub && old.members.size === 0 && on(s, "voice", "vdelete", true) && (await kvGet(`vc:${old.id}`))) {
      await kvDel(`vc:${old.id}`);
      await old.delete().catch(() => null);
    }
    const log = logChannel(s, "voicelog");
    if (log && before.channelId !== after.channelId && after.member) {
      const t = g.channels.cache.get(log);
      if (t?.isTextBased()) {
        const what = !before.channel ? `joined ${after.channel?.name}` : !after.channel ? `left ${before.channel.name}` : `moved ${before.channel.name} to ${after.channel.name}`;
        await t.send(`🔊 ${after.member.user.tag} ${what}`).catch(() => null);
      }
    }
  });
}

export const voice: Toy = { commands, register };
