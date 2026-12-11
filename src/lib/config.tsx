import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { site } from "@/lib/site";

/** what the Worker tells the page about the bot (see worker/index.ts) */
export interface PupConfig {
  /** the OAuth link that adds the bot to a server, or null while there is no bot */
  invite: string | null;
  support: string | null;
  prefix: string;
  checkout: boolean;
}

const FALLBACK: PupConfig = { invite: null, support: null, prefix: site.defaultPrefix, checkout: false };

const Ctx = createContext<PupConfig>(FALLBACK);

function isConfig(v: unknown): v is PupConfig {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return (
    (o.invite === null || typeof o.invite === "string") &&
    (o.support === null || typeof o.support === "string") &&
    typeof o.prefix === "string" &&
    typeof o.checkout === "boolean"
  );
}

export function ConfigProvider({ children }: { children: ReactNode }) {
  const [cfg, setCfg] = useState<PupConfig>(FALLBACK);

  useEffect(() => {
    const ctrl = new AbortController();
    // In `vite dev` there is no Worker, so /api/config answers with index.html.
    // Anything that is not the expected JSON simply leaves the pre-launch defaults.
    fetch("/api/config", { signal: ctrl.signal, headers: { accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: unknown) => {
        if (isConfig(j)) setCfg(j);
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, []);

  const value = useMemo(() => cfg, [cfg]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useConfig(): PupConfig {
  return useContext(Ctx);
}
