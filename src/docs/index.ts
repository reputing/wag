import { BookOpenTextIcon, BugIcon, CookieIcon, DoorIcon, FootprintsIcon, GavelIcon, HandWavingIcon, MedalIcon, PawPrintIcon, ShieldCheckIcon, ShieldWarningIcon, TagIcon, type Icon } from "@phosphor-icons/react";
import type { Tint } from "@/data/types";

/** the list of guides, without their text, so the palette and the hub can show them without loading the articles */
export interface DocMeta {
  slug: string;
  title: string;
  group: (typeof DOC_GROUPS)[number];
  summary: string;
  icon: Icon;
  tint: Tint;
}

export const DOC_GROUPS = ["start here", "toys", "going further"] as const;

export const DOC_META: readonly DocMeta[] = [
  { slug: "getting-started", title: "meet pup", group: "start here", summary: "add pup to a server and do the first five minutes of setup.", icon: PawPrintIcon, tint: "pink" },
  { slug: "permissions", title: "permissions pup asks for", group: "start here", summary: "what each permission is for, and what stops working without it.", icon: ShieldCheckIcon, tint: "sky" },
  { slug: "moderation", title: "guard dog: moderation", group: "toys", summary: "bans, timeouts, warnings, the warning ladder and the mod log.", icon: GavelIcon, tint: "pink" },
  { slug: "security", title: "watchdog: security", group: "toys", summary: "anti nuke, anti raid, the join gate and chat filters.", icon: ShieldWarningIcon, tint: "sky" },
  { slug: "logging", title: "scent trail: logging", group: "toys", summary: "which events get logged, and which channel each one goes to.", icon: FootprintsIcon, tint: "butter" },
  { slug: "welcomes", title: "welcome mat: welcomes", group: "toys", summary: "greetings, goodbyes and the rules gate for new members.", icon: HandWavingIcon, tint: "mint" },
  { slug: "roles", title: "name tags: roles", group: "toys", summary: "starter roles, role menus and roles that wear off.", icon: TagIcon, tint: "lilac" },
  { slug: "tickets", title: "dog door: tickets", group: "toys", summary: "a support panel, private channels and saved transcripts.", icon: DoorIcon, tint: "peach" },
  { slug: "levels", title: "treat jar: levels", group: "toys", summary: "xp, level ups, role rewards and the rank card.", icon: CookieIcon, tint: "pink" },
  { slug: "variables", title: "variables and embeds", group: "going further", summary: "the {curly} words that turn into names and numbers, and how embeds work.", icon: BookOpenTextIcon, tint: "butter" },
  { slug: "premium", title: "pup+", group: "going further", summary: "what the extra plan adds and how it is attached to a server.", icon: MedalIcon, tint: "sky" },
  { slug: "troubleshooting", title: "when something is not working", group: "going further", summary: "pup is quiet, a message does not send, a role will not change.", icon: BugIcon, tint: "mint" },
];

export const DOC_BY_SLUG: Readonly<Record<string, DocMeta>> = Object.fromEntries(DOC_META.map((d) => [d.slug, d]));
