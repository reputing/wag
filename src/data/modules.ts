import type { Tint, PupModule } from "@/data/types";

export const MODULES: readonly PupModule[] = [
  { id: "guard", name: "moderation", plain: "bans, timeouts, warnings", tint: "pink", blurb: "ban, kick, timeout and warn, with a paper trail every mod can read." },
  { id: "watch", name: "security", plain: "anti nuke and anti raid", tint: "sky", blurb: "anti nuke, anti raid, join gates and filters that keep working while you sleep." },
  { id: "trail", name: "logging", plain: "every join, edit and delete", tint: "butter", blurb: "every edit, delete, join and mod action, filed in the right channel." },
  { id: "welcome", name: "welcomes", plain: "greetings and starter roles", tint: "mint", blurb: "greet people properly, hand out starter roles and say goodbye nicely." },
  { id: "roles", name: "roles", plain: "menus, buttons, timed roles", tint: "lilac", blurb: "reaction roles, buttons, dropdowns and roles that expire on their own." },
  { id: "tickets", name: "tickets", plain: "private support channels", tint: "peach", blurb: "a support door your members can actually find, with transcripts for staff." },
  { id: "levels", name: "levels", plain: "xp, ranks and rewards", tint: "pink", blurb: "xp, rank cards and role rewards that make chatting feel good." },
  { id: "play", name: "fun and games", plain: "economy, games, hugs", tint: "sky", blurb: "bones to earn, games to lose them on and cuddle commands for everything else." },
  { id: "howl", name: "community", plain: "polls, giveaways, starboard", tint: "butter", blurb: "starboards, polls, giveaways, suggestions, counters and birthdays." },
  { id: "feeds", name: "social feeds", plain: "twitch, youtube, reddit", tint: "mint", blurb: "twitch, youtube, tiktok, reddit and more, posted straight into a channel." },
  { id: "music", name: "music", plain: "last.fm profiles and charts", tint: "lilac", blurb: "show off what you are listening to and see who in the server shares your taste." },
  { id: "voice", name: "voice channels", plain: "join to create your own", tint: "peach", blurb: "join to create channels that people can lock, rename and hand off." },
  { id: "tricks", name: "custom commands", plain: "replies, embeds, schedules", tint: "pink", blurb: "embeds, autoresponders, custom commands and scheduled messages you design yourself." },
  { id: "utility", name: "utility", plain: "info, weather, reminders", tint: "sky", blurb: "info, avatars, weather, translate, reminders and all the small stuff." },
] as const;

export const MODULE_BY_ID: Readonly<Record<string, PupModule>> = Object.fromEntries(MODULES.map((m) => [m.id, m]));

/** the css variable that holds a tint, so tiles stay on palette in day and night */
export function tintVar(t: Tint): string {
  return `var(--t-${t})`;
}
