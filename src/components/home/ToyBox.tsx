import { useRef, useState } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useCalm } from "@/lib/prefs";
import { Tabs } from "radix-ui";
import { ArrowRightIcon } from "@phosphor-icons/react";
import { ButtonLink } from "@/components/ui/Button";
import { Glyph } from "@/components/ui/Glyph";
import { Reveal } from "@/components/ui/Reveal";
import { commandsIn, usage } from "@/data/commands";
import { MODULE_BY_ID, MODULES, tintVar } from "@/data/modules";
import { MODULE_ICON } from "@/data/moduleIcons";
import type { ModuleId } from "@/data/types";
import { useConfig } from "@/lib/config";

// each toy leans its own way, like magnets someone stuck on by hand
const LEAN = [-2.6, 1.8, -1.2, 2.8, -2.2, 1.2, -3, 2.2, -1.6, 2.5, -2.8, 1.5, -1.8, 2.9];
const SHOWN = 6;
// and each drifts its own way as the page goes by, so the pile never moves as one slab
const DRIFT = [-16, 11, -9, 17, -13, 9, -18, 13, -7, 15, -11, 7, -15, 10];

function Drift({ depth, progress, children }: { depth: number; progress: MotionValue<number>; children: React.ReactNode }) {
  const y = useTransform(progress, [0, 1], [depth, -depth]);
  return <motion.span style={{ y }} className="inline-flex">{children}</motion.span>;
}

/** what a toy is, and the commands inside it. Swaps in place when you pick another toy. */
function Panel({ id }: { id: ModuleId }) {
  const { prefix } = useConfig();
  const m = MODULE_BY_ID[id];
  if (!m) return null;
  const cmds = commandsIn(id);
  const shown = cmds.slice(0, SHOWN);
  const rest = cmds.length - shown.length;
  const Ico = MODULE_ICON[id];

  return (
    <motion.div
      key={id}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 380, damping: 30 }}
      className="grid gap-9 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-12"
    >
      <div className="flex flex-col items-start">
        <Glyph icon={Ico} tint={m.tint} size={84} tilt={-5} weight="fill" />
        <h3 className="mt-6 text-[clamp(2.3rem,4vw,3.1rem)]">{m.name}</h3>
        <p className="m-0 mt-2 text-[1.05rem] font-bold text-ink-soft">{m.plain}</p>
        <p className="mt-5 max-w-[28rem] text-[1.1rem] text-ink-soft">{m.blurb}</p>
        {/* the button sits at the foot of the card, level with the last command */}
        <div className="mt-auto pt-9">
          <ButtonLink to={`/commands?module=${id}`} tone="cherry">
            see all {cmds.length} commands
            <ArrowRightIcon size={20} weight="bold" />
          </ButtonLink>
        </div>
      </div>

      <ul className="m-0 grid list-none content-start gap-1 p-0">
        {shown.map((c) => (
          <li key={c.name} className="m-0 grid gap-1 border-b-[3px] border-dotted border-line/20 py-3.5 first:pt-0">
            <code className="kbd scrollbar-none w-fit max-w-full overflow-x-auto whitespace-nowrap">{usage(c, prefix)}</code>
            <span className="text-[1rem] font-bold leading-snug text-ink-soft">{c.summary}</span>
          </li>
        ))}
        {rest > 0 && (
          <li className="m-0 pt-3.5 text-[1rem] font-bold text-ink-soft">
            and {rest} more, all one command away.
          </li>
        )}
      </ul>
    </motion.div>
  );
}

export function ToyBox() {
  const [id, setId] = useState<ModuleId>("guard");
  const pile = useRef<HTMLDivElement>(null);
  const reduce = useCalm();
  const { scrollYProgress } = useScroll({ target: pile, offset: ["start end", "end start"] });
  const tint = MODULE_BY_ID[id]?.tint ?? "pink";

  return (
    <section id="toys" aria-labelledby="toys-title" className="relative py-28 lg:py-32">
      <div className="wrap [--w:70rem]">
        <Reveal className="text-center">
          <h2 id="toys-title" className="text-[clamp(2.4rem,5vw,4rem)]">
            fourteen toys, one bot.
          </h2>
          <p className="mx-auto mt-5 max-w-[34rem] text-[1.12rem] text-ink-soft">
            pick a toy to see what it does and the commands inside it. turn on the ones you want and leave the rest in the box.
          </p>
        </Reveal>

        <Tabs.Root value={id} onValueChange={(v) => setId(v as ModuleId)} className="mt-14">
          <Reveal delay={0.05}>
            <div ref={pile}>
            <Tabs.List
              aria-label="toys"
              className="-mx-6 grid auto-cols-max grid-flow-col grid-rows-2 justify-start gap-x-4 gap-y-5 overflow-x-auto px-6 pb-3 pt-2 scrollbar-none lg:mx-0 lg:flex lg:flex-wrap lg:justify-center lg:gap-x-5 lg:gap-y-6 lg:overflow-visible lg:px-0"
            >
              {MODULES.map((m, i) => {
                const Ico = MODULE_ICON[m.id];
                const trigger = (
                  <Tabs.Trigger
                    value={m.id}
                    className="toy"
                    style={{ ["--r" as string]: `${LEAN[i % LEAN.length]}deg`, ["--tint" as string]: tintVar(m.tint) }}
                  >
                    <span className="toy-dot">
                      <Ico size={22} weight="fill" />
                    </span>
                    {m.name}
                  </Tabs.Trigger>
                );
                return reduce ? (
                  <span key={m.id} className="inline-flex">{trigger}</span>
                ) : (
                  <Drift key={m.id} depth={DRIFT[i % DRIFT.length] ?? 0} progress={scrollYProgress}>
                    {trigger}
                  </Drift>
                );
              })}
            </Tabs.List>
            </div>
          </Reveal>

          <Reveal delay={0.1} className="mt-8">
            <Tabs.Content
              value={id}
              className="sticker p-7 transition-colors duration-300 sm:p-10 lg:p-12"
              style={{ borderRadius: 34, background: `color-mix(in oklab, ${tintVar(tint)} 24%, var(--paper))` }}
            >
              <Panel id={id} />
            </Tabs.Content>
          </Reveal>
        </Tabs.Root>
      </div>
    </section>
  );
}
