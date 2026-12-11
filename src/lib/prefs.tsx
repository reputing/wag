import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { MotionConfig, useReducedMotion } from "framer-motion";
import { store } from "@/lib/storage";

type Theme = "day" | "night";

interface Prefs {
  theme: Theme;
  toggleTheme: () => void;
  /** true while the look follows the daylight (no manual pick stored) */
  auto: boolean;
  followDaylight: () => void;
  /** wiggles: the springs, drifting clouds and bouncy bits. Off is calm mode. */
  wiggles: boolean;
  toggleWiggles: () => void;
}

const Ctx = createContext<Prefs | null>(null);

function readTheme(): Theme {
  return typeof document !== "undefined" && document.documentElement.getAttribute("data-theme") === "night" ? "night" : "day";
}

/** the daylight cycle: day from 7am to 7pm, where the visitor is */
function sunTheme(): Theme {
  const h = new Date().getHours();
  return h >= 7 && h < 19 ? "day" : "night";
}

const isManual = () => ["day", "night"].includes(store.get("pup:theme") ?? "");

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(readTheme);
  const [auto, setAuto] = useState<boolean>(() => !isManual());
  const [wiggles, setWiggles] = useState<boolean>(() => store.get("pup:wiggles") !== "off");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    // keeps the browser's own ui (scrollbars, form controls) in step
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "night" ? "#170f3d" : "#8fd6ff");
  }, [theme]);

  useEffect(() => {
    if (wiggles) document.documentElement.removeAttribute("data-motion");
    else document.documentElement.setAttribute("data-motion", "off");
  }, [wiggles]);

  // the daylight cycle: re-check the clock every minute while nobody has picked a look
  useEffect(() => {
    if (!auto) return;
    const tick = () => setTheme(sunTheme());
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, [auto]);

  const followDaylight = useCallback(() => {
    store.remove("pup:theme");
    setAuto(true);
    setTheme(sunTheme());
  }, []);

  const toggleTheme = useCallback(() => {
    setAuto(false);
    setTheme((t) => {
      const next: Theme = t === "day" ? "night" : "day";
      store.set("pup:theme", next);
      return next;
    });
  }, []);

  const toggleWiggles = useCallback(() => {
    setWiggles((w) => {
      store.set("pup:wiggles", w ? "off" : "on");
      return !w;
    });
  }, []);

  const value = useMemo(() => ({ theme, toggleTheme, auto, followDaylight, wiggles, toggleWiggles }), [theme, toggleTheme, auto, followDaylight, wiggles, toggleWiggles]);

  return (
    <Ctx.Provider value={value}>
      {/* "user" follows the visitor's system setting; our own switch overrides it to always */}
      <MotionConfig reducedMotion={wiggles ? "user" : "always"}>{children}</MotionConfig>
    </Ctx.Provider>
  );
}

export function usePrefs(): Prefs {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePrefs must be used inside PrefsProvider");
  return v;
}

/** true when things should hold still: the system asks for less motion, or the visitor turned wiggles off.
 *  Anything that drifts, springs or follows the scroll checks this, not just the system setting. */
export function useCalm(): boolean {
  const reduce = useReducedMotion();
  const { wiggles } = usePrefs();
  return Boolean(reduce) || !wiggles;
}
