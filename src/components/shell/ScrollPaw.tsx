import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform, useVelocity } from "framer-motion";
import { useCalm } from "@/lib/prefs";
import { PawPrintIcon } from "@phosphor-icons/react";
import { useMediaQuery } from "@/lib/hooks";
import { scrollToY } from "@/lib/scroll";
import { clamp } from "@/lib/utils";

/** The one that follows you down the page: a paw on a string along the right edge.
 *  It sits where you are in the page, the string bows when you scroll fast, and
 *  the paw leans into the speed. Tap it and it takes you back to the top. */
export function ScrollPaw() {
  const reduce = useCalm();
  const small = useMediaQuery("(max-width: 1023px)");
  const { pathname } = useLocation();
  const { scrollY, scrollYProgress } = useScroll();
  const [long, setLong] = useState(false);
  const [shown, setShown] = useState(false);

  // short pages (a 404, say) have nowhere to go, so nothing follows
  useEffect(() => {
    const read = () => setLong(document.documentElement.scrollHeight > window.innerHeight * 1.5);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(document.body);
    window.addEventListener("resize", read);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", read);
    };
  }, [pathname]);

  useMotionValueEvent(scrollY, "change", (v) => setShown(v > 160));

  // on a phone it hugs the edge, so the page's own text stays clear of it
  const r = small ? 13 : 20;
  const cx = small ? 19 : 28;

  const progress = useSpring(scrollYProgress, { stiffness: 170, damping: 24, mass: 0.7 });
  const p = reduce ? scrollYProgress : progress;
  const speed = useSpring(useVelocity(scrollY), { stiffness: 90, damping: 22 });

  const thumbY = useTransform(p, (v) => {
    const top = 40;
    const bottom = window.innerHeight - (window.innerWidth < 1024 ? 120 : 52);
    return top + clamp(v, 0, 1) * Math.max(0, bottom - top);
  });
  const bow = useTransform(speed, (v) => (reduce ? 0 : clamp(v * 0.016, -26, 26)));
  const string = useTransform([thumbY, bow], (latest) => {
    const y = (latest[0] as number | undefined) ?? 0;
    const b = (latest[1] as number | undefined) ?? 0;
    return `M ${cx} -12 Q ${cx + b * 2} ${y * 0.55} ${cx} ${y}`;
  });
  // moved with transforms, not top/left, so following the scroll never asks the browser for a new layout
  const y = useTransform(thumbY, (v) => v - r);
  const x = useTransform(bow, (v) => cx - r + v * 0.5);
  const lean = useTransform(speed, (v) => (reduce ? 0 : clamp(v * 0.012, -16, 16)));
  const squash = useTransform(speed, (v) => (reduce ? 1 : 1 + clamp(Math.abs(v) * 0.00022, 0, 0.18)));
  const flatten = useTransform(squash, (v) => 1 / v);

  if (!long) return null;

  return (
    <div
      aria-hidden={!shown}
      inert={!shown}
      className="pointer-events-none fixed inset-y-0 right-0 z-[45] w-8 transition-opacity duration-300 lg:w-14"
      style={{ opacity: shown ? 1 : 0 }}
    >
      <svg aria-hidden className="absolute inset-0 size-full overflow-visible">
        <motion.path d={string} fill="none" stroke="var(--line)" strokeWidth={3} strokeLinecap="round" />
      </svg>
      <motion.button
        type="button"
        aria-label="back to the top"
        onClick={() => scrollToY(0)}
        className="pointer-events-auto absolute left-0 top-0 grid cursor-pointer place-items-center rounded-full border-[3px] border-line bg-cherry p-0 text-on-accent shadow-[0_3px_0_var(--line)]"
        style={{ x, y, width: r * 2, height: r * 2, rotate: lean, scaleY: squash, scaleX: flatten }}
      >
        <PawPrintIcon size={r * 1.1} weight="fill" />
      </motion.button>
    </div>
  );
}
