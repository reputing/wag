import type { Command, ModuleId } from "@/data/types";

// One row per command: [name, summary, args?, extras?]. The same list feeds the commands
// page, the toy box counts, the ctrl+K palette and the chat preview, so a command only
// ever has to be written once. It doubles as the spec the bot gets built against.
type Row = [name: string, summary: string, args?: string, extra?: Partial<Omit<Command, "name" | "module" | "summary" | "args">>];

function group(module: ModuleId, rows: Row[]): Command[] {
  return rows.map(([name, summary, args, extra]) => ({ name, module, summary, ...(args ? { args } : {}), ...extra }));
}

export const COMMANDS: readonly Command[] = [
  ...group("guard", [
    ["ban", "ban a member and sweep their recent messages if you like", "@user [reason]", { perms: ["Ban Members"], example: "ban @mochi spamming invites" }],
    ["unban", "lift a ban by user id", "user_id [reason]", { perms: ["Ban Members"] }],
    ["kick", "show a member the door", "@user [reason]", { perms: ["Kick Members"], example: "kick @mochi" }],
    ["timeout", "put someone in the doghouse for a while", "@user 10m [reason]", { perms: ["Moderate Members"], aliases: ["mute"], example: "timeout @mochi 10m cool off" }],
    ["untimeout", "let someone out of the doghouse early", "@user", { perms: ["Moderate Members"], aliases: ["unmute"] }],
    ["warn", "add a warning to someone’s record", "@user reason", { perms: ["Moderate Members"], example: "warn @mochi be nice in #general" }],
    ["warnings", "see a member’s warnings", "[@user]", { perms: ["Moderate Members"] }],
    ["purge", "bulk delete recent messages, from everyone or just one person", "amount [@user]", { perms: ["Manage Messages"], example: "purge 25" }],
    ["slowmode", "set how often people can talk in a channel", "5s", { perms: ["Manage Channels"] }],
    ["lock", "stop everyone but staff from talking", "[#channel]", { perms: ["Manage Channels"] }],
    ["unlock", "open a locked channel again", "[#channel]", { perms: ["Manage Channels"] }],
    ["nick", "change someone’s nickname", "@user new name", { perms: ["Manage Nicknames"] }],
    ["case", "look up a moderation case", "number", { perms: ["Moderate Members"] }],
    ["modlogs", "full moderation history for a member", "@user", { perms: ["Moderate Members"] }],
    ["note", "leave a private staff note on a member", "@user text", { perms: ["Moderate Members"] }],
  ]),

  ...group("watch", [
    ["antinuke", "guard against mass bans, kicks and channel deletes", "on | off | status", { perms: ["Administrator"], example: "antinuke on" }],
    ["antinuke whitelist", "trust a member so antinuke leaves them alone", "@user", { perms: ["Administrator"] }],
    ["antiraid", "lock down automatically when too many accounts join at once", "on | off | threshold 10/10s", { perms: ["Manage Server"] }],
    ["joingate", "turn away accounts younger than a set age", "7d", { perms: ["Manage Server"] }],
    ["verify setup", "add button verification for new members", undefined, { perms: ["Manage Server"] }],
    ["quarantine", "park a member with no roles while staff decide", "@user [reason]", { perms: ["Moderate Members"] }],
    ["unquarantine", "give a quarantined member their roles back", "@user", { perms: ["Moderate Members"] }],
    ["lockdown", "lock every channel in an emergency", "start | end", { perms: ["Administrator"] }],
    ["antiinvite", "delete invite links to other servers", "on | off", { perms: ["Manage Server"] }],
    ["antispam", "stop floods of messages before they start", "on | off", { perms: ["Manage Server"] }],
    ["filter add", "block a word or phrase", "word", { perms: ["Manage Server"] }],
    ["filter links", "control which links are allowed", "on | off | allow domain", { perms: ["Manage Server"] }],
    ["maxmentions", "limit how many mentions one message can have", "5", { perms: ["Manage Server"] }],
    ["altcheck", "check a new member for signs of an alt account", "@user", { perms: ["Moderate Members"] }],
  ]),

  ...group("trail", [
    ["logs setup", "pick a channel for each kind of log", undefined, { perms: ["Manage Server"] }],
    ["logs set", "choose where one kind of log goes", "messages #channel", { perms: ["Manage Server"] }],
    ["logs ignore", "stop logging a channel or a member", "#channel", { perms: ["Manage Server"] }],
    ["logs list", "see every log and where it goes", undefined, { perms: ["Manage Server"] }],
    ["snipe", "show the last deleted message in this channel", undefined, { aliases: ["s"], perms: ["Manage Messages"] }],
    ["editsnipe", "show the last edited message", undefined, { aliases: ["es"], perms: ["Manage Messages"] }],
    ["clearsnipes", "wipe saved snipes for this channel", undefined, { perms: ["Manage Messages"] }],
    ["modlog", "set the moderation log channel", "#channel", { perms: ["Manage Server"] }],
    ["joinlog", "log joins and leaves", "#channel", { perms: ["Manage Server"] }],
    ["voicelog", "log voice channel activity", "#channel", { perms: ["Manage Server"] }],
  ]),

  ...group("welcome", [
    ["welcome setup", "build a welcome message with the embed builder", undefined, { perms: ["Manage Server"] }],
    ["welcome test", "preview your welcome message", undefined, { perms: ["Manage Server"] }],
    ["welcome variables", "list the placeholders you can use", undefined],
    ["goodbye setup", "say goodbye nicely when someone leaves", undefined, { perms: ["Manage Server"] }],
    ["boostmsg setup", "thank people who boost the server", undefined, { perms: ["Manage Server"] }],
    ["autorole add", "give a role to everyone who joins", "@role", { perms: ["Manage Roles"] }],
    ["autorole remove", "stop giving a role on join", "@role", { perms: ["Manage Roles"] }],
    ["autorole bots", "a separate role for bots that join", "@role", { perms: ["Manage Roles"] }],
    ["joindm", "send new members a direct message", "message", { perms: ["Manage Server"] }],
  ]),

  ...group("roles", [
    ["reactionrole add", "give a role when someone reacts", "#channel message_id :emoji: @role", { perms: ["Manage Roles"] }],
    ["buttonrole add", "give a role when someone presses a button", "message_id @role label", { perms: ["Manage Roles"] }],
    ["rolemenu create", "make a dropdown role menu", undefined, { perms: ["Manage Roles"] }],
    ["role", "add or remove a role from someone", "@user @role", { perms: ["Manage Roles"] }],
    ["temprole", "give a role that expires on its own", "@user @role 1d", { perms: ["Manage Roles"] }],
    ["stickyrole", "keep a role on someone who leaves and comes back", "@role", { perms: ["Manage Roles"] }],
    ["selfrole add", "let members take a role themselves", "@role", { perms: ["Manage Roles"] }],
    ["iam", "take a self role", "role"],
    ["iamnot", "drop a self role", "role"],
    ["roles", "list the roles in this server"],
  ]),

  ...group("tickets", [
    ["ticket setup", "make a ticket panel in a few clicks", undefined, { perms: ["Manage Server"] }],
    ["ticket panel", "post the panel in a channel", "#channel", { perms: ["Manage Server"] }],
    ["ticket close", "close the ticket you are in", "[reason]"],
    ["ticket add", "let someone into this ticket", "@user"],
    ["ticket remove", "take someone out of this ticket", "@user"],
    ["ticket claim", "take this ticket as yours"],
    ["ticket rename", "rename this ticket", "name"],
    ["ticket transcript", "save a transcript of this ticket"],
    ["ticket priority", "mark a ticket low, normal or high", "low | normal | high"],
    ["ticket staff", "choose which roles can see tickets", "@role", { perms: ["Manage Server"] }],
  ]),

  ...group("levels", [
    ["rank", "show your rank card", "[@user]", { example: "rank" }],
    ["leaderboard", "top members by xp", "[voice]", { aliases: ["lb", "top"] }],
    ["levels", "turn leveling on or off", "on | off", { perms: ["Manage Server"] }],
    ["levelroles add", "give a role when someone reaches a level", "10 @role", { perms: ["Manage Roles"] }],
    ["levelmsg", "set the level up message", "message", { perms: ["Manage Server"] }],
    ["setlevel", "set someone’s level", "@user 12", { perms: ["Manage Server"] }],
    ["xpignore", "ignore a channel for xp", "#channel", { perms: ["Manage Server"] }],
    ["xpboost", "boost xp for everyone for a while", "2x 1h", { perms: ["Manage Server"], premium: true }],
    ["rankcard", "customise your rank card with your own background", "style", { premium: true }],
    ["resetxp", "reset one member or everyone", "@user | all", { perms: ["Manage Server"] }],
  ]),

  ...group("play", [
    ["daily", "claim your daily bones", undefined, { cooldown: "24h" }],
    ["balance", "check how many bones you have", "[@user]", { aliases: ["bal"] }],
    ["give", "share your bones", "@user amount"],
    ["coinflip", "heads or tails for bones", "amount heads | tails", { cooldown: "5s" }],
    ["slots", "pull the lever", "amount", { cooldown: "5s" }],
    ["blackjack", "twenty one against pup", "amount", { cooldown: "10s" }],
    ["fetch", "play fetch and earn a few bones", undefined, { cooldown: "1h" }],
    ["pat", "pat someone", "@user"],
    ["boop", "boop someone’s snoot", "@user"],
    ["hug", "hug someone", "@user"],
    ["8ball", "ask the magic ball", "question", { example: "8ball will it rain on saturday" }],
    ["ship", "check how well two people match", "@user @user"],
    ["trivia", "a quick question for the channel", "[category]"],
    ["tictactoe", "challenge someone to a game", "@user"],
  ]),

  ...group("howl", [
    ["starboard setup", "pin the best messages to their own channel", "#channel 3", { perms: ["Manage Server"] }],
    ["poll", "ask the server a question", "\"question\" option | option", { example: "poll \"friday movie?\" yes | no" }],
    ["giveaway start", "start a giveaway", "1h 1 prize", { perms: ["Manage Server"], example: "giveaway start 1d 1 nitro" }],
    ["giveaway end", "end a giveaway early", "message_id", { perms: ["Manage Server"] }],
    ["giveaway reroll", "pick another winner", "message_id", { perms: ["Manage Server"] }],
    ["suggest", "post a suggestion for the server", "idea"],
    ["suggestions setup", "choose the suggestions channel", "#channel", { perms: ["Manage Server"] }],
    ["counter add", "make a live counter channel", "members | boosts | bots", { perms: ["Manage Channels"] }],
    ["birthday set", "tell pup your birthday", "12/24"],
    ["birthdays", "see whose birthday is next"],
    ["sticky", "keep a message at the bottom of a channel", "message", { perms: ["Manage Messages"] }],
  ]),

  ...group("feeds", [
    ["twitch add", "announce when a streamer goes live", "name #channel", { perms: ["Manage Server"] }],
    ["youtube add", "announce new videos", "channel #channel", { perms: ["Manage Server"] }],
    ["tiktok add", "announce new tiktoks", "name #channel", { perms: ["Manage Server"] }],
    ["reddit add", "post new threads from a subreddit", "r/name #channel", { perms: ["Manage Server"] }],
    ["bluesky add", "follow an account", "handle #channel", { perms: ["Manage Server"] }],
    ["x add", "follow an account", "handle #channel", { perms: ["Manage Server"] }],
    ["instagram add", "announce new posts", "name #channel", { perms: ["Manage Server"] }],
    ["feeds list", "see everything pup is watching", undefined, { perms: ["Manage Server"] }],
    ["feeds remove", "stop watching something", "id", { perms: ["Manage Server"] }],
    ["feeds message", "customise the alert message", "feed message", { perms: ["Manage Server"] }],
  ]),

  ...group("music", [
    ["lastfm set", "link your last.fm account", "username"],
    ["lastfm unlink", "unlink your last.fm account"],
    ["np", "show what you are listening to right now", undefined, { aliases: ["nowplaying"] }],
    ["recent", "your latest scrobbles"],
    ["topartists", "your top artists", "[7d | 1m | 12m | all]"],
    ["toptracks", "your top tracks", "[7d | 1m | 12m | all]"],
    ["topalbums", "your top albums", "[7d | 1m | 12m | all]"],
    ["chart", "a collage of your top albums", "3x3 [period]"],
    ["whoknows", "who in this server loves an artist", "[artist]"],
    ["taste", "compare music taste with someone", "@user"],
  ]),

  ...group("voice", [
    ["voicemaster setup", "make a join to create channel", undefined, { perms: ["Manage Channels"] }],
    ["vc lock", "lock your voice channel"],
    ["vc unlock", "unlock your voice channel"],
    ["vc limit", "set a user limit", "5"],
    ["vc rename", "rename your channel", "name"],
    ["vc claim", "take over a channel whose owner left"],
    ["vc transfer", "hand your channel to someone", "@user"],
    ["vc hide", "hide your channel from everyone else"],
    ["vc reveal", "show your channel again"],
    ["vc invite", "invite someone to your private channel", "@user"],
    ["vc kick", "remove someone from your channel", "@user"],
  ]),

  ...group("tricks", [
    ["embed", "build an embed with a live preview", undefined, { perms: ["Manage Messages"] }],
    ["embed send", "send a saved embed to a channel", "name #channel", { perms: ["Manage Messages"] }],
    ["autoresponder add", "reply when someone says a trigger", "trigger | reply", { perms: ["Manage Server"] }],
    ["autoresponder list", "see every autoresponder", undefined, { perms: ["Manage Server"] }],
    ["customcommand add", "make your own command", "name reply", { perms: ["Manage Server"] }],
    ["alias add", "give a command a nickname", "command alias", { perms: ["Manage Server"] }],
    ["schedule add", "send a message later or on repeat", "1d #channel text", { perms: ["Manage Server"] }],
    ["prefix", "change the text prefix for this server", "[new prefix]", { perms: ["Manage Server"] }],
    ["variables", "see the placeholders you can use in messages"],
    ["tag", "save and recall a snippet", "name"],
    ["reskin", "give pup your own name and avatar in this server", "name | avatar", { perms: ["Manage Server"], premium: true }],
  ]),

  ...group("utility", [
    ["userinfo", "everything about a member", "[@user]", { aliases: ["ui", "whois"] }],
    ["serverinfo", "about this server", undefined, { aliases: ["si"] }],
    ["avatar", "show someone’s avatar", "[@user]", { aliases: ["av", "pfp"] }],
    ["banner", "show someone’s banner", "[@user]"],
    ["roleinfo", "about a role", "@role"],
    ["channelinfo", "about a channel", "[#channel]"],
    ["weather", "the weather somewhere", "city"],
    ["translate", "translate some text", "language text"],
    ["color", "preview a hex color", "#ff6b86"],
    ["remind", "remind you about something later", "1h text", { example: "remind 1h stretch" }],
    ["afk", "tell people you are away", "[reason]"],
    ["emoji add", "add an emoji from an image or link", "name link", { perms: ["Manage Expressions"] }],
    ["ping", "check how fast pup is"],
    ["invite", "get the link to add pup"],
    ["help", "browse commands or look one up", "[command]"],
  ]),
];

/** commands in a module */
export function commandsIn(module: ModuleId): readonly Command[] {
  return COMMANDS.filter((c) => c.module === module);
}

/** `,ban @user [reason]` */
export function usage(cmd: Command, prefix: string): string {
  return `${prefix}${cmd.name}${cmd.args ? " " + cmd.args : ""}`;
}

/** the first word is what people type to reach a command and its subcommands */
export function rootOf(cmd: Command): string {
  return cmd.name.split(" ")[0] ?? cmd.name;
}

export const PREMIUM_COUNT = COMMANDS.filter((c) => c.premium).length;
