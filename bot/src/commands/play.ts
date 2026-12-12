import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType, type Message } from "discord.js";
import { kvGet, kvSet } from "../api.js";
import type { Cmd, Ctx, Toy } from "../types.js";
import { embed, idFrom, resolveMember } from "../util.js";

const M = "play";
const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)] as T;

const bal = async (g: string, u: string) => (await kvGet<number>(`bal:${g}:${u}`)) ?? 0;
const setBal = (g: string, u: string, n: number) => kvSet(`bal:${g}:${u}`, Math.max(0, Math.floor(n)));

/** parse a bet and check the wallet, or say why not */
async function bet(c: Ctx, arg: string | undefined): Promise<number | null> {
  const have = await bal(c.msg.guildId, c.msg.author.id);
  const n = arg === "all" ? have : Number(arg);
  if (!Number.isInteger(n) || n < 1) {
    await c.msg.reply("bet a whole number of bones, or `all`.");
    return null;
  }
  if (n > have) {
    await c.msg.reply(`you only have ${have} bones.`);
    return null;
  }
  return n;
}

const action = (name: string, lines: string[], tail: string): Cmd => ({
  name, module: M,
  run: async (c) => {
    const id = idFrom(c.args[0]);
    if (!id) return c.msg.reply(`who do you ${name}? \`${c.prefix}${name} @user\``);
    return c.msg.reply(`${c.msg.author} ${pick(lines)} <@${id}>${tail}`);
  },
});

const card = () => Math.min(10, 1 + Math.floor(Math.random() * 13));
const total = (h: number[]) => {
  let t = h.reduce((a, b) => a + b, 0);
  if (h.includes(1) && t + 10 <= 21) t += 10;
  return t;
};

const SLOTS = ["🍒", "🍋", "🔔", "🦴", "⭐"];
const ANSWERS = ["yes, obviously.", "no.", "ask again later.", "definitely.", "i would not.", "signs point to yes.", "very doubtful.", "woof, yes.", "absolutely not.", "it is certain."];

