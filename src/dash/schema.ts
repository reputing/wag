import type { ModuleId } from "@/data/types";
import type { ChannelKind, Col, GuildSettings, MessageValue, ModuleState, Values } from "@/dash/types";

/**
 * Every setting of every toy, written down once. The module pages are drawn from this, the store builds its
 * defaults from it, and the real bot will read the same shapes. A field is a key, a label in plain words,
 * a default, and how it is edited.
 */

export type Opt = readonly [value: string, label: string];

interface Base {
  key: string;
  label: string;
  hint?: string;
  /** only for servers with pup+ */
  plus?: boolean;
  /** the row dims while this says no, e.g. a message editor under a switch that is off */
  when?: (v: Values) => boolean;
}

export type FieldDef =
  | (Base & { type: "switch"; def: boolean })
  | (Base & { type: "select"; def: string; options: readonly Opt[] })
  | (Base & { type: "number"; def: number; min: number; max: number; unit?: string })
  | (Base & { type: "slider"; def: number; min: number; max: number; unit?: string })
  | (Base & { type: "duration"; def: number; max?: number })
  | (Base & { type: "text"; def: string; placeholder?: string; max?: number })
  | (Base & { type: "channel"; def: string; kinds?: readonly ChannelKind[]; clearable?: boolean })
  | (Base & { type: "channels"; def: string[]; kinds?: readonly ChannelKind[] })
  | (Base & { type: "role"; def: string; clearable?: boolean })
  | (Base & { type: "roles"; def: string[] })
  | (Base & { type: "tags"; def: string[]; placeholder?: string })
  | (Base & { type: "color"; def: string })
  | (Base & { type: "message"; def: MessageValue; vars: readonly string[]; plain?: boolean })
  | (Base & { type: "rows"; def: Values[]; columns: readonly Col[]; add: string; max?: number; empty: string })
  | (Base & { type: "events"; def: Record<string, string>; events: readonly { id: string; label: string; hint?: string }[] });

export interface SectionDef {
  id: string;
  title: string;
  hint?: string;
  plus?: boolean;
  fields: readonly FieldDef[];
}

export interface ModuleSchema {
  tips?: readonly string[];
  /** a live picture that sits beside the settings */
  aside?: "rank";
  sections: readonly SectionDef[];
}

/* ---------------------------------------------------------------------------- small builders */

const sw = (key: string, label: string, def: boolean, hint?: string, extra: Partial<Base> = {}): FieldDef => ({ type: "switch", key, label, def, ...(hint ? { hint } : {}), ...extra });
const num = (key: string, label: string, def: number, min: number, max: number, unit?: string, hint?: string, extra: Partial<Base> = {}): FieldDef => ({ type: "number", key, label, def, min, max, ...(unit ? { unit } : {}), ...(hint ? { hint } : {}), ...extra });
const dur = (key: string, label: string, def: number, hint?: string, extra: Partial<Base> & { max?: number } = {}): FieldDef => ({ type: "duration", key, label, def, ...(hint ? { hint } : {}), ...extra });
const sel = (key: string, label: string, def: string, options: readonly Opt[], hint?: string, extra: Partial<Base> = {}): FieldDef => ({ type: "select", key, label, def, options, ...(hint ? { hint } : {}), ...extra });
const txt = (key: string, label: string, def: string, placeholder?: string, hint?: string, extra: Partial<Base> & { max?: number } = {}): FieldDef => ({ type: "text", key, label, def, ...(placeholder ? { placeholder } : {}), ...(hint ? { hint } : {}), ...extra });
const ch = (key: string, label: string, def: string, hint?: string, extra: Partial<Base> & { kinds?: readonly ChannelKind[]; clearable?: boolean } = {}): FieldDef => ({ type: "channel", key, label, def, clearable: true, ...(hint ? { hint } : {}), ...extra });
const chs = (key: string, label: string, def: string[], hint?: string, extra: Partial<Base> = {}): FieldDef => ({ type: "channels", key, label, def, ...(hint ? { hint } : {}), ...extra });
const role = (key: string, label: string, def: string, hint?: string, extra: Partial<Base> = {}): FieldDef => ({ type: "role", key, label, def, clearable: true, ...(hint ? { hint } : {}), ...extra });
const roles = (key: string, label: string, def: string[], hint?: string, extra: Partial<Base> = {}): FieldDef => ({ type: "roles", key, label, def, ...(hint ? { hint } : {}), ...extra });
const tags = (key: string, label: string, def: string[], placeholder?: string, hint?: string, extra: Partial<Base> = {}): FieldDef => ({ type: "tags", key, label, def, ...(placeholder ? { placeholder } : {}), ...(hint ? { hint } : {}), ...extra });
const msg = (key: string, label: string, def: Partial<MessageValue>, vars: readonly string[], hint?: string, extra: Partial<Base> & { plain?: boolean } = {}): FieldDef => ({
  type: "message",
  key,
  label,
  vars,
  def: { content: "", embed: true, title: "", description: "", color: "#ff6b86", footer: "", button: "", ...def },
  ...(hint ? { hint } : {}),
  ...extra,
});

