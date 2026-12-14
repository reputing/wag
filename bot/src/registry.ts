import type { Cmd } from "./types.js";

/** every command, filled in once at start so help can list them */
export const registry: { cmds: Cmd[] } = { cmds: [] };

export const TOY_NAMES: Record<string, string> = {
  guard: "moderation", watch: "security", trail: "logging", welcome: "welcomes", roles: "roles", tickets: "tickets", levels: "levels",
  play: "fun and games", howl: "community", feeds: "social feeds", music: "music", voice: "voice channels", tricks: "custom commands", utility: "utility",
};

/** these work even when their toy is switched off */
export const ALWAYS = new Set(["help", "ping", "invite", "prefix", "variables"]);
