import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { motion, useMotionValue, useMotionValueEvent, useScroll, useSpring } from "framer-motion";
import { useCalm } from "@/lib/prefs";
import { CaretDownIcon, CheckCircleIcon, CookieIcon, HandWavingIcon, ShieldCheckIcon, type Icon } from "@phosphor-icons/react";
import { Glyph } from "@/components/ui/Glyph";
import { Reveal } from "@/components/ui/Reveal";
import { Switch } from "@/components/ui/Switch";
import { MODULE_BY_ID } from "@/data/modules";
import { MODULE_ICON } from "@/data/moduleIcons";
import type { ModuleId } from "@/data/types";
import { useConfig } from "@/lib/config";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------------- */
/* the three small pictures, each one honest about being a sample             */
/* ------------------------------------------------------------------------- */

function Sample({ children, tilt, className }: { children: React.ReactNode; tilt: number; className?: string }) {
  return (
    <div className={cn("sticker relative w-full max-w-[24rem] p-5", className)} style={{ borderRadius: 26, rotate: `${tilt}deg` }}>
      <p className="label m-0 mb-3">sample</p>
      {children}
    </div>
  );
}

function InviteSample() {
  return (
    <Sample tilt={1.6}>
      <p className="m-0 font-display text-[1.25rem]">add pup to</p>
      <div className="mt-3 flex items-center gap-3 rounded-2xl border-[2.5px] border-line bg-paper-2 px-3 py-2.5">
        <span className="grid size-9 place-items-center rounded-xl border-2 border-line bg-t-lilac font-display text-[1rem] text-ink">y</span>
        <span className="flex-1 text-[1.02rem] font-bold">your server</span>
        <CaretDownIcon size={18} weight="bold" />
      </div>
      <p className="m-0 mt-4 flex items-start gap-2.5 text-[0.95rem] font-bold leading-snug text-ink-soft">
        <CheckCircleIcon size={20} weight="fill" className="mt-px shrink-0 text-cherry-deep" />
        administrator, so anti nuke can act fast. trim it whenever you like.
      </p>
      <span aria-hidden className="btn btn-cherry btn-sm pointer-events-none mt-5">
        authorize
      </span>
    </Sample>
  );
}

const PICKS: readonly ModuleId[] = ["guard", "watch", "trail", "welcome", "levels"];

function ToysSample() {
  const [on, setOn] = useState<ReadonlySet<ModuleId>>(new Set<ModuleId>(["guard", "watch", "trail"]));
  const flip = (id: ModuleId, v: boolean) =>
    setOn((cur) => {
      const next = new Set(cur);
      if (v) next.add(id);
      else next.delete(id);
      return next;
    });
  return (
    <Sample tilt={-1.4}>
      <ul className="m-0 grid list-none gap-0.5 p-0">
        {PICKS.map((id) => {
          const m = MODULE_BY_ID[id];
          if (!m) return null;
          return (
            <li key={id} className="m-0">
              <label className="flex min-h-12 cursor-pointer items-center gap-3">
                <Glyph icon={MODULE_ICON[id]} tint={m.tint} size={36} tilt={0} weight="fill" />
                <span className="flex-1 text-[1.02rem] font-bold">{m.name}</span>
                <Switch checked={on.has(id)} onCheckedChange={(v) => flip(id, v)} aria-label={m.name} />
              </label>
            </li>
          );
        })}
      </ul>
      <p className="label m-0 mt-3" aria-live="polite">
        {on.size} of 14 toys on. nothing here is saved.
      </p>
    </Sample>
  );
}

const LOG: readonly { icon: Icon; text: string; when: string }[] = [
  { icon: HandWavingIcon, text: "mochi joined and got the starter roles", when: "2m ago" },
  { icon: ShieldCheckIcon, text: "spam link removed in #general", when: "9m ago" },
  { icon: CookieIcon, text: "2 members reached level 5", when: "14m ago" },
];

