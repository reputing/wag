import { useEffect, useRef, useState, type RefObject } from "react";

/** a css media query, kept in step with the window */
export function useMediaQuery(query: string): boolean {
  const [match, setMatch] = useState<boolean>(() => (typeof window === "undefined" ? false : window.matchMedia(query).matches));
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [query]);
  return match;
}

/** which of these section ids is the one the visitor is reading right now */
export function useScrollSpy(ids: readonly string[], enabled = true): string | null {
  const [active, setActive] = useState<string | null>(ids[0] ?? null);
  const key = ids.join("|");
  useEffect(() => {
    if (!enabled) return;
    const els = ids.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => e !== null);
    if (!els.length) return;
    const seen = new Map<string, number>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id, e.isIntersecting ? e.intersectionRatio : 0);
        // the section showing the most of itself wins; ties go to the earlier one
        let best: string | null = null;
        let bestRatio = 0;
        for (const el of els) {
          const r = seen.get(el.id) ?? 0;
          if (r > bestRatio) {
            best = el.id;
            bestRatio = r;
          }
        }
        if (best) setActive(best);
      },
      { rootMargin: "-20% 0px -45% 0px", threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled]);
  return active;
}

/**
 * Which heading of a long article the reader is on: the last one whose top has passed a line a third of the way
 * down the window, and the last one of all once the bottom of the page is reached. Unlike {@link useScrollSpy}
 * this follows lines of text, which are too thin for an intersection observer to say much about.
 */
export function useHeadingSpy(ids: readonly string[]): string | null {
  const [active, setActive] = useState<string | null>(ids[0] ?? null);
  const key = ids.join("|");
  useEffect(() => {
    if (!ids.length) return;
    let raf = 0;
    const read = () => {
      raf = 0;
      const line = window.innerHeight * 0.32;
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      let current = ids[0] ?? null;
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      setActive(atEnd && window.scrollY > 0 ? (ids[ids.length - 1] ?? current) : current);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return active;
}

/** run a callback on a pressed key anywhere, unless the person is typing */
export function useHotkey(match: (e: KeyboardEvent) => boolean, run: (e: KeyboardEvent) => void): void {
  const runRef = useRef(run);
  const matchRef = useRef(match);
  runRef.current = run;
  matchRef.current = match;
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (matchRef.current(e)) runRef.current(e);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);
}

export function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

/** true once an element has scrolled into view (and stays true) */
export function useSeen<T extends Element>(ref: RefObject<T | null>, margin = "0px 0px -10% 0px"): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { rootMargin: margin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin, seen]);
  return seen;
}
