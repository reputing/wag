import { useEffect, useState } from "react";

export interface Status {
  site: "ok";
  bot: "prelaunch" | "unknown" | "online" | "offline";
  at: string;
}

type State = { phase: "loading" } | { phase: "ready"; status: Status } | { phase: "down" };

let cached: Promise<Status> | null = null;

function load(): Promise<Status> {
  cached ??= fetch("/api/status", { headers: { accept: "application/json" } })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error("status " + r.status))))
    .then((j: unknown) => {
      const o = j as Partial<Status> | null;
      if (!o || o.site !== "ok" || typeof o.bot !== "string") throw new Error("bad status");
      return o as Status;
    })
    .catch((e: unknown) => {
      cached = null; // try again next time someone asks
      throw e;
    });
  return cached;
}

/** what /api/status says about the site and the bot (see worker/index.ts).
 *  Change `again` to ask a second time. */
export function useStatus(enabled = true, again = 0): State {
  const [state, setState] = useState<State>({ phase: "loading" });
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    if (again > 0) {
      cached = null;
      setState({ phase: "loading" });
    }
    load()
      .then((status) => live && setState({ phase: "ready", status }))
      .catch(() => live && setState({ phase: "down" }));
    return () => {
      live = false;
    };
  }, [enabled, again]);
  return state;
}
