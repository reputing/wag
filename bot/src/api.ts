// Everything the bot stores goes through the pup Worker, which owns the database.
const BASE = process.env.API_BASE ?? "https://wag.moe";
const KEY = process.env.BOT_INTERNAL_KEY ?? "";

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE}/internal/${path}`, {
    ...init,
    headers: { "x-pup-key": KEY, "content-type": "application/json", ...(init.headers ?? {}) },
  });
  if (!res.ok) throw new Error(`api ${path} answered ${res.status}`);
  return (await res.json()) as T;
}

export interface Settings {
  general?: { prefix?: string };
  modules?: Record<string, { enabled?: boolean; values?: Record<string, unknown> }>;
  /** the small things the commands themselves save */
  bits?: Record<string, unknown>;
}

const cache = new Map<string, { at: number; s: Settings }>();

export async function getSettings(guild: string): Promise<Settings> {
  const hit = cache.get(guild);
  if (hit && Date.now() - hit.at < 30_000) return hit.s;
  const { settings } = await call<{ settings: Settings | null }>(`settings/${guild}`);
  const s = settings ?? {};
  cache.set(guild, { at: Date.now(), s });
  return s;
}

export async function saveSettings(guild: string, s: Settings): Promise<void> {
  cache.set(guild, { at: Date.now(), s });
  await call(`settings/${guild}`, { method: "PUT", body: JSON.stringify(s) });
}

/** read, change and save one guild's small settings bag */
export async function setBit(guild: string, key: string, value: unknown): Promise<void> {
  // read fresh, so a save from the dashboard a moment ago is not overwritten by a stale copy
  cache.delete(guild);
  const s = await getSettings(guild);
  s.bits = { ...(s.bits ?? {}), [key]: value };
  await saveSettings(guild, s);
}

export function bit<T>(s: Settings, key: string, fallback: T): T {
  const v = s.bits?.[key];
  return v === undefined ? fallback : (v as T);
}

export interface CaseRow {
  guild_id: string;
  n: number;
  kind: string;
  user_id: string;
  mod_id: string;
  reason: string;
  length: string | null;
  at: number;
}

export async function addCase(c: { guild: string; kind: string; user: string; mod: string; reason?: string; length?: string }): Promise<number> {
  return (await call<{ n: number }>("cases", { method: "POST", body: JSON.stringify(c) })).n;
}

export async function listCases(guild: string, q: { user?: string; n?: number } = {}): Promise<CaseRow[]> {
  const p = new URLSearchParams();
  if (q.user) p.set("user", q.user);
  if (q.n) p.set("n", String(q.n));
  return (await call<{ cases: CaseRow[] }>(`cases/${guild}?${p}`)).cases;
}

export async function kvSet(key: string, value: unknown, at = 0): Promise<void> {
  await call(`kv/${encodeURIComponent(key)}`, { method: "PUT", body: JSON.stringify({ value: JSON.stringify(value), at }) });
}
export async function kvGet<T>(key: string): Promise<T | null> {
  const { value } = await call<{ value: string | null }>(`kv/${encodeURIComponent(key)}`);
  return value === null ? null : (JSON.parse(value) as T);
}
export async function kvDel(key: string): Promise<void> {
  await call(`kv/${encodeURIComponent(key)}`, { method: "DELETE" });
}
export async function kvList(prefix: string, before = 9e15): Promise<{ k: string; v: string; at: number }[]> {
  return (await call<{ items: { k: string; v: string; at: number }[] }>(`kv?prefix=${encodeURIComponent(prefix)}&before=${before}`)).items;
}

export async function xpAdd(guild: string, user: string, add: number, voice = false): Promise<number> {
  return (await call<{ value: number }>("xp", { method: "POST", body: JSON.stringify({ guild, user, add, voice }) })).value;
}
export async function xpSet(guild: string, user: string, set: number): Promise<void> {
  await call("xp", { method: "POST", body: JSON.stringify({ guild, user, set }) });
}
export async function xpGet(guild: string, user: string, kind: "xp" | "voice" = "xp"): Promise<{ value: number; rank: number }> {
  return call(`xp/${guild}?user=${user}&kind=${kind}`);
}
export async function xpTop(guild: string, kind: "xp" | "voice" = "xp"): Promise<{ user_id: string; v: number }[]> {
  return (await call<{ top: { user_id: string; v: number }[] }>(`xp/${guild}?kind=${kind}`)).top;
}
export async function xpReset(guild: string, user?: string): Promise<void> {
  await call(`xp/${guild}${user ? `?user=${user}` : ""}`, { method: "DELETE" });
}
