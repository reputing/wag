import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { COMMANDS, commandsIn } from "@/data/commands";
import { MODULES } from "@/data/modules";
import { MODULE_ICON } from "@/data/moduleIcons";
import { PLANS } from "@/data/plans";
import { DOC_BY_SLUG, DOC_META } from "@/docs/index";
import { useScrollSpy } from "@/lib/hooks";
import { useStatus } from "@/lib/status";
import { cn } from "@/lib/utils";
import { HOME_SECTIONS, jumpTo, type NavId } from "@/components/shell/nav";

/** the small panels that pop out beside the rail. Mouse only; everything in them
 *  is also reachable from the page and the palette, so they are hidden from screen readers. */

function Title({ children }: { children: ReactNode }) {
  return <p className="mb-2 px-1 text-[0.82rem] font-bold text-ink-soft">{children}</p>;
}

function FlyHome() {
  const onHome = useLocation().pathname === "/";
  const active = useScrollSpy(HOME_SECTIONS.map((s) => s.id), onHome);
  return (
    <>
      <Title>{onHome ? "on this page" : "go to the front page"}</Title>
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {HOME_SECTIONS.map((s, i) => (
          <li key={s.id}>
            {onHome ? (
              <button
                type="button"
                tabIndex={-1}
                onClick={() => jumpTo(s.id)}
                className={cn(
                  "flex min-h-10 w-full cursor-pointer items-center gap-3 rounded-2xl border-[2.5px] border-transparent bg-transparent px-2 text-left text-[0.98rem] font-bold transition-colors hover:border-line hover:bg-paper",
                  active === s.id && "border-line bg-t-butter text-ink",
                )}
              >
                <span className="grid size-6 place-items-center rounded-full border-2 border-line bg-paper text-[0.74rem] font-bold tabular-nums text-ink">{i + 1}</span>
                {s.label}
              </button>
            ) : (
              <Link to={i === 0 ? "/" : `/#${s.id}`} tabIndex={-1} className="flex min-h-10 items-center gap-3 rounded-2xl px-2 text-[0.98rem] font-bold no-underline hover:bg-paper">
                <span className="grid size-6 place-items-center rounded-full border-2 border-line bg-paper text-[0.74rem] font-bold tabular-nums">{i + 1}</span>
                {s.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

function FlyCommands() {
  return (
    <>
      <Title>{COMMANDS.length} commands in {MODULES.length} toys</Title>
      <ul className="m-0 grid list-none grid-cols-2 gap-1.5 p-0">
        {MODULES.map((m) => {
          const Ico = MODULE_ICON[m.id];
          return (
            <li key={m.id}>
              <Link
                to={`/commands?module=${m.id}`}
                tabIndex={-1}
                className="flex min-h-11 items-center gap-2 rounded-2xl border-[2.5px] border-line px-2 text-[0.84rem] font-extrabold leading-tight no-underline transition-transform duration-200 ease-boing hover:-translate-y-0.5 hover:-rotate-1"
                style={{ background: `var(--t-${m.tint})`, color: "var(--on-accent)" }}
              >
                <Ico size={18} weight="bold" className="shrink-0" />
                <span className="min-w-0 flex-1 truncate">{m.name}</span>
                <span className="text-[0.76rem] font-bold tabular-nums opacity-70">{commandsIn(m.id).length}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** the guides people open first. The rest are one click further, on the docs page. */
const FIRST_GUIDES = ["getting-started", "permissions", "moderation", "security", "variables", "troubleshooting"] as const;

function FlyDocs() {
  return (
    <>
      <Title>{DOC_META.length} guides</Title>
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {FIRST_GUIDES.map((slug) => {
          const d = DOC_BY_SLUG[slug];
          if (!d) return null;
          return (
            <li key={slug}>
              <Link to={`/docs/${slug}`} tabIndex={-1} className="flex min-h-10 items-center gap-2.5 rounded-2xl px-2 text-[0.94rem] font-bold leading-tight no-underline hover:bg-paper">
                <d.icon size={18} weight="bold" className="shrink-0" />
                <span className="min-w-0 flex-1 truncate">{d.title}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <Link to="/docs" tabIndex={-1} className="mt-2 flex min-h-10 items-center justify-center rounded-2xl border-[2.5px] border-line bg-paper px-3 text-[0.9rem] font-extrabold no-underline shadow-[0_3px_0_var(--line)]">
        see all guides
      </Link>
    </>
  );
}

/** the dashboard lives outside this layout, so the flyout only points at it. The sample server is the way in until there is a login. */
function FlyDashboard() {
  const rows = [
    { to: "/dashboard", label: "pick a server" },
    { to: "/dashboard/mochis-den", label: "see an overview" },
    { to: "/dashboard/mochis-den/toys", label: "flip the toys" },
  ];
  return (
    <>
      <Title>the control room</Title>
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {rows.map((r) => (
          <li key={r.to}>
            <Link to={r.to} tabIndex={-1} className="flex min-h-10 items-center rounded-2xl px-2 text-[0.96rem] font-bold no-underline hover:bg-paper">
              {r.label}
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-3 rounded-2xl border-2 border-dotted border-line/50 px-3 py-2 text-[0.85rem] font-bold text-ink-soft">runs on sample servers until pup launches.</p>
    </>
  );
}

function FlyPremium() {
  const plus = PLANS.find((p) => p.id === "plus");
  return (
    <>
      <Title>pup+ treats</Title>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {(plus?.perks ?? []).slice(0, 3).map((p) => (
          <li key={p} className="flex gap-2 text-[0.92rem] font-bold leading-snug">
            <span className="mt-[0.45em] size-2 shrink-0 rounded-full border-2 border-line bg-cherry" />
            {p}
          </li>
        ))}
      </ul>
      <p className="mt-3 rounded-2xl border-2 border-dotted border-line/50 px-3 py-2 text-[0.85rem] font-bold text-ink-soft">opens at launch. the core stays free.</p>
    </>
  );
}

function FlyStatus() {
  const s = useStatus();
  const site = s.phase === "ready" ? "all good" : s.phase === "loading" ? "checking" : "can’t tell";
  const bot = s.phase !== "ready" ? "unknown" : s.status.bot === "prelaunch" ? "in the doghouse" : s.status.bot;
  const Row = ({ k, v, ok }: { k: string; v: string; ok: boolean }) => (
    <li className="flex items-center justify-between gap-3 rounded-2xl border-[2.5px] border-line bg-paper px-3 py-2 text-[0.92rem] font-extrabold">
      <span>{k}</span>
      <span className="flex items-center gap-2 text-[0.84rem] font-bold">
        <span className={cn("size-2.5 rounded-full border-2 border-line", ok ? "bg-grass" : "bg-sun")} />
        {v}
      </span>
    </li>
  );
  return (
    <>
      <Title>right now</Title>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        <Row k="this site" v={site} ok={s.phase === "ready"} />
        <Row k="the bot" v={bot} ok={s.phase === "ready" && s.status.bot === "online"} />
      </ul>
    </>
  );
}

const BODY: Record<NavId, () => ReactNode> = {
  home: () => <FlyHome />,
  commands: () => <FlyCommands />,
  docs: () => <FlyDocs />,
  dashboard: () => <FlyDashboard />,
  premium: () => <FlyPremium />,
  status: () => <FlyStatus />,
};

export const FLY_WIDTH: Record<NavId, number> = { home: 244, commands: 320, docs: 292, dashboard: 276, premium: 288, status: 268 };

interface FlyoutProps {
  id: NavId;
  /** viewport y of the item's middle */
  centerY: number;
  /** viewport x where the panel starts */
  left: number;
  onEnter: () => void;
  onLeave: () => void;
}

export function Flyout({ id, centerY, left, onEnter, onLeave }: FlyoutProps) {
  const box = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(centerY - 80);
  const [tail, setTail] = useState(40);

  // sit beside the item, but never off the top or bottom of the window; the tail keeps pointing at the item
  useLayoutEffect(() => {
    const h = box.current?.offsetHeight ?? 160;
    const vh = window.innerHeight;
    const t = Math.min(Math.max(centerY - h / 2, 16), vh - h - 16);
    setTop(t);
    setTail(Math.min(Math.max(centerY - t, 24), h - 24));
  }, [centerY, id]);

  return (
    <motion.div
      ref={box}
      aria-hidden
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
      initial={{ opacity: 0, x: -14, scale: 0.9 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: -8, scale: 0.94, transition: { duration: 0.12 } }}
      transition={{ type: "spring", stiffness: 520, damping: 30 }}
      style={{ position: "fixed", top, left, width: FLY_WIDTH[id], transformOrigin: `0 ${tail}px`, paddingLeft: 14 }}
      className="pointer-events-auto z-[45]"
    >
      <div className="glass relative rounded-[26px] p-3 shadow-[0_6px_0_var(--line)]" style={{ background: "linear-gradient(180deg, var(--glass-a), var(--glass-b))" }}>
        {/* the little tail that points back at the item */}
        <span
          aria-hidden
          className="absolute -left-[11px] size-4 rotate-45 border-b-[3px] border-l-[3px] border-line"
          style={{ top: tail - 8, background: "color-mix(in srgb, var(--paper) 78%, transparent)" }}
        />
        <div className="relative">{BODY[id]()}</div>
      </div>
    </motion.div>
  );
}
