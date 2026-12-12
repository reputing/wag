import type { Message, PermissionResolvable } from "discord.js";
import type { Settings } from "./api.js";

export interface Ctx {
  msg: Message<true>;
  args: string[];
  /** everything after the command name, untouched */
  rest: string;
  settings: Settings;
  prefix: string;
}

export interface Cmd {
  /** the name as written in the site's catalogue, subcommands included */
  name: string;
  module: string;
  aliases?: string[];
  perms?: PermissionResolvable;
  run: (c: Ctx) => Promise<unknown>;
}