function WalkSample() {
  return (
    <Sample tilt={1.2}>
      <ul className="m-0 grid list-none gap-3.5 p-0">
        {LOG.map((l) => (
          <li key={l.text} className="m-0 flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl border-2 border-line bg-t-mint text-ink">
              <l.icon size={20} weight="fill" />
            </span>
            <span className="min-w-0 flex-1 text-[0.98rem] font-bold leading-snug">{l.text}</span>
            <span className="label shrink-0 pt-0.5">{l.when}</span>
          </li>
        ))}
      </ul>
    </Sample>
  );
}

const STOPS = [
  { title: "fetch pup", copy: "pick your server, press add and say yes to the permissions. that is the whole invite.", visual: <InviteSample /> },
  { title: "set up the toys", copy: "run the setup command and switch on what you need. every toy works on its own, so you only get what you asked for.", visual: <ToysSample /> },
  { title: "go for a walk", copy: "pup keeps watch, writes things down and greets newcomers. you only step in when a human is needed.", visual: <WalkSample /> },
] as const;

/* ------------------------------------------------------------------------- */
/* the trail: measured from where the numbered tags really are, so it follows */
/* the layout at every width instead of being drawn for one                   */
/* ------------------------------------------------------------------------- */

interface Geo {
  w: number;
  h: number;
  d: string;
  len: number;
  /** how far along the trail each numbered tag sits, 0 to 1 */
  stops: number[];
}

const SVG_NS = "http://www.w3.org/2000/svg";

function buildGeo(box: HTMLElement, anchors: HTMLElement[]): Geo | null {
  const br = box.getBoundingClientRect();
  const pts = anchors.map((a) => {
    const r = a.getBoundingClientRect();
    return { x: r.left - br.left + r.width / 2, y: r.top - br.top + r.height / 2 };
  });
  const first = pts[0];
  const last = pts[pts.length - 1];
  if (!first || !last || pts.length < 2) return null;

  // straight in from the top, a lazy S between each pair of tags, a short tail after the last.
  // On a phone the tags share one column, so the trail stays straight there.
  const amp = br.width >= 1024 ? 40 : 0;
  const parts = [`M ${first.x} 0 L ${first.x} ${first.y}`];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const c = pts[i];
    if (!a || !c) continue;
    const s = i % 2 ? 1 : -1;
    const dy = c.y - a.y;
    parts.push(` C ${a.x + s * amp} ${a.y + dy * 0.34} ${c.x - s * amp} ${c.y - dy * 0.34} ${c.x} ${c.y}`);
  }
  const tail = ` L ${last.x} ${Math.min(br.height, last.y + 96)}`;

  // measure on a throwaway svg so the numbers do not depend on what is on screen
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.style.cssText = "position:absolute;width:0;height:0;visibility:hidden";
  const path = document.createElementNS(SVG_NS, "path");
  svg.appendChild(path);
  box.appendChild(svg);
  try {
    let acc = "";
    const at: number[] = [];
    for (const part of parts) {
      acc += part;
      path.setAttribute("d", acc);
      at.push(path.getTotalLength());
    }
    const d = acc + tail;
    path.setAttribute("d", d);
    const len = path.getTotalLength();
    if (!len) return null;

    return { w: br.width, h: br.height, d, len, stops: at.map((l) => l / len) };
  } finally {
    box.removeChild(svg);
  }
}