const SECOND = 1;
const MIN = 60;
const HOUR = 3600;
const DAY = 86400;

const ACTIONS: readonly Opt[] = [
  ["warn", "warn"],
  ["timeout", "time out"],
  ["kick", "kick"],
  ["ban", "ban"],
];

/* ---------------------------------------------------------------------------- the toys */

export const SCHEMA: Readonly<Record<ModuleId, ModuleSchema>> = {
  guard: {
    tips: ["pup writes every action into the mod log channel, so the whole team can read the same story."],
    sections: [
      {
        id: "trail",
        title: "the paper trail",
        hint: "where pup writes down what mods do",
        fields: [
          ch("modlog", "mod log channel", "mod-log", "every ban, kick, timeout and warning is filed here.", { kinds: ["text"] }),
          sw("dm", "tell people why", true, "pup sends the member a message with the reason when they are actioned."),
          sw("needreason", "ask mods for a reason", false, "a mod command with no reason is refused."),
          sw("tidy", "tidy up mod commands", true, "removes the command message after it runs, so the channel stays clean."),
        ],
      },
      {
        id: "who",
        title: "who can mod",
        fields: [
          roles("modroles", "mod roles", ["mods", "admins"], "people with these roles can use the mod commands."),
          sw("immune", "staff are immune", true, "mods cannot action other mods."),
        ],
      },
      {
        id: "warnings",
        title: "warnings",
        hint: "what happens as they pile up",
        fields: [
          {
            type: "rows",
            key: "ladder",
            label: "the warning ladder",
            hint: "when a member reaches this many warnings, pup does this.",
            add: "add a step",
            max: 8,
            empty: "no steps yet. warnings are only written down.",
            columns: [
              { key: "warns", label: "at warnings", kind: "number", min: 1, max: 50 },
              { key: "action", label: "pup will", kind: "select", options: ACTIONS },
              { key: "length", label: "for", kind: "duration", when: (r) => r.action === "timeout" },
            ],
            def: [
              { warns: 3, action: "timeout", length: HOUR },
              { warns: 5, action: "kick", length: 0 },
              { warns: 7, action: "ban", length: 0 },
            ],
          },
          num("expiry", "warnings fade after", 30, 0, 365, "days", "0 means they never fade."),
        ],
      },
      {
        id: "punish",
        title: "timeouts and bans",
        fields: [
          dur("timeout", "default timeout", 10 * MIN, "used when a mod does not say how long."),
          sel("purge", "when someone is banned, delete their messages from", "1d", [
            ["none", "nothing"],
            ["1h", "the last hour"],
            ["1d", "the last day"],
            ["7d", "the last week"],
          ]),
          txt("appeal", "ban appeal link", "", "https://forms.example/appeal", "pup adds this to the message a banned member receives."),
        ],
      },
    ],
  },

  watch: {
    tips: ["anti nuke and anti raid act in seconds, which is why pup asks for strong permissions when it joins."],
    sections: [
      {
        id: "nuke",
        title: "anti nuke",
        hint: "stops a rogue admin or a hacked bot from wrecking the server",
        fields: [
          sw("nuke", "guard against mass actions", true),
          num("bans", "mass bans before pup steps in", 3, 1, 25, "in 10s", undefined, { when: (v) => v.nuke === true }),
          num("chdel", "channels deleted", 3, 1, 25, "in 10s", undefined, { when: (v) => v.nuke === true }),
          num("roledel", "roles deleted", 3, 1, 25, "in 10s", undefined, { when: (v) => v.nuke === true }),
          sel(
            "nukeact",
            "then pup will",
            "strip",
            [
              ["strip", "take their roles away"],
              ["kick", "kick them"],
              ["ban", "ban them"],
            ],
            undefined,
            { when: (v) => v.nuke === true },
          ),
          roles("trusted", "trusted roles", ["admins"], "never counted as a threat.", { when: (v) => v.nuke === true }),
          ch("nukelog", "tell staff in", "mod-log", undefined, { kinds: ["text"], when: (v) => v.nuke === true }),
        ],
      },
      {
        id: "raid",
        title: "anti raid",
        hint: "slows down a wave of new joiners",
        fields: [
          sw("raid", "watch for raids", true),
          num("joins", "joins that count as a raid", 8, 3, 60, "in 10s", undefined, { when: (v) => v.raid === true }),
          sel(
            "raidact",
            "when a raid starts",
            "lock",
            [
              ["lock", "pause server invites"],
              ["kick", "kick the new joiners"],
              ["ban", "ban the new joiners"],
              ["alert", "only tell staff"],
            ],
            undefined,
            { when: (v) => v.raid === true },
          ),
          sw("gate", "hold back new accounts", false, "accounts younger than the age below cannot join.", { when: (v) => v.raid === true }),
          num("age", "youngest account allowed", 3, 0, 90, "days", undefined, { when: (v) => v.raid === true && v.gate === true }),
        ],
      },
      {
        id: "filters",
        title: "chat filters",
        hint: "quiet cleanup while you sleep",
        fields: [
          sw("invites", "block invite links", true),
          sw("links", "block every link", false),
          sw("caps", "block shouting", false, "messages that are mostly capital letters."),
          sw("spam", "block spam and floods", true),
          sw("mentions", "block mass mentions", true),
          num("maxmentions", "mentions allowed in one message", 5, 2, 30, undefined, undefined, { when: (v) => v.mentions === true }),
          tags("badwords", "blocked words", [], "type a word, press enter", "pup deletes messages with these. capital letters do not matter."),
          sel("filteract", "when a message is blocked", "delete", [
            ["delete", "just delete it"],
            ["warn", "delete it and warn them"],
            ["timeout", "delete it and time them out"],
          ]),
          roles("exempt", "exempt roles", ["mods", "admins"]),
          chs("exemptch", "exempt channels", ["staff-chat"]),
        ],
      },
    ],
  },

  trail: {
    tips: ["give each kind of event its own channel and the logs stay readable. leave one off if you do not need it."],
    sections: [
      {
        id: "where",
        title: "where things go",
        hint: "pick a channel for each kind of event, or leave it off",
        fields: [
          {
            type: "events",
            key: "events",
            label: "events",
            events: [
              { id: "msgdelete", label: "deleted messages", hint: "with who wrote them and what they said" },
              { id: "msgedit", label: "edited messages", hint: "before and after" },
              { id: "join", label: "joins", hint: "and how old the account is" },
              { id: "leave", label: "leaves", hint: "and which roles they had" },
              { id: "ban", label: "bans and kicks" },
              { id: "timeout", label: "timeouts" },
              { id: "roles", label: "role changes" },
              { id: "nick", label: "name changes" },
              { id: "voice", label: "voice channel activity" },
              { id: "channels", label: "channel changes" },
              { id: "invites", label: "invites made" },
            ],
            def: { msgdelete: "message-log", msgedit: "message-log", join: "member-log", leave: "member-log", ban: "mod-log", timeout: "mod-log", roles: "member-log", nick: "member-log", voice: "voice-log", channels: "mod-log", invites: "" },
          },
        ],
      },
      {
        id: "skip",
        title: "what to skip",
        fields: [
          chs("ignore", "channels pup does not log", ["staff-chat"]),
          sw("ignorebots", "ignore bots", true),
          sw("keepimages", "keep deleted pictures for a week", false, "so mods can still see what was posted.", { plus: true }),
        ],
      },
    ],
  },

  welcome: {
    tips: ["the variables in curly brackets turn into the new member’s name, the server and more. the preview shows how it will look."],
    sections: [
      {
        id: "hello",
        title: "welcome message",
        fields: [
          sw("send", "greet new members", true),
          ch("wchannel", "greeting channel", "welcome", undefined, { kinds: ["text"], when: (v) => v.send === true }),
          msg(
            "wmsg",
            "the greeting",
            { content: "hey {user}, welcome in!", title: "welcome to {server}", description: "you are member number {count}. say hi in #general and read the rules first.", footer: "pup says woof" },
            ["user", "user.name", "server", "server.members", "count"],
            undefined,
            { when: (v) => v.send === true },
          ),
          sw("dmwelcome", "also send a private hello", false, "a short message straight to their dms.", { when: (v) => v.send === true }),
        ],
      },
      {
        id: "bye",
        title: "goodbye message",
        fields: [
          sw("bye", "say goodbye", false),
          ch("bchannel", "goodbye channel", "welcome", undefined, { kinds: ["text"], when: (v) => v.bye === true }),
          msg("bmsg", "the goodbye", { embed: false, content: "{user.name} left {server}. take care." }, ["user.name", "server", "server.members"], undefined, { plain: true, when: (v) => v.bye === true }),
        ],
      },
      {
        id: "door",
        title: "front door",
        fields: [
          sw("gate", "make people accept the rules first", false, "new members only see the welcome channel until they press the button."),
          ch("rules", "rules channel", "rules", undefined, { kinds: ["text"], when: (v) => v.gate === true }),
        ],
      },
    ],
  },

  roles: {
    sections: [
      {
        id: "auto",
        title: "starter roles",
        fields: [
          roles("autoroles", "give every new member", ["newcomer"]),
          roles("botroles", "give every new bot", ["bots"]),
          dur("delay", "wait before giving roles", 0, "0 means right away."),
          sw("sticky", "give roles back when someone rejoins", true),
        ],
      },
      {
        id: "menus",
        title: "role menus",
        hint: "members pick their own roles",
        fields: [
          ch("menuchan", "post the menu in", "rules", undefined, { kinds: ["text"] }),
          txt("menutitle", "menu title", "pick your roles", "pick your roles"),
          sel("menustyle", "style", "buttons", [
            ["buttons", "buttons"],
            ["dropdown", "a dropdown"],
            ["reactions", "emoji reactions"],
          ]),
          {
            type: "rows",
            key: "menu",
            label: "the roles on offer",
            add: "add a role",
            max: 20,
            empty: "no roles on the menu yet.",
            columns: [
              { key: "label", label: "label", kind: "text", placeholder: "gamer", wide: true },
              { key: "role", label: "role", kind: "role" },
            ],
            def: [
              { label: "gamer", role: "vip" },
              { label: "night owl", role: "members" },
            ],
          },
        ],
      },
      {
        id: "temp",
        title: "roles that expire",
        fields: [
          sw("temp", "let mods hand out roles that wear off", true),
          dur("tempmax", "longest a role may last", 30 * DAY, undefined, { when: (v) => v.temp === true }),
          roles("locked", "roles members can never pick for themselves", ["admins", "mods"]),
        ],
      },
    ],
  },

  tickets: {
    tips: ["members press one button, pup opens a private channel for them and the staff, and keeps a transcript when it closes."],
    sections: [
      {
        id: "panel",
        title: "the panel",
        hint: "the message people press to open a ticket",
        fields: [
          ch("pchannel", "post the panel in", "tickets", undefined, { kinds: ["text"] }),
          msg(
            "pmsg",
            "the panel message",
            { content: "", title: "need a paw?", description: "press the button and a private channel opens just for you and the staff.", footer: "transcripts are saved when a ticket closes", button: "open a ticket" },
            ["server"],
          ),
          tags("types", "kinds of ticket", ["question", "bug report", "other"], "type a kind, press enter", "people pick one when they open a ticket."),
        ],
      },
      {
        id: "rules",
        title: "how tickets work",
        fields: [
          ch("category", "open tickets go under", "support", undefined, { kinds: ["category"] }),
          roles("staff", "who can see tickets", ["mods", "helpers"]),
          num("limit", "open tickets per member", 2, 1, 10),
          sel("naming", "name channels like", "number", [
            ["number", "ticket-0042"],
            ["name", "ticket-mochi"],
          ]),
          sw("claim", "let staff claim a ticket", true),
          dur("autoclose", "close a ticket after silence for", 2 * DAY, "0 means never."),
        ],
      },
      {
        id: "after",
        title: "afterwards",
        fields: [
          ch("transcripts", "save transcripts in", "transcripts", undefined, { kinds: ["text"] }),
          sw("dmtranscript", "send the member a copy", true),
          sw("rating", "ask for a rating when it closes", false, undefined, { plus: true }),
        ],
      },
    ],
  },

  levels: {
    aside: "rank",
    tips: ["xp is only given once per wait time, so spamming does not level anyone up faster."],
    sections: [
      {
        id: "xp",
        title: "earning xp",
        fields: [
          { type: "slider", key: "xp", label: "xp for each message", def: 20, min: 5, max: 50, unit: "xp" },
          dur("cd", "wait between xp gains", MIN, undefined, { max: 10 * MIN }),
          sw("voice", "time in voice earns xp", true),
          num("voicerate", "xp for each minute in voice", 8, 1, 40, "xp", undefined, { when: (v) => v.voice === true }),
          chs("noxp", "channels that give no xp", ["bot-commands"]),
          roles("noxproles", "roles that earn no xp", ["muted"]),
        ],
      },
      {
        id: "up",
        title: "level ups",
        fields: [
          sel("announce", "tell people when they level up", "channel", [
            ["same", "in the same channel"],
            ["channel", "in a set channel"],
            ["dm", "in a private message"],
            ["off", "nowhere"],
          ]),
          ch("lchannel", "level up channel", "level-ups", undefined, { kinds: ["text"], when: (v) => v.announce === "channel" }),
          msg("lmsg", "the message", { embed: false, content: "{user} reached level {level}. nice one." }, ["user", "user.name", "level", "xp"], undefined, { plain: true, when: (v) => v.announce !== "off" }),
        ],
      },
      {
        id: "rewards",
        title: "role rewards",
        hint: "a role for reaching a level",
        fields: [
          {
            type: "rows",
            key: "rewards",
            label: "rewards",
            add: "add a reward",
            max: 15,
            empty: "no rewards yet.",
            columns: [
              { key: "level", label: "at level", kind: "number", min: 1, max: 200 },
              { key: "role", label: "give the role", kind: "role", wide: true },
            ],
            def: [
              { level: 5, role: "level 5" },
              { level: 10, role: "level 10" },
              { level: 20, role: "level 20" },
              { level: 30, role: "level 30" },
            ],
          },
          sw("stack", "keep earlier rewards", true, "off means each new reward replaces the one before it."),
        ],
      },
      {
        id: "card",
        title: "rank card",
        fields: [
          { type: "color", key: "cardcolor", label: "card colour", def: "#ff6b86" },
          sw("cardbg", "your own card background", false, "members can pick from art you upload.", { plus: true }),
        ],
      },
    ],
  },

  play: {
    sections: [
      {
        id: "bones",
        title: "bones",
        hint: "the server’s pretend money",
        fields: [
          txt("currency", "what the money is called", "bones", "bones", undefined, { max: 16 }),
          num("daily", "daily reward", 150, 10, 5000),
          num("workmin", "work pays at least", 20, 1, 5000),
          num("workmax", "work pays at most", 120, 1, 10000),
          sw("rob", "let members steal from each other", false),
        ],
      },
      {
        id: "games",
        title: "games",
        fields: [
          sw("blackjack", "blackjack", true),
          sw("coinflip", "coinflip", true),
          sw("slots", "slots", true),
          sw("trivia", "trivia", true),
          num("maxbet", "highest bet", 5000, 10, 100000),
          chs("gamechannels", "only allow games in", ["bot-commands", "game-night"], "leave empty to allow them everywhere."),
        ],
      },
      {
        id: "cuddles",
        title: "cuddles",
        fields: [sw("cuddles", "pats, hugs and cuddle commands", true)],
      },
    ],
  },

  howl: {
    sections: [
      {
        id: "star",
        title: "starboard",
        hint: "the best messages, pinned for everyone",
        fields: [
          sw("star", "turn the starboard on", true),
          ch("starchan", "starboard channel", "starboard", undefined, { kinds: ["text"], when: (v) => v.star === true }),
          num("stars", "stars a message needs", 3, 1, 25, "stars", undefined, { when: (v) => v.star === true }),
          txt("emoji", "star emoji", "⭐", "⭐", undefined, { max: 8, when: (v) => v.star === true }),
          sw("selfstar", "members can star their own messages", false, undefined, { when: (v) => v.star === true }),
        ],
      },
      {
        id: "ask",
        title: "polls and suggestions",
        fields: [
          ch("pollchan", "polls go in", "polls", undefined, { kinds: ["text"] }),
          ch("sugchan", "suggestions go in", "suggestions", undefined, { kinds: ["text"] }),
          sw("approve", "staff approve suggestions first", true),
        ],
      },
      {
        id: "give",
        title: "giveaways",
        fields: [
          ch("gwchan", "giveaways go in", "announcements", undefined, { kinds: ["text"] }),
          role("gwping", "ping this role", "members"),
          roles("gwmanage", "who can start giveaways", ["mods", "admins"]),
        ],
      },
      {
        id: "bday",
        title: "birthdays",
        fields: [
          sw("bday", "celebrate birthdays", true),
          ch("bdaychan", "birthday channel", "general", undefined, { kinds: ["text"], when: (v) => v.bday === true }),
          role("bdayrole", "birthday role", "vip", "worn for the day.", { when: (v) => v.bday === true }),
          msg("bdaymsg", "the message", { embed: false, content: "happy birthday {user}! 🎂" }, ["user", "user.name"], undefined, { plain: true, when: (v) => v.bday === true }),
        ],
      },
    ],
  },

  feeds: {
    tips: ["servers without pup+ can follow up to five accounts. pup+ raises that to fifty."],
    sections: [
      {
        id: "alerts",
        title: "alerts",
        hint: "twitch, youtube, tiktok and reddit, fetched straight into a channel",
        fields: [
          {
            type: "rows",
            key: "alerts",
            label: "accounts to follow",
            add: "add an account",
            max: 5,
            empty: "nothing followed yet.",
            columns: [
              {
                key: "platform",
                label: "where",
                kind: "select",
                options: [
                  ["twitch", "twitch"],
                  ["youtube", "youtube"],
                  ["tiktok", "tiktok"],
                  ["reddit", "reddit"],
                ],
              },
              { key: "handle", label: "name", kind: "text", placeholder: "mochi_plays", wide: true },
              { key: "channel", label: "post in", kind: "channel" },
            ],
            def: [
              { platform: "twitch", handle: "mochi_plays", channel: "announcements" },
              { platform: "youtube", handle: "mochimakes", channel: "announcements" },
            ],
          },
        ],
      },
      {
        id: "look",
        title: "how they look",
        fields: [
          msg("alertmsg", "the alert", { embed: false, content: "{streamer} just went live: {title} {url}" }, ["streamer", "title", "url"], undefined, { plain: true }),
          role("alertping", "ping a role", "", "leave empty to ping nobody."),
        ],
      },
    ],
  },

  music: {
    sections: [
      {
        id: "fm",
        title: "last.fm",
        fields: [
          sw("lastfm", "let members link last.fm", true),
          ch("npchan", "now playing posts go in", "bot-commands", undefined, { kinds: ["text"], when: (v) => v.lastfm === true }),
          sw("crowns", "crowns for the top listener of each artist", true, undefined, { when: (v) => v.lastfm === true }),
          sw("whoknows", "who knows an artist commands", true, undefined, { when: (v) => v.lastfm === true }),
          sel(
            "period",
            "charts look back over",
            "7day",
            [
              ["7day", "the last week"],
              ["1month", "the last month"],
              ["12month", "the last year"],
              ["overall", "all time"],
            ],
            undefined,
            { when: (v) => v.lastfm === true },
          ),
        ],
      },
    ],
  },

  voice: {
    tips: ["members join the hub channel, pup makes a channel just for them and tidies it away when it is empty."],
    sections: [
      {
        id: "hub",
        title: "join to create",
        fields: [
          ch("hub", "the hub channel", "join to create", undefined, { kinds: ["voice"] }),
          ch("vcat", "make channels under", "voice", undefined, { kinds: ["category"] }),
          txt("vname", "channel name", "{user.name}’s den", "{user.name}’s den", "{user.name} becomes the member’s name.", { max: 40 }),
          num("vlimit", "member limit", 0, 0, 99, "people", "0 means no limit."),
          sw("vdelete", "delete a channel when it is empty", true),
        ],
      },
      {
        id: "own",
        title: "what owners can do",
        fields: [sw("vrename", "rename their channel", true), sw("vlock", "lock it", true), sw("vhide", "hide it", true), sw("vtransfer", "hand it to someone else", true)],
      },
    ],
  },

  tricks: {
    sections: [
      {
        id: "auto",
        title: "autoresponders",
        hint: "pup answers when someone says something",
        fields: [
          {
            type: "rows",
            key: "auto",
            label: "replies",
            add: "add a reply",
            max: 10,
            empty: "no replies yet.",
            columns: [
              { key: "trigger", label: "when someone says", kind: "text", placeholder: "hello pup", wide: true },
              {
                key: "match",
                label: "matching",
                kind: "select",
                options: [
                  ["contains", "contains"],
                  ["exact", "is exactly"],
                  ["starts", "starts with"],
                ],
              },
              { key: "reply", label: "pup says", kind: "text", placeholder: "woof! hi {user}", wide: true },
            ],
            def: [{ trigger: "hello pup", match: "contains", reply: "woof! hi {user}" }],
          },
        ],
      },
      {
        id: "custom",
        title: "custom commands",
        fields: [
          {
            type: "rows",
            key: "custom",
            label: "commands",
            add: "add a command",
            max: 10,
            empty: "no commands yet.",
            columns: [
              { key: "name", label: "command", kind: "text", placeholder: "rules" },
              { key: "reply", label: "pup says", kind: "text", placeholder: "read the rules in #rules", wide: true },
            ],
            def: [{ name: "rules", reply: "please read #rules before chatting." }],
          },
        ],
      },
      {
        id: "scheduled",
        title: "scheduled messages",
        hint: "a message at the same time, again and again",
        plus: true,
        fields: [
          {
            type: "rows",
            key: "sched",
            label: "schedule",
            add: "add a message",
            max: 25,
            empty: "nothing scheduled.",
            columns: [
              { key: "channel", label: "post in", kind: "channel" },
              {
                key: "every",
                label: "every",
                kind: "select",
                options: [
                  ["hour", "hour"],
                  ["day", "day"],
                  ["week", "week"],
                ],
              },
              { key: "text", label: "message", kind: "text", placeholder: "drink some water", wide: true },
            ],
            def: [],
          },
        ],
      },
    ],
  },

  utility: {
    sections: [
      {
        id: "small",
        title: "the small stuff",
        fields: [
          sel("units", "weather units", "metric", [
            ["metric", "celsius"],
            ["imperial", "fahrenheit"],
          ]),
          sw("translate", "translate when someone reacts with a flag", true),
          sw("snipe", "let members see the last deleted message", false, "off by default, because people expect deleted things to stay gone."),
          sw("afk", "afk status", true),
          num("remindmax", "reminders each member may keep", 20, 1, 100),
          chs("disabled", "turn these commands off in", [], "pick channels where utility commands should stay quiet."),
        ],
      },
    ],
  },
};

