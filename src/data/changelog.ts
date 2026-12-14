export type ReleaseTag = "site" | "dashboard" | "docs" | "tools";

export interface Release {
  /** yyyy-mm-dd */
  date: string;
  title: string;
  tags: readonly ReleaseTag[];
  notes: readonly string[];
}

/** what has shipped, newest first. Only things a visitor can open today. */
export const RELEASES: readonly Release[] = [
  {
    date: "2026-12-14",
    title: "pup is here, and the dashboard is real",
    tags: ["site", "dashboard"],
    notes: [
      "pup runs for real now: moderation, security, logging, welcomes, roles, tickets, levels, games, community, feeds, voice channels, custom commands and utility.",
      "the dashboard signs you in with discord, lists the servers you manage and saves to the same place the bot reads. the sample servers are gone.",
      "the status page reads the bot's heartbeat, and the fetch button is the real invite.",
    ],
  },
  {
    date: "2026-12-11",
    title: "the control room, the docs and the embed builder",
    tags: ["dashboard", "docs", "tools"],
    notes: [
      "the dashboard preview opens at /dashboard with four sample servers. every toy has its own page, and every setting really saves, in your browser only.",
      "twelve step by step guides, with search, a list of headings and a link from each toy to its dashboard page.",
      "an embed builder that needs no login: write a message, see it the way discord shows it, copy the json.",
      "a help page, this list of changes, and a bigger palette that finds guides and pages too.",
    ],
  },
  {
    date: "2026-12-10",
    title: "pup has a front page",
    tags: ["site"],
    notes: [
      "the whole toy box, a chat preview you can type into, a searchable list of every command, and the plan comparison.",
      "day and night looks, and a calm mode that stops every wiggle.",
      "a status page that checks the site and, once there is a bot, the bot.",
    ],
  },
];

export type NextState = "building" | "planned" | "at launch";

export interface Next {
  title: string;
  note: string;
  state: NextState;
}

/** what is coming, in the order it is likely to land. Not a promise of dates. */
export const NEXT: readonly Next[] = [
  { title: "every dashboard setting", note: "the toy switches and the main settings work today. the rest move from commands to the dashboard one toy at a time.", state: "building" },
  { title: "slash commands", note: "everything you can do with the prefix, as slash commands too.", state: "planned" },
  { title: "the support server", note: "the help page gets a door to a person.", state: "planned" },
  { title: "pup+ checkout", note: "the premium page gets a working button, and the plan attaches to a server from the dashboard.", state: "at launch" },
  { title: "music and feeds", note: "last.fm needs a key and twitch alerts need api access. youtube, reddit and bluesky feeds already work.", state: "planned" },
];

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"] as const;

/** "2026-12-11" as "dec 11, 2026" without asking the time zone anything */
export function prettyDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${MONTHS[(m ?? 1) - 1] ?? "jan"} ${d ?? 1}, ${y ?? 2026}`;
}
