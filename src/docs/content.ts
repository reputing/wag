/**
 * The text of every guide. Written ahead of the bot, so it describes how pup is meant to work at launch
 * and gets checked against the real thing as it lands. Inline `code` and **bold** are drawn by Rich.
 */

export type Block =
  | { t: "p"; text: string }
  | { t: "h"; text: string }
  | { t: "steps"; items: readonly { title: string; text: string }[] }
  | { t: "list"; items: readonly string[] }
  | { t: "tip"; text: string }
  | { t: "warn"; text: string }
  | { t: "cmds"; names: readonly string[] }
  | { t: "code"; text: string }
  | { t: "table"; head: readonly string[]; rows: readonly (readonly string[])[] };

const p = (text: string): Block => ({ t: "p", text });
const h = (text: string): Block => ({ t: "h", text });
const tip = (text: string): Block => ({ t: "tip", text });
const warn = (text: string): Block => ({ t: "warn", text });
const list = (...items: string[]): Block => ({ t: "list", items });
const cmds = (...names: string[]): Block => ({ t: "cmds", names });

export const DOC_BODY: Readonly<Record<string, readonly Block[]>> = {
  "getting-started": [
    p("pup is one discord bot that does moderation, security, logging, tickets, levels, welcomes and a toy box of extras. you add it once, then switch on only the toys you want."),
    h("add pup to your server"),
    {
      t: "steps",
      items: [
        { title: "press fetch pup", text: "it is on the front page, in the side rail and in the footer. you need the manage server permission in the server you pick." },
        { title: "say yes to the permissions", text: "pup asks for a lot so that anti nuke and anti raid can act in seconds. the permissions guide explains every one, and you can take any of them away." },
        { title: "run the setup command", text: "type `,setup` or `/setup` in any channel. pup checks its own permissions and points you at the first few things to set." },
      ],
    },
    tip("the invite opens when pup launches. until then these guides describe how pup is meant to work."),
    h("your first five minutes"),
    list(
      "open the dashboard and pick your server.",
      "choose a mod log channel in guard dog.",
      "turn on anti nuke and anti raid in watchdog.",
      "pick where scent trail writes its logs.",
      "write a welcome message in welcome mat.",
      "hand out a starter role in name tags.",
    ),
    p("the overview page keeps a checklist of exactly these steps and ticks each one off as you set it."),
    h("text commands and slash commands"),
    p("every command works both ways. type `,ban @user` with the prefix, or use `/ban` from the slash menu. the default prefix is a comma. change it in the dashboard settings or with the prefix command."),
    cmds("help", "prefix", "ping", "invite"),
    h("where to go next"),
    p("read about permissions next, then the guide for whichever toy you switched on first. the commands page lists everything pup can do."),
  ],

  permissions: [
    p("pup asks for administrator by default. that is on purpose: anti nuke has to remove a rogue admin's roles within seconds, and that only works if pup is trusted to do it. you do not have to give it everything, and pup will tell you which features pause when something is missing."),
    h("what each permission is for"),
    {
      t: "table",
      head: ["permission", "what pup uses it for", "toys that need it"],
      rows: [
        ["ban members", "ban, unban, and anti nuke's last resort", "guard dog, watchdog"],
        ["kick members", "kick, and the warning ladder", "guard dog, watchdog"],
        ["moderate members", "timeouts and quarantine", "guard dog, watchdog"],
        ["manage roles", "starter roles, role menus, level rewards", "name tags, treat jar, welcome mat"],
        ["manage channels", "lock, slowmode, tickets, join to create channels", "guard dog, dog door, voice park"],
        ["manage messages", "purge, chat filters, snipe", "guard dog, watchdog, scent trail"],
        ["view audit log", "who did it, in logs and in anti nuke", "scent trail, watchdog"],
        ["manage webhooks", "feed alerts and some logs", "fetch alerts, scent trail"],
        ["manage nicknames", "the nick command", "guard dog"],
      ],
    },
    h("the order of roles matters"),
    p("discord only lets a role manage roles that sit below it in the list. drag pup's role above the roles it should hand out or look after, like newcomer, members and mods."),
    warn("pup can never ban, kick or time out someone whose highest role is above pup's. that is a discord rule, not a pup one."),
    h("using fewer permissions"),
    p("invite pup with only what you need, and add more later from your server settings. the dashboard checks pup's permissions for you and lists anything missing, with a fix for each."),
    cmds("antinuke"),
  ],

  moderation: [
    p("guard dog is the moderation toy. it does the everyday jobs, keeps a case for every action, and can punish automatically when warnings pile up."),
    h("the everyday commands"),
    cmds("ban", "kick", "timeout", "warn", "purge", "slowmode", "lock"),
    p("each one takes a reason, and pup shows the reason to the member in a private message if tell people why is on."),
    h("warnings and the ladder"),
    p("a warning is a note on someone's record. the warning ladder turns notes into action: when a member reaches a number of warnings, pup does the step you chose."),
    {
      t: "table",
      head: ["at warnings", "pup will", "for"],
      rows: [
        ["3", "time out", "1 hour"],
        ["5", "kick", "not needed"],
        ["7", "ban", "not needed"],
      ],
    },
    p("that is the starting ladder. change it in guard dog under warnings. warnings fade after a number of days you pick, or never if you set it to zero."),
    h("the paper trail"),
    p("every action becomes a case with a number, the member, the moderator, the reason and the time. pup posts each case in the mod log channel, and anyone who can moderate can look cases up."),
    cmds("case", "modlogs", "note", "warnings"),
    tip("turn on ask mods for a reason and a mod command without one is refused. it saves a lot of questions later."),
    h("bans and appeals"),
    p("when someone is banned, pup can delete their messages from the last hour, day or week. add a ban appeal link and pup puts it in the message the member receives."),
  ],

  security: [
    p("watchdog is the security toy. it watches for the things that go wrong fast: a mass ban, a wave of new accounts, a flood of invites."),
    h("anti nuke"),
    p("anti nuke counts dangerous actions. by default, three bans, three deleted channels or three deleted roles inside ten seconds counts as a nuke. when that happens pup takes the person's roles away, kicks them or bans them, whichever you chose, and tells staff in the channel you picked."),
    list("trusted roles are never counted, so give it only to people you would hand the server keys to.", "the thresholds are per ten seconds, so normal cleanups do not trigger it.", "pup needs its role above the roles it may have to remove."),
    cmds("antinuke", "antinuke whitelist"),
    h("anti raid and the join gate"),
    p("anti raid watches how fast people join. eight joins in ten seconds counts as a raid by default. pup can pause server invites, kick or ban the new joiners, or just tell staff."),
    p("the join gate is simpler: it turns away accounts younger than the age you set. three days stops most throwaway accounts without bothering real people."),
    cmds("antiraid", "joingate", "lockdown", "quarantine"),
    h("chat filters"),
    p("filters quietly clean up while you sleep. start with the ones that almost every server wants, then add more if you need them."),
    list("block invite links, so nobody advertises other servers.", "block spam and floods of messages.", "block mass mentions, with a limit you choose.", "block shouting, links or a list of words if your server needs it."),
    p("mods and admins are exempt by default. add roles or channels to the exempt lists for anyone else who should be left alone."),
    cmds("antiinvite", "antispam", "filter add", "maxmentions"),
  ],

  logging: [
    p("scent trail writes down what happens in your server. every kind of event can go to its own channel, or be switched off."),
    h("one channel for each kind of event"),
    p("giving each kind its own channel keeps logs readable. a sensible start:"),
    {
      t: "table",
      head: ["event", "a good home"],
      rows: [
        ["deleted and edited messages", "message log"],
        ["joins, leaves, role and name changes", "member log"],
        ["bans, kicks, timeouts, channel changes", "mod log"],
        ["voice channel activity", "voice log"],
      ],
    },
    p("in the dashboard it is one list: pick a channel next to each event, or leave it off."),
    cmds("logs setup", "logs set", "logs list", "modlog", "joinlog", "voicelog"),
    h("what to skip"),
    p("tell pup which channels not to log, like a private staff chat, and whether to ignore bots. with pup+, deleted pictures are kept for a week so mods can still see what was posted."),
    cmds("logs ignore"),
    h("snipe"),
    p("snipe shows the last deleted message in a channel, for staff. members can only use it if you switch that on in sniffer, and it is off by default because people expect deleted things to stay gone."),
    cmds("snipe", "editsnipe"),
  ],

  welcomes: [
    p("welcome mat greets new members the way you would at the door: a message, a role and a first thing to read."),
    h("write the greeting"),
    p("pick a channel and write the message. you can add an embed, a coloured strip and a button, and the dashboard shows exactly how it will look as you type."),
    p("use variables to make it personal. `{user}` mentions the new member, `{server}` is the server's name and `{count}` is which member they are."),
    cmds("welcome setup", "welcome test", "welcome variables"),
    tip("run the test command after you change anything. pup sends the greeting as if you had just joined."),
    h("goodbyes and private hellos"),
    p("goodbyes are optional and plain by default. a private hello goes straight to the new member's messages, which is a good place for a short list of rules."),
    cmds("goodbye setup", "joindm"),
    h("the front door"),
    p("if you turn on the rules gate, new members only see the welcome channel until they press the button under your rules. it keeps raiders out of the rest of the server."),
    cmds("verify setup"),
    h("starter roles"),
    p("handing out a role on arrival is part of name tags, so you can give roles to people and bots separately, with a delay if you like."),
  ],

  roles: [
    p("name tags is about roles: the ones people get when they arrive, the ones they pick for themselves, and the ones that wear off."),
    h("starter roles"),
    p("choose roles for every new member and roles for every new bot. a delay of a few minutes can give your own anti raid time to catch a bad account first."),
    cmds("autorole add", "autorole remove", "autorole bots"),
    p("turn on give roles back when someone rejoins and pup remembers each member's roles while they are away."),
    cmds("stickyrole"),
    h("role menus"),
    p("a role menu is a message members press to pick their own roles. choose buttons, a dropdown or emoji reactions, add a label and a role for each choice, and post it in a channel."),
    cmds("rolemenu create", "buttonrole add", "reactionrole add", "selfrole add", "iam"),
    p("roles members may never pick for themselves, like admins and mods, are listed under roles members can never pick."),
    h("roles that wear off"),
    p("temporary roles remove themselves after a time you choose. they are handy for event roles, supporter perks and timed access."),
    cmds("temprole"),
  ],

  tickets: [
    p("dog door gives members one obvious way to ask for help. they press a button, pup opens a private channel for them and your staff, and keeps a transcript when it is done."),
    h("set up the panel"),
    p("the panel is the message with the button. pick a channel, write the title and text, and choose the kinds of ticket people can open, like question, bug report and other."),
    cmds("ticket setup", "ticket panel"),
    h("how tickets work"),
    list("open tickets are made under a category you choose.", "only the member and your staff roles can see a ticket.", "each member can have a few tickets open at once, two by default.", "staff can claim a ticket so everyone knows who has it.", "a ticket closes itself after it has been quiet for a while, forty eight hours by default."),
    cmds("ticket claim", "ticket add", "ticket remove", "ticket rename", "ticket priority"),
    h("transcripts"),
    p("when a ticket closes, pup saves a transcript in the channel you picked and can send the member a copy. staff can also ask for one at any time."),
    cmds("ticket close", "ticket transcript"),
    tip("with pup+, pup can ask the member for a rating when a ticket closes."),
  ],

  levels: [
    p("treat jar gives members xp for chatting and being around, levels them up, and can hand out roles as rewards."),
    h("earning xp"),
    p("members earn a set amount of xp for a message, but only once per wait time, so spamming does not level anyone faster. time spent in voice can earn xp too. you can exclude channels, like a bot commands channel, and roles, like muted."),
    h("level ups"),
    p("pup can announce a level up in the same channel, in a set channel, in a private message, or nowhere. the message uses variables like `{user}` and `{level}`."),
    cmds("levelmsg", "xpignore", "xpboost"),
    h("role rewards"),
    p("pick a level and a role. when a member reaches the level, pup gives them the role. with keep earlier rewards on, they keep every role they earned. with it off, each new reward replaces the last."),
    cmds("levelroles add"),
    h("the rank card"),
    p("members see their level, rank and progress on a card. you choose its colour, and with pup+ you can give it a background of your own."),
    cmds("rank", "leaderboard", "rankcard"),
    p("mods can also fix mistakes."),
    cmds("setlevel", "resetxp"),
  ],

  variables: [
    p("variables are small words in curly brackets that pup swaps for a real name or number when it sends a message."),
    h("the variables"),
    {
      t: "table",
      head: ["write", "pup sends", "works in"],
      rows: [
        ["`{user}`", "a mention of the member", "welcomes, level ups, birthdays"],
        ["`{user.name}`", "their name, without a mention", "welcomes, goodbyes, voice channel names"],
        ["`{server}`", "the server's name", "welcomes, goodbyes, ticket panels"],
        ["`{server.members}`", "how many people are in the server", "welcomes, goodbyes"],
        ["`{count}`", "which member they are, like 1,285th", "welcomes"],
        ["`{level}`", "the level they reached", "level ups"],
        ["`{xp}`", "their total xp", "level ups"],
        ["`{streamer}`, `{title}`, `{url}`", "who went live, what they are doing, the link", "fetch alerts"],
      ],
    },
    p("in the dashboard you do not have to remember these. a row of variable buttons sits under every message editor, and a press drops one in where your cursor is."),
    cmds("variables", "welcome variables"),
    h("embeds"),
    p("an embed is the framed box under a message, with a coloured strip down the side. it can have a title, text and a footer."),
    list("a message can hold up to 2000 letters.", "an embed title can hold 256 letters, its text 4000, and its footer 256.", "put **two stars** around words to make them bold, and use @role or #channel to mention things."),
    cmds("embed", "embed send"),
    p("the embed builder on this site makes the same thing without logging in. build it, then copy the result."),
  ],

  premium: [
    p("the free pup is the whole bot. pup+ is for servers that want the finishing touches, and it never takes anything away from the free plan."),
    h("what it adds"),
    list("your own name and face for pup in your server.", "rank card backgrounds.", "more room: fifty feed accounts instead of five, fifty autoresponders instead of ten, and scheduled messages.", "deleted pictures kept for a week in the logs.", "a rating prompt when tickets close.", "your questions go to the front of the line."),
    cmds("reskin"),
    h("how it is attached"),
    p("pup+ belongs to a server, not to a person. you choose which server gets it when you subscribe, and the dashboard shows the plan on that server's pup+ page."),
    tip("pup+ opens at launch, and the price is set then. nothing is charged before that."),
  ],

  troubleshooting: [
    p("most problems come down to permissions, role order or a switch that is off. go through these in order."),
    h("pup does not answer commands"),
    list("check the status page. if pup is offline, nothing you do will help.", "make sure pup can see and send messages in that channel.", "try the prefix and the slash version. type `,help` and then `/help`.", "if slash commands are missing, invite pup again so it gets the slash command scope."),
    cmds("ping", "help"),
    h("pup says it is missing permissions"),
    p("open the dashboard settings and read the permissions check. it names each missing permission and what to do about it. the permissions guide explains what every one is for."),
    h("pup cannot change someone's roles or punish them"),
    p("discord only lets a role manage roles below it. drag pup's role above the roles it should manage, and remember pup can never act on someone whose highest role is above its own."),
    h("the welcome message does not send"),
    list("welcome mat has to be switched on, and greet new members too.", "a channel must be picked, and pup must be able to send messages there.", "run the welcome test to see what happens."),
    cmds("welcome test"),
    h("levels are not counting"),
    list("treat jar has to be switched on.", "the channel might be excluded from xp.", "xp is given once per wait time, so a burst of messages counts as one."),
    h("still stuck"),
    p("the help page lists every way to reach a person, and the support server will be there at launch."),
  ],
};
