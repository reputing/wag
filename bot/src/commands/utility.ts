import { kvSet } from "../api.js";
import { PermissionFlagsBits } from "discord.js";
import { TOY_NAMES, registry } from "../registry.js";
import type { Cmd, Toy } from "../types.js";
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
    run: async (c) => {
      const q = c.rest.toLowerCase();
      if (q) {
        const hit = registry.cmds.find((x) => x.name === q || x.aliases?.includes(q));
        if (!hit) return c.msg.reply(`no command called that. try \`${c.prefix}help\`.`);
        return c.msg.reply({ embeds: [embed(`${c.prefix}${hit.name}`, `${TOY_NAMES[hit.module] ?? hit.module}${hit.aliases?.length ? `\naliases: ${hit.aliases.join(", ")}` : ""}\nfull details: https://wag.moe/commands`)] });
      }
      const by = new Map<string, string[]>();
      for (const x of registry.cmds) by.set(x.module, [...(by.get(x.module) ?? []), x.name]);
      const e = embed("pup", `the prefix here is \`${c.prefix}\`. \`${c.prefix}help ban\` shows one command. everything, explained: https://wag.moe/commands`);
      for (const [mod, names] of by) e.addFields({ name: TOY_NAMES[mod] ?? mod, value: names.map((n) => `\`${n}\``).join(" ").slice(0, 1000) });
      return c.msg.reply({ embeds: [e] });
    },
  },
  {
    name: "weather", module: M,
    run: async (c) => {
      if (!c.rest) return c.msg.reply("which city?");
      const j = (await fetch(`https://wttr.in/${encodeURIComponent(c.rest)}?format=j1`).then((r) => (r.ok ? r.json() : null)).catch(() => null)) as { current_condition?: { temp_C: string; FeelsLikeC: string; humidity: string; weatherDesc: { value: string }[]; windspeedKmph: string }[]; nearest_area?: { areaName: { value: string }[]; country: { value: string }[] }[] } | null;
      const w = j?.current_condition?.[0];
      if (!w) return c.msg.reply("i could not find that place.");
      const a = j?.nearest_area?.[0];
      return c.msg.reply({ embeds: [embed(`${a?.areaName[0]?.value ?? c.rest}, ${a?.country[0]?.value ?? ""}`, `${w.weatherDesc[0]?.value}\n${w.temp_C}°C, feels like ${w.FeelsLikeC}°C\nhumidity ${w.humidity}%, wind ${w.windspeedKmph} km/h`)] });
    },
  },
  {
    name: "translate", module: M,
    run: async (c) => {
      const [lang, ...t] = c.args;
      const text = t.join(" ");
      if (!lang || !text) return c.msg.reply("`translate language text`, like `translate es good morning` (use a language code).");
      const j = (await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(lang)}&dt=t&q=${encodeURIComponent(text)}`).then((r) => (r.ok ? r.json() : null)).catch(() => null)) as [[string, string][]] | null;
      const out = j?.[0]?.map((x) => x[0]).join("");
      return c.msg.reply(out ? { embeds: [embed(`to ${lang}`, out)] } : "that did not work. check the language code.");
    },
  },
  {
    name: "emoji add", module: M, perms: PermissionFlagsBits.ManageGuildExpressions,
    run: async (c) => {
      const name = c.args[0];
      const link = c.args[1] ?? c.msg.attachments.first()?.url;
      if (!name || !link) return c.msg.reply("`emoji add name link`, or attach an image.");
      const e = await c.msg.guild.emojis.create({ attachment: link, name }).catch(() => null);
      return c.msg.reply(e ? `added ${e}.` : "discord did not accept that image.");
    },
  },
];

export const utilityToy: Toy = { commands: utility };
