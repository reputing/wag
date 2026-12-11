import { Suspense, useEffect, useLayoutEffect, useRef } from "react";
import { Outlet, useLocation, useNavigationType } from "react-router-dom";
import { useReducedMotion } from "framer-motion";
import { Dock } from "@/components/shell/Dock";
import { Footer } from "@/components/shell/Footer";
import { Palette } from "@/components/shell/Palette";
import { Rail } from "@/components/shell/Rail";
import { ScrollPaw } from "@/components/shell/ScrollPaw";
import { Sky } from "@/components/shell/Sky";
import { usePrefs } from "@/lib/prefs";
import { scrollToElement, scrollToY, startSmoothScroll } from "@/lib/scroll";
import { useToast } from "@/lib/toast";

/** wheel and trackpad scrolling with a little inertia. Off in calm mode and for people who ask for less motion. */
function SmoothScroll() {
  const { wiggles } = usePrefs();
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!wiggles || reduce) return;
    return startSmoothScroll();
  }, [wiggles, reduce]);
  return null;
}

/** where each history entry was when you left it, so back and forward put you where you were */
const left = new Map<string, number>();

/** put the page back at y, waiting a moment for a lazy page to grow tall enough to hold it */
function restore(y: number): () => void {
  let raf = 0;
  const t0 = performance.now();
  const step = () => {
    const room = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if (room >= y || performance.now() - t0 > 900) {
      scrollToY(Math.min(y, room), { immediate: true });
      return;
    }
    raf = requestAnimationFrame(step);
  };
  step();
  return () => cancelAnimationFrame(raf);
}

/**
 * A new page starts at the top, back and forward land where you left off, and a #link goes to its section.
 * The router does none of this by itself, and the browser's own restoring fights smooth scroll: with Lenis on,
 * going back used to snap to the top and then glide down to the old spot.
 */
function ScrollManager() {
  const { pathname, search, hash, key } = useLocation();
  const type = useNavigationType();
  const prev = useRef<{ key: string; path: string; search: string } | null>(null);

  useEffect(() => {
    // we put the page back ourselves, and only the page it belongs to
    history.scrollRestoration = "manual";
    return () => {
      history.scrollRestoration = "auto";
    };
  }, []);

  // React renders the next location before it touches the page, so right here window.scrollY is still
  // where the old one was left. That is the moment to write it down.
  if (prev.current && prev.current.key !== key) left.set(prev.current.key, window.scrollY);

  useLayoutEffect(() => {
    const before = prev.current;
    prev.current = { key, path: pathname, search };
    // strict mode runs this twice on first paint, so "same key" counts as the first paint too
    const firstPaint = !before || before.key === key;

    if (hash) {
      // the page may still be loading its chunk, so look for the section for a moment
      let tries = 0;
      const id = hash.slice(1);
      const t = window.setInterval(() => {
        const el = document.getElementById(id);
        if (el || ++tries > 20) {
          window.clearInterval(t);
          // a section can ask to stop short of the top edge with scroll-margin-top, the way css anchors do
          if (el) scrollToElement(el, -(parseFloat(getComputedStyle(el).scrollMarginTop) || 0));
        }
      }, 60);
      return () => window.clearInterval(t);
    }
    if (firstPaint) return;

    const samePage = before.path === pathname;
    // typing in the commands search rewrites the url, it is not a trip somewhere
    if (samePage && before.search !== search) return;
    if (type === "POP") return restore(left.get(key) ?? 0);

    // a link to the page you are already on rolls you back up to the top
    scrollToY(0, { immediate: !samePage });
    // and a new page gets focus, or a keyboard or screen reader starts again from the top of the document
    if (!samePage) document.getElementById("main")?.focus({ preventScroll: true });
  }, [key]);
  return null;
}

/** /invite and /support send people here with ?soon=1 while there is no bot yet */
function SoonNote() {
  const { toast } = useToast();
  const { search, pathname } = useLocation();
  useEffect(() => {
    if (new URLSearchParams(search).get("soon") === "1") {
      toast("pup is still in the doghouse. the invite shows up here the moment it is ready.", "paw");
      window.history.replaceState(null, "", pathname);
    }
  }, [search, pathname, toast]);
  return null;
}

export function Layout() {
  // the clouds drift behind everything, which is lovely behind a title and not behind a paragraph
  const reading = useLocation().pathname.startsWith("/docs/");
  return (
    <>
      <a
        href="#main"
        className="fixed left-4 top-4 z-[90] -translate-y-24 rounded-full border-[3px] border-line bg-sun px-5 py-3 font-extrabold text-on-accent no-underline shadow-[0_4px_0_var(--line)] focus:translate-y-0"
      >
        skip to the good stuff
      </a>
      <Sky clouds={!reading} />
      <SmoothScroll />
      <Rail />
      <Dock />
      <ScrollPaw />
      <ScrollManager />
      <SoonNote />
      <div>
        <main id="main" tabIndex={-1} className="min-h-[70dvh] outline-none">
          {/* a full screen tall, so the footer waits below the fold while a page loads and never flashes up and then gets shoved away */}
          <Suspense fallback={<div className="min-h-[100dvh]" aria-busy="true" />}>
            <Outlet />
          </Suspense>
        </main>
        <Footer />
        {/* room for the floating dock on small screens */}
        <div className="h-24 bg-grass lg:hidden" aria-hidden />
      </div>
      <Palette />
    </>
  );
}
