import { ClockIcon, HammerIcon, RocketLaunchIcon, type Icon } from "@phosphor-icons/react";
import { PageHead } from "@/components/ui/PageHead";
import { Reveal } from "@/components/ui/Reveal";
import { NEXT, RELEASES, prettyDate, type NextState, type ReleaseTag } from "@/data/changelog";
import type { Tint } from "@/data/types";
import { useTitle } from "@/lib/title";
import { cn } from "@/lib/utils";

const TAG: Record<ReleaseTag, Tint> = { site: "sky", dashboard: "pink", docs: "butter", tools: "mint" };

const STATE: Record<NextState, { icon: Icon; tint: Tint }> = {
  building: { icon: HammerIcon, tint: "butter" },
  planned: { icon: ClockIcon, tint: "sky" },
  "at launch": { icon: RocketLaunchIcon, tint: "pink" },
};

export default function Changelog() {
  useTitle("what’s new", { description: "what has shipped on wag.moe and what is coming next for pup, newest first." });

  return (
    <>
      <PageHead title="what’s new">everything that has shipped, newest first, and what is coming after.</PageHead>

      <div className="wrap pb-24 [--w:56rem]">
        <section aria-labelledby="shipped">
          <h2 id="shipped" className="sr-only">
            shipped
          </h2>
          <ol className="relative m-0 grid list-none gap-8 p-0 sm:pl-10">
            {/* the line the entries hang from */}
            <span aria-hidden className="absolute bottom-6 left-[0.85rem] top-6 hidden border-l-[3px] border-dotted border-line/30 sm:block" />
            {RELEASES.map((r, i) => (
              <li key={r.date} className="relative m-0">
                <span aria-hidden className="absolute -left-10 top-7 hidden size-[1.7rem] rounded-full border-[3px] border-line bg-cherry shadow-[0_3px_0_var(--line)] sm:block" />
                <Reveal tilt={i % 2 ? 0.6 : -0.6} className="sticker p-6 sm:p-7">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <time dateTime={r.date} className="label m-0">
                      {prettyDate(r.date)}
                    </time>
                    {r.tags.map((t) => (
                      <span key={t} className="rounded-full border-2 border-line px-2.5 py-0.5 text-[0.78rem] font-extrabold leading-snug text-ink" style={{ background: `var(--t-${TAG[t]})` }}>
                        {t}
                      </span>
                    ))}
                  </div>
                  <h3 className="m-0 mt-3 text-[clamp(1.6rem,3vw,2.1rem)]">{r.title}</h3>
                  <ul className="m-0 mt-4 grid list-none gap-3 p-0">
                    {r.notes.map((n) => (
                      <li key={n} className="m-0 flex gap-3 text-[1.05rem] leading-relaxed">
                        <span aria-hidden className="mt-[0.62em] size-2.5 shrink-0 rounded-full border-2 border-line bg-cherry" />
                        <span className="min-w-0">{n}</span>
                      </li>
                    ))}
                  </ul>
                </Reveal>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="next" className="mt-20">
          <div className="mb-6 flex items-baseline gap-4">
            <h2 id="next" className="m-0 text-[clamp(1.9rem,3.6vw,2.6rem)]">
              what’s next
            </h2>
            <span aria-hidden className="h-0 flex-1 translate-y-[-0.3em] border-t-[3px] border-dotted border-line/25" />
          </div>
          <ul className="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-4 p-0 md:grid-cols-2">
            {NEXT.map((n, i) => {
              const s = STATE[n.state];
              return (
                <li key={n.title} className={cn("m-0", i === 0 && "md:col-span-2")}>
                  <Reveal delay={Math.min(i, 3) * 0.05} className="sticker flex h-full gap-4 p-5">
                    <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-2xl border-[3px] border-line text-ink shadow-[0_3px_0_var(--line)]" style={{ background: `var(--t-${s.tint})` }}>
                      <s.icon size={24} weight="fill" />
                    </span>
                    <div className="min-w-0">
                      <p className="m-0 flex flex-wrap items-center gap-x-3 gap-y-1 font-display text-[1.35rem] leading-tight">
                        {n.title}
                        <span className="rounded-full border-2 border-line px-2.5 py-0.5 font-sans text-[0.78rem] font-extrabold leading-snug text-ink" style={{ background: `var(--t-${s.tint})` }}>
                          {n.state}
                        </span>
                      </p>
                      <p className="m-0 mt-1.5 text-[1.02rem] text-ink-soft">{n.note}</p>
                    </div>
                  </Reveal>
                </li>
              );
            })}
          </ul>
          <p className="mt-6 text-[0.98rem] font-bold text-ink-soft">this is the order, not a calendar. dates go up here once there are dates.</p>
        </section>
      </div>
    </>
  );
}
