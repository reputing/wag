import type { ModuleId, Tint } from "@/data/types";

/** how much of a server the signed-in person looks after */
export type GuildRole = "owner" | "admin" | "manager";

/** a server the signed in person can manage, as the dashboard shows it */
export interface SampleGuild {
  id: string;
  name: string;
  /** the letter on its avatar tile, because there is no icon art yet */
  initial: string;
  tint: Tint;
  members: number;
  online: number;
  role: GuildRole;
  /** is pup already in this server */
  pup: boolean;
  /** does it have pup+ */
  plus: boolean;
}

export type ChannelKind = "text" | "voice" | "category";

export interface Channel {
  id: string;
  name: string;
  kind: ChannelKind;
  /** the category it sits in, for grouping in pickers */
  parent?: string;
}

export interface RoleItem {
  id: string;
  name: string;
  /** a css colour for the little dot */
  color: string;
  members: number;
}

export type CaseKind = "warn" | "timeout" | "kick" | "ban" | "unban";

/** a value held by a settings field. Each field type knows which of these it uses. */
export type Values = Record<string, unknown>;

export interface ModuleState {
  enabled: boolean;
  values: Values;
}

export interface GuildSettings {
  /** prefix, language, timezone, bot name... */
  general: Values;
  modules: Record<ModuleId, ModuleState>;
}

export interface PreviewUser {
  name: string;
  tint: Tint;
}

/** what a message builder holds: some text, and optionally an embed under it */
export interface MessageValue {
  content: string;
  embed: boolean;
  title: string;
  description: string;
  /** a hex colour for the strip down the side of the embed */
  color: string;
  footer: string;
  /** the label of one button under the message, or "" for none */
  button: string;
}

/** one column of a rows editor */
export interface Col {
  key: string;
  label: string;
  kind: "text" | "number" | "select" | "channel" | "role" | "duration";
  options?: readonly (readonly [value: string, label: string])[];
  placeholder?: string;
  min?: number;
  max?: number;
  /** takes more of the row than the others */
  wide?: boolean;
  /** when this says no, the cell reads "not needed" instead of showing a control */
  when?: (row: Values) => boolean;
}