export function Walkies() {
  const box = useRef<HTMLDivElement>(null);
  const anchors = useRef<(HTMLElement | null)[]>([]);
  const [geo, setGeo] = useState<Geo | null>(null);
  const [reached, setReached] = useState(0);
  const reduce = useCalm();
  const { prefix } = useConfig();

  const measure = useCallback(() => {
    const b = box.current;
    if (!b) return;
    const list = anchors.current.filter((a): a is HTMLElement => a !== null);
    setGeo(buildGeo(b, list));
  }, []);

  useLayoutEffect(() => {
    measure();
    const b = box.current;
    if (!b) return;
    const ro = new ResizeObserver(measure);
    ro.observe(b);
    // web fonts change line lengths a moment after first paint
    void document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [measure]);

  const { scrollYProgress } = useScroll({ target: box, offset: ["start 72%", "end 64%"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.5 });
  const done = useMotionValue(1);
  const progress = reduce ? done : smooth;

  const sync = useCallback(
    (v: number) => {
      if (!geo) return;
      const stops = geo.stops.filter((t) => t <= v + 0.006).length;
      setReached((r) => (r === stops ? r : stops));
    },
    [geo],
  );
  useMotionValueEvent(progress, "change", sync);
  // a new measurement (or reduced motion) needs the counts redone without waiting for a scroll
  useLayoutEffect(() => {
    sync(progress.get());
  }, [geo, progress, sync]);

  return (
    <section id="walkies" aria-labelledby="walk-title" className="scallop-top scallop-bottom grain relative bg-cream py-28 lg:py-32" style={{ ["--scallop-fill" as string]: "var(--cream)" }}>
      <div className="wrap [--w:70rem]">
        <Reveal className="text-center">
          <h2 id="walk-title" className="text-[clamp(2.4rem,5vw,4rem)]">
            fetch, set up, walk.
          </h2>
          <p className="mx-auto mt-5 max-w-[34rem] text-[1.12rem] text-ink-soft">
            three stops from an invite to a server that mostly looks after itself. the setup command is <span className="kbd">{prefix}setup</span> or <span className="kbd">/setup</span>.
          </p>
        </Reveal>

        <div ref={box} className="relative mt-20 lg:mt-24">
          {geo && (
            <svg aria-hidden width={geo.w} height={geo.h} className="pointer-events-none absolute inset-0 overflow-visible">
              <defs>
                <mask id="trail-reveal" maskUnits="userSpaceOnUse" x={-40} y={0} width={geo.w + 80} height={geo.h}>
                  <motion.path d={geo.d} fill="none" stroke="#fff" strokeWidth={60} style={{ pathLength: progress }} />
                </mask>
              </defs>
              <g mask="url(#trail-reveal)">
                {/* dots, not a line: the trail is drawn on as the page scrolls */}
                <path d={geo.d} fill="none" stroke="var(--line)" strokeWidth={6} strokeLinecap="round" strokeDasharray="0.1 14" />
              </g>
            </svg>
          )}

          <ol className="relative m-0 grid list-none gap-16 p-0 lg:gap-28">
            {STOPS.map((s, i) => {
              const left = i % 2 === 0;
              const here = i < reached;
              return (
                <li
                  key={s.title}
                  className="grid items-center gap-y-6 max-lg:grid-cols-[3.75rem_minmax(0,1fr)] max-lg:gap-x-5 lg:grid-cols-[minmax(0,1fr)_8rem_minmax(0,1fr)] lg:gap-x-4"
                >
                  <span
                    ref={(el) => {
                      anchors.current[i] = el;
                    }}
                    aria-hidden
                    className={cn(
                      "relative z-10 grid size-[3.75rem] place-items-center rounded-full border-[3px] border-line font-display text-[1.7rem] shadow-[0_4px_0_var(--line)] transition-[background-color,scale] duration-300 ease-boing min-[421px]:max-lg:row-span-2 max-lg:self-start lg:col-start-2 lg:row-start-1 lg:justify-self-center",
                      here ? "scale-110 bg-cherry text-on-accent" : "bg-paper text-ink",
                    )}
                  >
                    {i + 1}
                  </span>

                  <Reveal className={cn("max-lg:col-start-2 max-lg:row-start-1", left ? "lg:col-start-1 lg:row-start-1 lg:text-right" : "lg:col-start-3 lg:row-start-1")}>
                    <h3 className="text-[clamp(1.9rem,3vw,2.5rem)]">{s.title}</h3>
                    <p className={cn("mt-3 max-w-[26rem] text-[1.08rem] text-ink-soft", left && "lg:ml-auto")}>{s.copy}</p>
                  </Reveal>

                  <Reveal
                    delay={0.08}
                    className={cn("flex min-[421px]:max-lg:col-start-2 max-lg:row-start-2 max-[420px]:col-[1/-1]", left ? "lg:col-start-3 lg:row-start-1 lg:justify-start" : "lg:col-start-1 lg:row-start-1 lg:justify-end")}
                  >
                    {s.visual}
                  </Reveal>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
