export type ModuleId =
  | "guard"
  | "watch"
  | "trail"
  | "welcome"
  | "roles"
  | "tickets"
  | "levels"
  | "play"
  | "howl"
  | "feeds"
  | "music"
  | "voice"
  | "tricks"
  | "utility";

export type Tint = "pink" | "sky" | "butter" | "mint" | "lilac" | "peach";

export interface PupModule {
  id: ModuleId;
  /** the pup name people see first */
  name: string;
  /** what it is, in plain words, so nobody has to guess */
  plain: string;
  blurb: string;
  tint: Tint;
}

export interface Command {
  /** the full invocation without a prefix, subcommands included: "ticket close" */
  name: string;
  module: ModuleId;
  summary: string;
  /** what comes after the name: "@user [reason]" */
  args?: string;
  aliases?: string[];
  /** discord permissions the person running it needs */
  perms?: string[];
  premium?: boolean;
  cooldown?: string;
  /** a realistic example without the prefix */
  example?: string;
}
