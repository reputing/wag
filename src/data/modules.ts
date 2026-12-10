import type { Tint, WagModule } from "@/data/types";

export const MODULES: readonly WagModule[] = [
  { id: "guard", name: "guard dog", plain: "moderation", tint: "pink", blurb: "ban, kick, timeout and warn, with a paper trail every mod can read." },
  { id: "watch", name: "watchdog", plain: "security", tint: "sky", blurb: "anti nuke, anti raid, join gates and filters that keep working while you sleep." },
  { id: "trail", name: "scent trail", plain: "logging", tint: "butter", blurb: "every edit, delete, join and mod action, sniffed out and filed in the right channel." },
  { id: "welcome", name: "welcome mat", plain: "welcomes", tint: "mint", blurb: "greet people properly, hand out starter roles and say goodbye nicely." },
  { id: "roles", name: "name tags", plain: "roles", tint: "lilac", blurb: "reaction roles, buttons, dropdowns and roles that expire on their own." },
  { id: "tickets", name: "dog door", plain: "tickets", tint: "peach", blurb: "a support door your members can actually find, with transcripts for staff." },
  { id: "levels", name: "treat jar", plain: "levels", tint: "pink", blurb: "xp, rank cards and role rewards that make chatting feel good." },
  { id: "play", name: "playpen", plain: "fun and games", tint: "sky", blurb: "bones to earn, games to lose them on and cuddle commands for everything else." },
  { id: "howl", name: "howl board", plain: "community", tint: "butter", blurb: "starboards, polls, giveaways, suggestions, counters and birthdays." },
  { id: "feeds", name: "fetch alerts", plain: "social feeds", tint: "mint", blurb: "twitch, youtube, tiktok, reddit and more, fetched straight into a channel." },
  { id: "music", name: "now spinning", plain: "last.fm", tint: "lilac", blurb: "show off what you are listening to and see who in the server shares your taste." },
  { id: "voice", name: "voice park", plain: "voice channels", tint: "peach", blurb: "join to create channels that people can lock, rename and hand off." },
  { id: "tricks", name: "tricks", plain: "custom stuff", tint: "pink", blurb: "embeds, autoresponders, custom commands and scheduled messages you design yourself." },
  { id: "utility", name: "sniffer", plain: "utility", tint: "sky", blurb: "info, avatars, weather, translate, reminders and all the small stuff." },
] as const;

export const MODULE_BY_ID: Readonly<Record<string, WagModule>> = Object.fromEntries(MODULES.map((m) => [m.id, m]));

/** the css variable that holds a tint, so tiles stay on palette in day and night */
export function tintVar(t: Tint): string {
  return `var(--t-${t})`;
}