const commands: Cmd[] = [
  {
    name: "daily", module: M,
    run: async (c) => {
      const k = `daily:${c.msg.guildId}:${c.msg.author.id}`;
      const last = (await kvGet<number>(k)) ?? 0;
      const wait = 22 * 3600_000 - (Date.now() - last);
      if (wait > 0) return c.msg.reply(`come back in ${Math.ceil(wait / 3600_000)}h.`);
      await kvSet(k, Date.now());
      const gain = 100 + Math.floor(Math.random() * 101);
      await setBal(c.msg.guildId, c.msg.author.id, (await bal(c.msg.guildId, c.msg.author.id)) + gain);
      return c.msg.reply(`${gain} bones, fresh from the yard.`);
    },
  },
  {
    name: "balance", aliases: ["bal"], module: M,
    run: async (c) => {
      const m = c.args[0] ? await resolveMember(c.msg.guild, c.args[0]) : c.msg.member;
      if (!m) return c.msg.reply("who?");
      return c.msg.reply(`${m.displayName} has ${await bal(c.msg.guildId, m.id)} bones.`);
    },
  },
  {
    name: "give", module: M,
    run: async (c) => {
      const m = await resolveMember(c.msg.guild, c.args[0]);
      if (!m || m.user.bot || m.id === c.msg.author.id) return c.msg.reply("`give @user amount`");
      const n = await bet(c, c.args[1]);
      if (!n) return;
      await setBal(c.msg.guildId, c.msg.author.id, (await bal(c.msg.guildId, c.msg.author.id)) - n);
      await setBal(c.msg.guildId, m.id, (await bal(c.msg.guildId, m.id)) + n);
      return c.msg.reply(`gave ${n} bones to ${m.displayName}.`);
    },
  },
  {
    name: "coinflip", module: M,
    run: async (c) => {
      const side = c.args[1];
      if (side !== "heads" && side !== "tails") return c.msg.reply("`coinflip amount heads` or `tails`");
      const n = await bet(c, c.args[0]);
      if (!n) return;
      const res = Math.random() < 0.5 ? "heads" : "tails";
      const have = await bal(c.msg.guildId, c.msg.author.id);
      await setBal(c.msg.guildId, c.msg.author.id, res === side ? have + n : have - n);
      return c.msg.reply(res === side ? `${res}! you win ${n} bones.` : `${res}. you lose ${n} bones.`);
    },
  },
  {
    name: "slots", module: M,
    run: async (c) => {
      const n = await bet(c, c.args[0]);
      if (!n) return;
      const r = [pick(SLOTS), pick(SLOTS), pick(SLOTS)];
      const mult = r[0] === r[1] && r[1] === r[2] ? 5 : r[0] === r[1] || r[1] === r[2] || r[0] === r[2] ? 1.5 : 0;
      const have = await bal(c.msg.guildId, c.msg.author.id);
      await setBal(c.msg.guildId, c.msg.author.id, have - n + Math.floor(n * mult));
      return c.msg.reply(`${r.join(" ")}\n${mult ? `you win ${Math.floor(n * mult)} bones.` : `no luck. you lose ${n}.`}`);
    },
  },
  {
    name: "blackjack", module: M,
    run: async (c) => {
      const n = await bet(c, c.args[0]);
      if (!n) return;
      const me = [card(), card()];
      const dealer = [card(), card()];
      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setCustomId("hit").setLabel("hit").setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId("stand").setLabel("stand").setStyle(ButtonStyle.Secondary),
      );
      const show = (end = false) => embed("blackjack", `you: ${me.join(" ")} (${total(me)})\ndealer: ${end ? `${dealer.join(" ")} (${total(dealer)})` : `${dealer[0]} ?`}`);
      const m: Message = await c.msg.reply({ embeds: [show()], components: [row] });
      const finish = async (why: "bust" | "stand") => {
        if (why === "stand") while (total(dealer) < 17) dealer.push(card());
        const you = total(me);
        const dl = total(dealer);
        const win = why !== "bust" && (dl > 21 || you > dl);
        const tie = why !== "bust" && you === dl;
        const have = await bal(c.msg.guildId, c.msg.author.id);
        await setBal(c.msg.guildId, c.msg.author.id, win ? have + n : tie ? have : have - n);
        await m.edit({ embeds: [show(true).setFooter({ text: win ? `you win ${n} bones` : tie ? "push" : `you lose ${n} bones` })], components: [] });
      };
      const col = m.createMessageComponentCollector({ componentType: ComponentType.Button, time: 60_000, filter: (i) => i.user.id === c.msg.author.id });
      col.on("collect", async (i) => {
        await i.deferUpdate();
        if (i.customId === "hit") {
          me.push(card());
          if (total(me) > 21) {
            col.stop("done");
            return finish("bust");
          }
          return void m.edit({ embeds: [show()] });
        }
        col.stop("done");
        return finish("stand");
      });
      col.on("end", (_, why) => why !== "done" && void m.edit({ components: [] }).catch(() => null));
    },
  },
  {
    name: "fetch", module: M,
    run: async (c) => {
      const k = `fetch:${c.msg.guildId}:${c.msg.author.id}`;
      const last = (await kvGet<number>(k)) ?? 0;
      if (Date.now() - last < 600_000) return c.msg.reply("pup is tired. try again in a few minutes.");
      await kvSet(k, Date.now());
      const gain = 10 + Math.floor(Math.random() * 40);
      await setBal(c.msg.guildId, c.msg.author.id, (await bal(c.msg.guildId, c.msg.author.id)) + gain);
      return c.msg.reply(`${pick(["a stick", "a tennis ball", "a very old sock", "a frisbee", "somebody's slipper"])}! ${gain} bones.`);
    },
  },
  action("pat", ["gives a gentle pat to", "pats", "ruffles the fur of"], " 🐾"),
  action("boop", ["boops", "gives a tiny boop to"], " on the nose"),
  action("hug", ["hugs", "gives a big squishy hug to", "wraps up"], " 💞"),
  {
    name: "8ball", module: M,
    run: (c) => (c.rest ? c.msg.reply(`🎱 ${pick(ANSWERS)}`) : c.msg.reply("ask a question first.")),
  },
  {
    name: "ship", module: M,
    run: async (c) => {
      const ids = [...c.rest.matchAll(/\d{15,22}/g)].map((m) => m[0]);
      if (ids.length < 2) return c.msg.reply("`ship @user @user`");
      const seed = [...ids.slice(0, 2).sort().join("")].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 101, 7);
      return c.msg.reply(`<@${ids[0]}> and <@${ids[1]}>: **${seed}%**  ${"💗".repeat(Math.round(seed / 20))}`);
    },
  },
  {
    name: "trivia", module: M,
    run: async (c) => {
      const res = await fetch("https://opentdb.com/api.php?amount=1&type=multiple&encode=url3986").then((r) => r.json()).catch(() => null) as { results?: { question: string; correct_answer: string; incorrect_answers: string[] }[] } | null;
      const q = res?.results?.[0];
      if (!q) return c.msg.reply("the trivia machine is asleep. try again.");
      const dec = decodeURIComponent;
      const answers = [q.correct_answer, ...q.incorrect_answers].map(dec).sort(() => Math.random() - 0.5);
      const right = dec(q.correct_answer);
      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(answers.map((a, i) => new ButtonBuilder().setCustomId(`t${i}`).setLabel(a.slice(0, 80)).setStyle(ButtonStyle.Secondary)));
      const m = await c.msg.reply({ embeds: [embed("trivia", dec(q.question))], components: [row] });
      const col = m.createMessageComponentCollector({ componentType: ComponentType.Button, time: 20_000, max: 1 });
      col.on("collect", async (i) => {
        const ok = answers[Number(i.customId.slice(1))] === right;
        if (ok) await setBal(c.msg.guildId, i.user.id, (await bal(c.msg.guildId, i.user.id)) + 25);
        await i.update({ embeds: [embed("trivia", `${dec(q.question)}\n\n${ok ? `${i.user} got it! +25 bones` : `${i.user} missed it`}. answer: **${right}**`)], components: [] });
      });
      col.on("end", (x) => x.size === 0 && void m.edit({ embeds: [embed("trivia", `time is up. it was **${right}**.`)], components: [] }).catch(() => null));
    },
  },
  {
    name: "tictactoe", module: M,
    run: async (c) => {
      const o = await resolveMember(c.msg.guild, c.args[0]);
      if (!o || o.user.bot || o.id === c.msg.author.id) return c.msg.reply("`tictactoe @user`");
      const board: (string | null)[] = Array(9).fill(null);
      const players = [c.msg.author.id, o.id];
      let turn = 0;
      const lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
      const rows = (dead = false) => [0, 1, 2].map((r) => new ActionRowBuilder<ButtonBuilder>().addComponents([0, 1, 2].map((k) => {
        const i = r * 3 + k;
        return new ButtonBuilder().setCustomId(`ttt${i}`).setLabel(board[i] ?? "·").setStyle(board[i] === "X" ? ButtonStyle.Danger : board[i] === "O" ? ButtonStyle.Primary : ButtonStyle.Secondary).setDisabled(dead || board[i] !== null);
      })));
      const m = await c.msg.reply({ content: `<@${players[0]}> (X) vs <@${players[1]}> (O). x goes first.`, components: rows() });
      const col = m.createMessageComponentCollector({ componentType: ComponentType.Button, time: 300_000 });
      col.on("collect", async (i) => {
        if (i.user.id !== players[turn]) return void i.reply({ content: "not your turn.", ephemeral: true });
        board[Number(i.customId.slice(3))] = turn === 0 ? "X" : "O";
        const won = lines.some((l) => l.every((x) => board[x] === (turn === 0 ? "X" : "O")));
        if (won || board.every(Boolean)) {
          col.stop("done");
          return void i.update({ content: won ? `<@${players[turn]}> wins!` : "a draw.", components: rows(true) });
        }
        turn = 1 - turn;
        await i.update({ content: `<@${players[turn]}>, your move.`, components: rows() });
      });
      col.on("end", (_, why) => why !== "done" && void m.edit({ components: rows(true) }).catch(() => null));
    },
  },
];

export const play: Toy = { commands };