/* ---------------------------------------------------------------------------- general settings */

export interface GeneralField {
  key: string;
  def: unknown;
}

export const GENERAL_DEFAULTS: Values = {
  prefix: ",",
  slash: true,
  language: "en",
  timezone: "utc",
  embedColor: "#ff6b86",
  botName: "pup",
  botFace: "paw",
};

/* ---------------------------------------------------------------------------- defaults */

/** a fresh server has no channels or roles picked: the starting values name nothing real */
export function fieldDefault(f: FieldDef): unknown {
  switch (f.type) {
    case "channel":
    case "role":
      return "";
    case "channels":
    case "roles":
      return [];
    case "events":
      return Object.fromEntries(f.events.map((e) => [e.id, ""]));
    case "rows":
      return [];
    default:
      return f.def;
  }
}

export function moduleDefaults(id: ModuleId): Values {
  const out: Values = {};
  for (const s of SCHEMA[id].sections) for (const f of s.fields) out[f.key] = structuredClone(fieldDefault(f));
  return out;
}

/** which toys start switched on in a fresh sample server */
const ON: readonly ModuleId[] = ["guard", "watch", "trail", "welcome", "roles", "tickets", "levels", "utility"];

export function defaultSettings(): GuildSettings {
  const modules = {} as Record<ModuleId, ModuleState>;
  for (const id of Object.keys(SCHEMA) as ModuleId[]) modules[id] = { enabled: ON.includes(id), values: moduleDefaults(id) };
  return { general: structuredClone(GENERAL_DEFAULTS), modules };
}

export { SECOND, MIN, HOUR, DAY };
