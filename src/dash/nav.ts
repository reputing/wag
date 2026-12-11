import { BoneIcon, GavelIcon, GearSixIcon, SquaresFourIcon, TrophyIcon, type Icon } from "@phosphor-icons/react";

export interface DashPage {
  id: string;
  /** under /dashboard/:server/ , empty for the overview */
  path: string;
  label: string;
  icon: Icon;
}

/** what people check on */
export const LOOK_AFTER: readonly DashPage[] = [
  { id: "overview", path: "", label: "overview", icon: SquaresFourIcon },
  { id: "cases", path: "cases", label: "cases", icon: GavelIcon },
  { id: "leaderboard", path: "leaderboard", label: "leaderboard", icon: TrophyIcon },
];

/** what belongs to the server itself */
export const SERVER_PAGES: readonly DashPage[] = [
  { id: "plan", path: "plan", label: "pup+", icon: BoneIcon },
  { id: "settings", path: "settings", label: "settings", icon: GearSixIcon },
];

export const dashPath = (gid: string, sub = ""): string => `/dashboard/${gid}${sub ? `/${sub}` : ""}`;
export const toyPath = (gid: string, id: string): string => `/dashboard/${gid}/toys/${id}`;

/** which guide explains each toy, for the "read the guide" link on its settings page */
export const DOC_FOR: Readonly<Record<string, string>> = {
  guard: "moderation",
  watch: "security",
  trail: "logging",
  welcome: "welcomes",
  roles: "roles",
  tickets: "tickets",
  levels: "levels",
};
