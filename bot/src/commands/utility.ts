import { kvSet } from "../api.js";
import type { Cmd } from "../types.js";
import { embed, humanDuration, idFrom, memberOrSelf, parseDuration, ts } from "../util.js";

const M = "utility";

export const utility: Cmd[] = [
  {
    name: "ping", module: M,
    run: async (c) => {
      const sent = await c.msg.reply("...");
      return sent.edit(`pong. ${sent.createdTimestamp - c.msg.createdTimestamp}ms, gateway ${Math.round(c.msg.client.ws.ping)}ms.`);
    },
  },
  {
    name: "invite", module: M,
    run: (c) => c.msg.reply(`fetch pup: https://wag.moe/invite`),
  },
  {
    name: "avatar", aliases: ["av", "pfp"], module: M,
    run: async (c) => {
      const m = await memberOrSelf(c.msg, c.args[0]);
      if (!m) return c.msg.reply("who?");
      return c.msg.reply({ embeds: [embed(m.user.username).setImage(m.displayAvatarURL({ size: 1024 }))] });
    },
  },
  {
    name: "banner", module: M,
    run: async (c) => {
      const m = await memberOrSelf(c.msg, c.args[0]);
      const user = await m?.user.fetch(true);
      const url = user?.bannerURL({ size: 1024 });
      return url ? c.msg.reply({ embeds: [embed(user?.username ?? "banner").setImage(url)] }) : c.msg.reply("no banner there.");
    },
  },
  {
    name: "userinfo", aliases: ["ui", "whois"], module: M,
    run: async (c) => {
      const m = await memberOrSelf(c.msg, c.args[0]);
      if (!m) return c.msg.reply("who?");
      const roles = m.roles.cache.filter((r) => r.id !== c.msg.guildId).sort((a, b) => b.position - a.position).map((r) => r.toString());
      return c.msg.reply({
        embeds: [
          embed(m.user.tag)
            .setThumbnail(m.displayAvatarURL())
            .addFields(
              { name: "id", value: m.id, inline: true },
              { name: "created", value: ts(m.user.createdTimestamp), inline: true },
              { name: "joined", value: m.joinedTimestamp ? ts(m.joinedTimestamp) : "unknown", inline: true },
              { name: `roles (${roles.length})`, value: roles.slice(0, 20).join(" ") || "none" },
            ),
        ],
      });
    },
  },
  {
    name: "serverinfo", aliases: ["si"], module: M,
    run: async (c) => {
      const g = c.msg.guild;
      return c.msg.reply({
        embeds: [
          embed(g.name)
            .setThumbnail(g.iconURL())
            .addFields(
              { name: "owner", value: `<@${g.ownerId}>`, inline: true },
              { name: "members", value: String(g.memberCount), inline: true },
              { name: "created", value: ts(g.createdTimestamp), inline: true },
              { name: "channels", value: String(g.channels.cache.size), inline: true },
              { name: "roles", value: String(g.roles.cache.size), inline: true },
              { name: "boosts", value: String(g.premiumSubscriptionCount ?? 0), inline: true },
            ),
        ],
      });
    },
  },
  {
    name: "roleinfo", module: M,
    run: async (c) => {
      const id = idFrom(c.args[0]);
      const r = id ? c.msg.guild.roles.cache.get(id) : undefined;
      if (!r) return c.msg.reply("mention a role.");
      return c.msg.reply({ embeds: [embed(r.name).setColor(r.color || 0xff6b86).addFields({ name: "id", value: r.id, inline: true }, { name: "members", value: String(r.members.size), inline: true }, { name: "colour", value: r.hexColor, inline: true }, { name: "created", value: ts(r.createdTimestamp), inline: true })] });
    },
  },
  {
    name: "channelinfo", module: M,
    run: async (c) => {
      const ch = c.msg.mentions.channels.first() ?? c.msg.channel;
      return c.msg.reply({ embeds: [embed(`#${"name" in ch ? ch.name : ch.id}`).addFields({ name: "id", value: ch.id, inline: true }, { name: "created", value: ch.createdTimestamp ? ts(ch.createdTimestamp) : "unknown", inline: true })] });
    },
  },
  {
    name: "color", module: M,
    run: async (c) => {
      const hex = /^#?([0-9a-f]{6})$/i.exec(c.args[0] ?? "")?.[1];
      if (!hex) return c.msg.reply("a hex colour like `#ff6b86`.");
      return c.msg.reply({ embeds: [embed(`#${hex}`).setColor(parseInt(hex, 16)).setThumbnail(`https://singlecolorimage.com/get/${hex}/64x64`)] });
    },
  },
  {
    name: "remind", module: M,
    run: async (c) => {
      const ms = parseDuration(c.args[0]);
      const text = c.args.slice(1).join(" ");
      if (!ms || !text) return c.msg.reply("like `remind 1h stretch`.");
      const at = Date.now() + ms;
      await kvSet(`remind:${at}:${c.msg.id}`, { user: c.msg.author.id, channel: c.msg.channelId, text, link: c.msg.url }, at);
      return c.msg.reply(`ok, i will remind you in ${humanDuration(ms)}.`);
    },
  },
  {
    name: "afk", module: M,
    run: async (c) => {
      await kvSet(`afk:${c.msg.guildId}:${c.msg.author.id}`, { reason: c.rest.slice(0, 200) || "away", since: Date.now() });
      return c.msg.reply("you are afk. i will tell people.");
    },
  },
  {
    name: "help", module: M,
    run: (c) => c.msg.reply(`everything pup can do lives at https://wag.moe/commands . the prefix here is \`${c.prefix}\`.`),
  },
];
