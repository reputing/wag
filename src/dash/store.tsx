import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Navigate, useParams } from "react-router-dom";
import { getGuild, getMe, putSettings, signOut as signOutRequest, type GuildPayload, type Me } from "@/dash/api";
import { SCHEMA, defaultSettings, moduleDefaults, GENERAL_DEFAULTS } from "@/dash/schema";
import type { Channel, GuildSettings, RoleItem, SampleGuild, Values } from "@/dash/types";
import type { ModuleId, Tint } from "@/data/types";

/**
 * The dashboard's memory. What is saved comes from the Worker (and so from the same database the bot reads),
 * and edits you have not saved yet live in a draft next to it. `save` sends the draft; nothing else changes.
 */

const MODULE_IDS = Object.keys(SCHEMA) as ModuleId[];
const TINTS: readonly Tint[] = ["pink", "sky", "butter", "mint", "lilac", "peach"];

const freshFor = (_gid?: string): GuildSettings => defaultSettings();

/** keep what was saved if it still has the right shape, and fall back to the default if it does not */
function coerce(def: unknown, v: unknown): unknown {
  if (Array.isArray(def)) return Array.isArray(v) ? v : structuredClone(def);
  if (def !== null && typeof def === "object") return v !== null && typeof v === "object" && !Array.isArray(v) ? { ...(def as Values), ...(v as Values) } : structuredClone(def);
  return typeof v === typeof def ? v : def;
}

function revive(gid: string, raw: unknown): GuildSettings {
  const base = freshFor(gid);
  if (raw === null || typeof raw !== "object") return base;
  const r = raw as { general?: Values; modules?: Partial<Record<ModuleId, { enabled?: unknown; values?: Values }>> };
  for (const k of Object.keys(GENERAL_DEFAULTS)) base.general[k] = coerce(GENERAL_DEFAULTS[k], r.general?.[k]);
  for (const id of MODULE_IDS) {
    const m = r.modules?.[id];
    if (!m) continue;
    if (typeof m.enabled === "boolean") base.modules[id].enabled = m.enabled;
    const defs = moduleDefaults(id);
    for (const k of Object.keys(defs)) base.modules[id].values[k] = coerce(defs[k], m.values?.[k]);
  }
  return base;
}

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

function countChanges(saved: GuildSettings, draft: GuildSettings): number {
  let n = 0;
  for (const k of Object.keys(draft.general)) if (!same(saved.general[k], draft.general[k])) n += 1;
  for (const id of MODULE_IDS) {
    const a = saved.modules[id];
    const b = draft.modules[id];
    if (a.enabled !== b.enabled) n += 1;
    for (const k of Object.keys(b.values)) if (!same(a.values[k], b.values[k])) n += 1;
  }
  return n;
}

/* ---------------------------------------------------------------------------- context */

type Status = "loading" | "out" | "ready" | "error";

interface DashApi {
  status: Status;
  /** false until the site has a bot application to sign in with */
  configured: boolean;
  guilds: readonly SampleGuild[];
  user: { name: string; tint: Tint; avatar: string | null; id: string };
  /** what the dashboard shows: the saved settings with your edits on top */
  settings: (gid: string) => GuildSettings;
  changes: (gid: string) => number;
  setGeneral: (gid: string, key: string, value: unknown) => void;
  setEnabled: (gid: string, mod: ModuleId, on: boolean) => void;
  setValue: (gid: string, mod: ModuleId, key: string, value: unknown) => void;
  save: (gid: string) => Promise<boolean>;
  discard: (gid: string) => void;
  /** put one server back to the defaults (still needs a save to stick) */
  resetGuild: (gid: string) => void;
  /** a copy of what is saved, for the export button */
  exportJson: (gid: string) => string;
  signOut: () => Promise<void>;
  /** fetch one server's details, once */
  loadGuild: (gid: string) => void;
  guildData: (gid: string) => GuildData | "loading" | "missing";
}

export interface GuildData {
  channels: Channel[];
  roles: RoleItem[];
  botCan: GuildPayload["botCan"];
}

const Ctx = createContext<DashApi | null>(null);

