import { Suspense, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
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

/** top of the page on a new route, or the section a #link points at */
function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) {
      scrollToY(0, { immediate: true });
      return;
    }
    // the page may still be loading its chunk, so look for the section for a moment
    let tries = 0;
    const id = hash.slice(1);
    const t = window.setInterval(() => {
      const el = document.getElementById(id);
      if (el || ++tries > 20) {
        window.clearInterval(t);
        if (el) scrollToElement(el, 0);
      }
    }, 60);
    return () => window.clearInterval(t);
  }, [pathname, hash]);
  return null;
}

/** /invite and /support send people here with ?soon=1 while there is no bot yet */
function SoonNote() {
  const { toast } = useToast();
  const { search, pathname } = useLocation();
  useEffect(() => {
    if (new URLSearchParams(search).get("soon") === "1") {
      toast("wag is still in the doghouse. the invite shows up here the moment it is ready.", "paw");
      window.history.replaceState(null, "", pathname);
    }
  }, [search, pathname, toast]);
  return null;
}

export function Layout() {
  return (
    <>
      <a
        href="#main"
        className="fixed left-4 top-4 z-[90] -translate-y-24 rounded-full border-[3px] border-line bg-sun px-5 py-3 font-extrabold text-on-accent no-underline shadow-[0_4px_0_var(--line)] focus:translate-y-0"
      >
        skip to the good stuff
      </a>
      <Sky />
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
