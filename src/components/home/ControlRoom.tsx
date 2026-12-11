import { useRef, useState, type ReactNode } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useCalm } from "@/lib/prefs";
import { ArrowRightIcon, CheckIcon } from "@phosphor-icons/react";
import { ButtonLink } from "@/components/ui/Button";
import { Glyph } from "@/components/ui/Glyph";
import { Reveal } from "@/components/ui/Reveal";
import { Switch } from "@/components/ui/Switch";
import { MODULE_BY_ID } from "@/data/modules";
import { MODULE_ICON } from "@/data/moduleIcons";
import type { ModuleId } from "@/data/types";
import { cn } from "@/lib/utils";

const POINTS = [
  "every toy has its own page, with a live preview of the message it sends.",
  "flip as many switches as you like, then save them all at once or undo the lot.",
  "cases, rank cards and a leaderboard, all in one place.",
] as const;

/** each picture drifts its own way as the page scrolls, so the cluster never moves as one slab */
function Drift({ from, to, progress, children, className }: { from: number; to: number; progress: MotionValue<number>; children: ReactNode; className?: string }) {
  const y = useTransform(progress, [0, 1], [from, to]);
  return (
    <motion.div style={{ y }} className={className}>
      {children}
    </motion.div>
  );
}

function Pane({ title, tilt, className, children }: { title: string; tilt: number; className?: string; children: ReactNode }) {
  return (
    <div className={cn("sticker w-full p-5", className)} style={{ borderRadius: 26, rotate: `${tilt}deg` }}>
      <p className="label m-0 mb-3 flex items-center justify-between gap-3">
        {title}
        <span>sample</span>
      </p>
      {children}
    </div>
  );
}

/** twelve weeks of members, as a soft area under a line */
const WEEKS = [14, 18, 16, 24, 22, 30, 28, 36, 35, 44, 41, 52];

function Members() {
  const w = 200;
  const h = 60;
  const step = w / (WEEKS.length - 1);
  const top = Math.max(...WEEKS);
  const pts = WEEKS.map((v, i) => `${(i * step).toFixed(1)},${(h - 4 - (v / top) * (h - 12)).toFixed(1)}`);
  return (
    <Pane title="members" tilt={-1.6}>
      <p className="m-0 flex items-baseline gap-2.5 font-display text-[2.6rem] leading-none">
        1,284
        <span className="rounded-full border-2 border-line bg-t-mint px-2 py-0.5 font-sans text-[0.76rem] font-extrabold leading-snug text-ink">+38 this week</span>
      </p>
      <svg viewBox={`0 0 ${w} ${h}`} className="mt-4 h-14 w-full" preserveAspectRatio="none" aria-hidden>
        <polygon points={`0,${h} ${pts.join(" ")} ${w},${h}`} fill="var(--cherry)" fillOpacity="0.18" />
        <polyline points={pts.join(" ")} fill="none" stroke="var(--line)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
    </Pane>
  );
}

const PICKS: readonly ModuleId[] = ["guard", "watch", "trail", "welcome", "tickets", "levels"];

function Toys() {
  const [on, setOn] = useState<ReadonlySet<ModuleId>>(new Set<ModuleId>(["guard", "watch", "welcome"]));
  const flip = (id: ModuleId, v: boolean) =>
    setOn((cur) => {
      const next = new Set(cur);
      if (v) next.add(id);
      else next.delete(id);
      return next;
    });
  return (
    <Pane title="toys" tilt={1.4}>
      <ul className="m-0 grid list-none gap-0.5 p-0">
        {PICKS.map((id) => {
          const m = MODULE_BY_ID[id];
          if (!m) return null;
          return (
            <li key={id} className="m-0">
              <label className="flex min-h-12 cursor-pointer items-center gap-3">
                <Glyph icon={MODULE_ICON[id]} tint={m.tint} size={34} tilt={0} weight="fill" />
                <span className="min-w-0 flex-1 text-[1rem] font-bold">{m.name}</span>
                <Switch checked={on.has(id)} onCheckedChange={(v) => flip(id, v)} aria-label={m.name} />
              </label>
            </li>
          );
        })}
      </ul>
    </Pane>
  );
}

const CASES: readonly { kind: string; who: string; why: string; tint: string }[] = [
  { kind: "ban", who: "rowan", why: "spam links", tint: "peach" },
  { kind: "timeout", who: "pixel", why: "10 minutes", tint: "butter" },
  { kind: "warn", who: "juno", why: "language", tint: "sky" },
];

function Cases() {
  return (
    <Pane title="cases" tilt={1.1}>
      <ul className="m-0 grid list-none gap-2.5 p-0">
        {CASES.map((c) => (
          <li key={c.who} className="m-0 flex items-center gap-3">
            <span className="w-[4.6rem] shrink-0 rounded-full border-2 border-line px-2 py-0.5 text-center text-[0.78rem] font-extrabold leading-snug text-ink" style={{ background: `var(--t-${c.tint})` }}>
              {c.kind}
            </span>
            <span className="min-w-0 flex-1 truncate text-[0.98rem] font-bold">
              {c.who}
              <span className="font-medium text-ink-soft"> · {c.why}</span>
            </span>
          </li>
        ))}
      </ul>
    </Pane>
  );
}

export function ControlRoom() {
  const box = useRef<HTMLDivElement>(null);
  const reduce = useCalm();
  const { scrollYProgress } = useScroll({ target: box, offset: ["start end", "end start"] });
  const still = useTransform(scrollYProgress, () => 0);
  const p = reduce ? still : scrollYProgress;

  return (
    <section id="control" aria-labelledby="control-title" className="relative overflow-x-clip py-28 lg:py-32">
      <div className="wrap grid items-center gap-14 [--w:70rem] lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
        <Reveal className="text-center lg:text-left">
          <h2 id="control-title" className="text-[clamp(2.4rem,5vw,4rem)]">
            a control room for the whole pack.
          </h2>
          <p className="mx-auto mt-5 max-w-[34rem] text-[1.12rem] text-ink-soft lg:mx-0">pick a server, switch a toy on and see what it does. nothing to install, nothing to learn first.</p>
          <ul className="m-0 mt-7 grid list-none gap-3 p-0 text-left">
            {POINTS.map((t) => (
              <li key={t} className="m-0 mx-auto flex max-w-[34rem] gap-3 text-[1.05rem] font-bold leading-snug lg:mx-0">
                <span aria-hidden className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border-2 border-line bg-t-mint text-ink">
                  <CheckIcon size={14} weight="bold" />
                </span>
                {t}
              </li>
            ))}
          </ul>
          <div className="mt-9 flex flex-wrap justify-center gap-3 lg:justify-start">
            <ButtonLink to="/dashboard" tone="cherry" size="lg">
              try the dashboard
              <ArrowRightIcon size={20} weight="bold" />
            </ButtonLink>
            <ButtonLink to="/docs" size="lg">
              read the docs
            </ButtonLink>
          </div>
          <p className="label m-0 mt-5">the preview runs on sample servers, so poke at anything.</p>
        </Reveal>

        <div ref={box} className="mx-auto grid w-full max-w-[34rem] grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-2 sm:items-start">
          <div className="grid gap-5">
            <Drift from={18} to={-18} progress={p}>
              <Members />
            </Drift>
            <Drift from={-14} to={22} progress={p}>
              <Cases />
            </Drift>
          </div>
          <Drift from={-22} to={16} progress={p} className="sm:mt-10">
            <Toys />
          </Drift>
        </div>
      </div>
    </section>
  );
}