function hash(text: string): number {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

export function DashProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [saved, setSaved] = useState<Record<string, GuildSettings>>({});
  const [draft, setDraft] = useState<Record<string, GuildSettings>>({});
  const [data, setData] = useState<Record<string, GuildData | "missing">>({});
  const [live, setLive] = useState<Record<string, { members: number; online: number }>>({});
  const asked = useRef(new Set<string>());

  useEffect(() => {
    let alive = true;
    getMe()
      .then((m) => {
        if (!alive) return;
        setMe(m);
        setStatus(m.user ? "ready" : "out");
      })
      .catch(() => alive && setStatus("error"));
    return () => {
      alive = false;
    };
  }, []);

  const guilds = useMemo<SampleGuild[]>(
    () =>
      (me?.guilds ?? []).map((g) => ({
        id: g.id,
        name: g.name,
        initial: (g.name.match(/[\p{L}\p{N}]/u)?.[0] ?? "?").toLowerCase(),
        tint: TINTS[hash(g.id) % TINTS.length] ?? "pink",
        members: live[g.id]?.members ?? 0,
        online: live[g.id]?.online ?? 0,
        role: g.role,
        pup: g.pup,
        plus: false,
      })),
    [me, live],
  );

  const loadGuild = useCallback((gid: string) => {
    if (asked.current.has(gid)) return;
    asked.current.add(gid);
    getGuild(gid)
      .then((p) => {
        setData((d) => ({ ...d, [gid]: { channels: p.channels, roles: p.roles, botCan: p.botCan } }));
        setLive((l) => ({ ...l, [gid]: { members: p.guild.members, online: p.guild.online } }));
        setSaved((s) => ({ ...s, [gid]: revive(gid, p.settings) }));
      })
      .catch(() => setData((d) => ({ ...d, [gid]: "missing" })));
  }, []);

  const view = useCallback((gid: string): GuildSettings => draft[gid] ?? saved[gid] ?? freshFor(), [draft, saved]);

  const edit = useCallback(
    (gid: string, fn: (s: GuildSettings) => void) => {
      setDraft((d) => {
        const next = structuredClone(d[gid] ?? saved[gid] ?? freshFor());
        fn(next);
        return { ...d, [gid]: next };
      });
    },
    [saved],
  );

  const api = useMemo<DashApi>(
    () => ({
      status,
      configured: me?.configured ?? true,
      guilds,
      user: { name: me?.user?.name ?? "you", tint: "pink", avatar: me?.user?.avatar ?? null, id: me?.user?.id ?? "" },
      settings: view,
      changes: (gid) => (draft[gid] && saved[gid] ? countChanges(saved[gid], draft[gid]) : 0),
      setGeneral: (gid, key, value) => edit(gid, (s) => void (s.general[key] = value)),
      setEnabled: (gid, mod, on) => edit(gid, (s) => void (s.modules[mod].enabled = on)),
      setValue: (gid, mod, key, value) => edit(gid, (s) => void (s.modules[mod].values[key] = value)),
      save: async (gid) => {
        const d = draft[gid];
        if (!d) return true;
        try {
          await putSettings(gid, { general: d.general, modules: d.modules });
        } catch {
          return false;
        }
        setSaved((s) => ({ ...s, [gid]: d }));
        setDraft(({ [gid]: _gone, ...rest }) => rest);
        return true;
      },
      discard: (gid) => setDraft(({ [gid]: _gone, ...rest }) => rest),
      resetGuild: (gid) => setDraft((d) => ({ ...d, [gid]: freshFor() })),
      exportJson: (gid) => JSON.stringify(saved[gid] ?? freshFor(), null, 2),
      signOut: async () => {
        await signOutRequest().catch(() => null);
        setMe((m) => (m ? { ...m, user: null, guilds: [] } : m));
        setSaved({});
        setDraft({});
        setStatus("out");
      },
      loadGuild,
      guildData: (gid) => data[gid] ?? "loading",
    }),
    [status, me, guilds, view, draft, saved, edit, loadGuild, data],
  );

  // leaving with edits you have not saved is probably a mistake
  const dirty = Object.keys(draft).some((gid) => saved[gid] && countChanges(saved[gid], draft[gid]!) > 0);
  useEffect(() => {
    if (!dirty) return;
    const on = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", on);
    return () => window.removeEventListener("beforeunload", on);
  }, [dirty]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useDash(): DashApi {
  const v = useContext(Ctx);
  if (!v) throw new Error("useDash must be used inside DashProvider");
  return v;
}

/* ---------------------------------------------------------------------------- the server in the address bar */

const GuildCtx = createContext<SampleGuild | null>(null);
const DataCtx = createContext<GuildData | null>(null);

/** puts the server named in the url on the page, once its details have arrived */
export function GuildGate({ children }: { children: ReactNode }) {
  const { gid } = useParams();
  const d = useDash();
  const g = gid ? d.guilds.find((x) => x.id === gid) : undefined;
  useEffect(() => {
    if (gid && g?.pup) d.loadGuild(gid);
    // loadGuild never changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gid, g?.pup]);
  if (!g || !g.pup) return <Navigate to="/dashboard" replace />;
  const gd = d.guildData(g.id);
  if (gd === "missing") return <Navigate to="/dashboard" replace />;
  if (gd === "loading" || !d.settings(g.id)) return <p className="p-10 text-center text-[1.1rem] font-bold text-ink-soft">fetching {g.name}...</p>;
  return (
    <GuildCtx.Provider value={d.guilds.find((x) => x.id === g.id) ?? g}>
      <DataCtx.Provider value={gd}>{children}</DataCtx.Provider>
    </GuildCtx.Provider>
  );
}

export function useGuildData(): GuildData {
  const v = useContext(DataCtx);
  if (!v) return { channels: [], roles: [], botCan: { roles: true, ban: true, timeout: true, audit: true, channels: true, webhooks: true, messages: true } };
  return v;
}

/** the current server if there is one, for pieces that also live outside the dashboard */
export function useOptionalGuild(): SampleGuild | null {
  return useContext(GuildCtx);
}

export function useGuild(): SampleGuild {
  const g = useContext(GuildCtx);
  if (!g) throw new Error("useGuild must be used under GuildGate");
  return g;
}

/** one toy of the current server: whether it is on, its values, and how to change them */
export function useToy(id: ModuleId) {
  const g = useGuild();
  const d = useDash();
  const m = d.settings(g.id).modules[id];
  return {
    guild: g,
    enabled: m.enabled,
    values: m.values,
    setEnabled: (on: boolean) => d.setEnabled(g.id, id, on),
    set: (key: string, value: unknown) => d.setValue(g.id, id, key, value),
  };
}

export function useGeneral() {
  const g = useGuild();
  const d = useDash();
  const general = d.settings(g.id).general;
  return { guild: g, general, set: (key: string, value: unknown) => d.setGeneral(g.id, key, value) };
}

/** the whole settings object of the current server, for pages that read across toys */
export function useSettings(): GuildSettings {
  const g = useGuild();
  return useDash().settings(g.id);
}

/* ---------------------------------------------------------------------------- things that are fetched per page */

import type { Tint as TintT } from "@/data/types";
import { getCases, getLeaderboard, type ApiCase, type ApiRank } from "@/dash/api";

const tintOf = (id: string): TintT => TINTS[hash(id) % TINTS.length] ?? "pink";

export interface LiveCase {
  n: number;
  kind: "warn" | "timeout" | "kick" | "ban" | "unban";
  member: { id: string; name: string; tint: TintT };
  mod: { id: string; name: string; tint: TintT };
  reason: string;
  /** minutes ago */
  ago: number;
  length?: string;
}

export interface Ranked {
  member: { id: string; name: string; tint: TintT };
  xp: number;
  level: number;
}

function usePageData<T>(load: () => Promise<T>, key: string): { data: T | null; loading: boolean; failed: boolean } {
  const [state, setState] = useState<{ key: string; data: T | null; failed: boolean }>({ key: "", data: null, failed: false });
  useEffect(() => {
    let alive = true;
    load()
      .then((data) => alive && setState({ key, data, failed: false }))
      .catch(() => alive && setState({ key, data: null, failed: true }));
    return () => {
      alive = false;
    };
    // load is built from the key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return { data: state.key === key ? state.data : null, loading: state.key !== key, failed: state.key === key && state.failed };
}

export function useCases(gid: string) {
  const r = usePageData<ApiCase[]>(() => getCases(gid), `cases:${gid}`);
  const cases = useMemo<LiveCase[] | null>(
    () =>
      r.data?.map((c) => ({
        n: c.n,
        kind: (["warn", "timeout", "kick", "ban", "unban"].includes(c.kind) ? c.kind : "warn") as LiveCase["kind"],
        member: { ...c.member, tint: tintOf(c.member.id) },
        mod: { ...c.mod, tint: tintOf(c.mod.id) },
        reason: c.reason || "no reason given",
        ago: Math.max(0, (Date.now() - c.at) / 60000),
        ...(c.length ? { length: c.length } : {}),
      })) ?? null,
    [r.data],
  );
  return { cases, loading: r.loading, failed: r.failed };
}

export function useLeaderboard(gid: string) {
  const r = usePageData<ApiRank[]>(() => getLeaderboard(gid), `lb:${gid}`);
  const rows = useMemo<Ranked[] | null>(() => r.data?.map((x) => ({ member: { id: x.id, name: x.name, tint: tintOf(x.id) }, xp: x.xp, level: Math.floor(Math.sqrt(x.xp / 100)) })) ?? null, [r.data]);
  return { rows, loading: r.loading, failed: r.failed };
}
