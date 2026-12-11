import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Navigate, useParams } from "react-router-dom";
import { GUILDS, GUILD_BY_ID, PREVIEW_USER } from "@/dash/sample";
import { SCHEMA, defaultSettings, moduleDefaults, GENERAL_DEFAULTS } from "@/dash/schema";
import type { GuildSettings, PreviewUser, SampleGuild, Values } from "@/dash/types";
import type { ModuleId } from "@/data/types";
import { store as disk } from "@/lib/storage";

/**
 * The dashboard's memory. Settings you saved live in this browser (so the sample dashboard remembers you),
 * and edits you have not saved yet live in a draft next to them. When there is a bot, `saved` is what the
 * Worker returns and `save` is a request; nothing else in the dashboard has to change.
 */

const KEY = "pup:dash:v1";

const MODULE_IDS = Object.keys(SCHEMA) as ModuleId[];

/** which toys each sample server starts with, so they do not all look the same */
const EXTRA_ON: Record<string, readonly ModuleId[]> = {
  "pixel-pals": ["play", "howl", "feeds"],
  "late-night-club": ["music", "voice", "utility", "tricks"],
  "tiny-garden": [],
};

function freshFor(gid: string): GuildSettings {
  const s = defaultSettings();
  for (const id of EXTRA_ON[gid] ?? []) s.modules[id].enabled = true;
  if (gid === "tiny-garden") for (const id of MODULE_IDS) s.modules[id].enabled = false;
  // the first server starts half way through setup, so the checklist on the overview has something to tick off
  if (gid === "mochis-den") {
    s.modules.welcome.enabled = false;
    s.modules.tickets.enabled = false;
  }
  return s;
}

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

function load(): Record<string, GuildSettings> {
  const out: Record<string, GuildSettings> = {};
  let raw: Record<string, unknown> = {};
  try {
    const text = disk.get(KEY);
    if (text) raw = JSON.parse(text) as Record<string, unknown>;
  } catch {
    raw = {};
  }
  for (const g of GUILDS) out[g.id] = revive(g.id, raw[g.id]);
  return out;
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

interface DashApi {
  guilds: readonly SampleGuild[];
  user: PreviewUser;
  /** what the dashboard shows: the saved settings with your edits on top */
  settings: (gid: string) => GuildSettings;
  changes: (gid: string) => number;
  setGeneral: (gid: string, key: string, value: unknown) => void;
  setEnabled: (gid: string, mod: ModuleId, on: boolean) => void;
  setValue: (gid: string, mod: ModuleId, key: string, value: unknown) => void;
  save: (gid: string) => void;
  discard: (gid: string) => void;
  /** put one server back to how it started */
  resetGuild: (gid: string) => void;
  /** forget everything and go back to the sample defaults */
  restoreSample: () => void;
  /** a copy of what is saved, for the export button */
  exportJson: (gid: string) => string;
}

const Ctx = createContext<DashApi | null>(null);

export function DashProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<Record<string, GuildSettings>>(load);
  const [draft, setDraft] = useState<Record<string, GuildSettings>>({});

  const view = useCallback((gid: string): GuildSettings => draft[gid] ?? saved[gid] ?? freshFor(gid), [draft, saved]);

  const edit = useCallback(
    (gid: string, fn: (s: GuildSettings) => void) => {
      setDraft((d) => {
        const next = structuredClone(d[gid] ?? saved[gid] ?? freshFor(gid));
        fn(next);
        return { ...d, [gid]: next };
      });
    },
    [saved],
  );

  const persist = useCallback((next: Record<string, GuildSettings>) => {
    try {
      disk.set(KEY, JSON.stringify(next));
    } catch {
      /* private mode: the dashboard still works, it just forgets on reload */
    }
  }, []);

  const api = useMemo<DashApi>(
    () => ({
      guilds: GUILDS,
      user: PREVIEW_USER,
      settings: view,
      changes: (gid) => (draft[gid] && saved[gid] ? countChanges(saved[gid], draft[gid]) : 0),
      setGeneral: (gid, key, value) => edit(gid, (s) => void (s.general[key] = value)),
      setEnabled: (gid, mod, on) => edit(gid, (s) => void (s.modules[mod].enabled = on)),
      setValue: (gid, mod, key, value) => edit(gid, (s) => void (s.modules[mod].values[key] = value)),
      save: (gid) => {
        const d = draft[gid];
        if (!d) return;
        const next = { ...saved, [gid]: d };
        setSaved(next);
        setDraft(({ [gid]: _gone, ...rest }) => rest);
        persist(next);
      },
      discard: (gid) => setDraft(({ [gid]: _gone, ...rest }) => rest),
      resetGuild: (gid) => {
        const next = { ...saved, [gid]: freshFor(gid) };
        setSaved(next);
        setDraft(({ [gid]: _gone, ...rest }) => rest);
        persist(next);
      },
      restoreSample: () => {
        const fresh: Record<string, GuildSettings> = {};
        for (const g of GUILDS) fresh[g.id] = freshFor(g.id);
        setSaved(fresh);
        setDraft({});
        persist(fresh);
      },
      exportJson: (gid) => JSON.stringify(saved[gid] ?? freshFor(gid), null, 2),
    }),
    [view, draft, saved, edit, persist],
  );

  // leaving with edits you have not saved is probably a mistake
  const dirty = Object.keys(draft).length > 0 && GUILDS.some((g) => draft[g.id] && saved[g.id] && countChanges(saved[g.id]!, draft[g.id]!) > 0);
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

/** puts the server named in the url on the page, or sends people back to the picker if there is none */
export function GuildGate({ children }: { children: ReactNode }) {
  const { gid } = useParams();
  const g = gid ? GUILD_BY_ID[gid] : undefined;
  if (!g) return <Navigate to="/dashboard" replace />;
  return <GuildCtx.Provider value={g}>{children}</GuildCtx.Provider>;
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
