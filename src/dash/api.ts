import type { Channel, RoleItem } from "@/dash/types";

export interface MeGuild {
  id: string;
  name: string;
  icon: string | null;
  role: "owner" | "admin" | "manager";
  pup: boolean;
}

export interface Me {
  user: { id: string; name: string; avatar: string | null } | null;
  guilds: MeGuild[];
  configured: boolean;
}

export interface GuildPayload {
  guild: { id: string; name: string; icon: string | null; members: number; online: number };
  channels: Channel[];
  roles: RoleItem[];
  botCan: { roles: boolean; ban: boolean; timeout: boolean; audit: boolean; channels: boolean; webhooks: boolean; messages: boolean };
  settings: { general: unknown; modules: unknown };
}

export interface ApiCase {
  n: number;
  kind: string;
  member: { id: string; name: string };
  mod: { id: string; name: string };
  reason: string;
  length?: string;
  at: number;
}

export interface ApiRank {
  id: string;
  name: string;
  xp: number;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { credentials: "same-origin", ...init });
  if (!res.ok) throw new Error(`${path} answered ${res.status}`);
  return (await res.json()) as T;
}

export const getMe = () => request<Me>("/api/me");
export const getGuild = (id: string) => request<GuildPayload>(`/api/guilds/${id}`);
export const getCases = (id: string) => request<{ cases: ApiCase[] }>(`/api/guilds/${id}/cases`).then((r) => r.cases);
export const getLeaderboard = (id: string) => request<{ top: ApiRank[] }>(`/api/guilds/${id}/leaderboard`).then((r) => r.top);
export const putSettings = (id: string, body: { general: unknown; modules: unknown }) =>
  request<{ ok: true }>(`/api/guilds/${id}/settings`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
export const signOut = () => request<{ ok: true }>("/api/auth/logout", { method: "POST" });
