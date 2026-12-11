import { useRef } from "react";
import { motion, stagger, useAnimate, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useCalm } from "@/lib/prefs";
import { FetchButton } from "@/components/FetchButton";
import { Mascot } from "@/components/Mascot";
import { ButtonLink } from "@/components/ui/Button";
import { useConfig } from "@/lib/config";
import { inkRing } from "@/lib/outline";

const LETTERS = ["p", "u", "p"] as const;

const OUTLINE = inkRing();

/** each letter sits a little off its neighbours, set by hand and not by a grid */
const HAND = [
  { rotate: "-4deg", translate: "0 0.02em" },
  { rotate: "3deg", translate: "0 -0.035em" },
  { rotate: "-2deg", translate: "0 0.03em" },
] as const;

/** where each letter drifts to as the page scrolls past: out, up, out */
const DRIFT = [
  { x: -170, y: 26, r: -12 },
  { x: 0, y: -84, r: 7 },
  { x: 170, y: 34, r: 14 },
] as const;

function Letter({ ch, i, progress, live }: { ch: string; i: number; progress: MotionValue<number>; live: boolean }) {
  const d = DRIFT[i] ?? DRIFT[0];
  const hand = HAND[i] ?? HAND[0];
  const x = useTransform(progress, [0, 0.85], [0, d.x]);
  const y = useTransform(progress, [0, 0.85], [0, d.y]);
  const r = useTransform(progress, [0, 0.85], [0, d.r]);
  return (
    <motion.span aria-hidden className="inline-block will-change-transform" style={live ? { x, y, rotate: r } : undefined}>
      {/* the hop on a click lives on its own layer, so it never fights the scroll drift or the tail wag */}
      <span className="hl inline-block" style={{ ...hand, transformOrigin: "50% 88%" }}>
        <span className="hero-letter" style={{ ["--i" as string]: i }}>
          {ch}
        </span>
      </span>
    </motion.span>
  );
}

/** "pup", as big as the screen allows. It wags on its own now and then, wiggles when you point
 *  at it, hops letter by letter when you press it, and comes apart as the page scrolls on. */
function HeroWord({ progress, live }: { progress: MotionValue<number>; live: boolean }) {
  const [scope, play] = useAnimate<HTMLSpanElement>();
  const hop = () => {
    if (!live) return;
    void play(
      ".hl",
      { y: ["0em", "-0.17em", "0em"], scaleY: [1, 1.1, 0.88, 1], scaleX: [1, 0.94, 1.08, 1] },
      { duration: 0.75, ease: "easeOut", delay: stagger(0.09) },
    );
  };
  return (
    <span
      ref={scope}
      role="img"
      aria-label="pup"
      onPointerDown={hop}
      className="wordmark relative inline-flex pb-[0.36em] text-[clamp(7.5rem,min(26vw,34svh),26rem)]"
      style={{ ["--wm-fill" as string]: "var(--cherry)", WebkitTextStroke: 0, textShadow: OUTLINE }}
    >
      {LETTERS.map((ch, i) => (
        <Letter key={`${ch}${i}`} ch={ch} i={i} progress={progress} live={live} />
      ))}
    </span>
  );
}

export function Hero() {
  const { invite } = useConfig();
  const section = useRef<HTMLElement>(null);
  const reduce = useCalm();
  const live = !reduce;

  // as the page moves on, the letters come apart and the words under them trail behind
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end start"] });
  const fade = useTransform(scrollYProgress, [0, 0.75], [1, 0]);
  const trail = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const trailSlow = useTransform(scrollYProgress, [0, 1], [0, 46]);

  return (
    <section ref={section} id="top" aria-labelledby="hero-title" className="relative isolate flex min-h-[calc(100svh-4rem)] flex-col justify-center overflow-x-clip pb-16 pt-28 short:pt-14 xl:pt-14">
      <div className="wrap text-center">
        <h1 id="hero-title" className="m-0 flex flex-col items-center">
          <span className="relative inline-flex">
            <HeroWord progress={scrollYProgress} live={live} />
            {/* the owner's own art, if there is any: it sits by the word and shows nothing until there is a file */}
            <Mascot slot="hero" className="pointer-events-none absolute -right-[18%] bottom-[8%] hidden w-[26%] max-w-60 object-contain xl:block" />
          </span>
          <motion.span
            className="mt-1 block -rotate-1 text-[clamp(1.75rem,4.6vw,3.2rem)] leading-[1.1] text-ink"
            style={live ? { y: trailSlow, opacity: fade } : undefined}
          >
            your server’s best friend
          </motion.span>
        </h1>

        <motion.div className="mx-auto mt-8 max-w-[37rem]" style={live ? { y: trail, opacity: fade } : undefined}>
          <p className="m-0 text-[1.2rem] text-ink-soft">one discord bot for moderation, security, logging, tickets, levels and a whole toy box of extras.</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <FetchButton size="lg" />
            <ButtonLink to="/commands" size="lg">
              see the commands
            </ButtonLink>
          </div>
          {!invite && <p className="label mt-5">pup is still in the doghouse. the invite opens at launch.</p>}
        </motion.div>
      </div>
    </section>
  );
}
