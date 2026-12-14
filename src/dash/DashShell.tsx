import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { Command } from "cmdk";
import { Dialog, Popover, VisuallyHidden } from "radix-ui";
import {
  ArrowSquareOutIcon,
  BookOpenTextIcon,
  CaretUpDownIcon,
  CheckIcon,
  DotsThreeOutlineIcon,
  FloppyDiskIcon,
  HouseLineIcon,
  GearSixIcon,
  MagnifyingGlassIcon,
  MoonIcon,
  PlusIcon,
  ToolboxIcon,
  SunIcon,
  XIcon,
  type Icon,
} from "@phosphor-icons/react";
import { BrandMark } from "@/components/Mascot";
import { Sky } from "@/components/shell/Sky";
import { Button } from "@/components/ui/Button";
import { Glyph } from "@/components/ui/Glyph";
import { Chip } from "@/dash/kit/layout";
import { SCHEMA } from "@/dash/schema";
import { LOOK_AFTER, SERVER_PAGES, dashPath, toyPath } from "@/dash/nav";
import { isMac } from "@/components/shell/nav";
import { useDash, useGuild } from "@/dash/store";
import type { SampleGuild } from "@/dash/types";
import { MODULES } from "@/data/modules";
import { MODULE_ICON } from "@/data/moduleIcons";
import type { Tint } from "@/data/types";
import { useHotkey } from "@/lib/hooks";
import { usePalette } from "@/lib/palette";
import { usePrefs } from "@/lib/prefs";
import { useTitle } from "@/lib/title";
import { useToast } from "@/lib/toast";
import { cn } from "@/lib/utils";

/** a dashboard page's tab title. These pages are an app, not something for search engines. */
export function useDashTitle(title: string): void {
  useTitle(`${title} | dashboard`, { noindex: true });
}

const FRAME = "shadow-[inset_0_2px_0_var(--glass-rim),0_6px_0_var(--line),0_26px_44px_-18px_var(--soft-shadow)]";
const SHEET_ITEM =
  "flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-2xl border-[3px] border-line bg-paper px-4 text-left text-[1.02rem] font-extrabold text-ink no-underline shadow-[0_3px_0_var(--line)] active:translate-y-0.5 active:shadow-none";

/* ---------------------------------------------------------------------------- bits used all over */

export function ServerAvatar({ g, size = 40 }: { g: SampleGuild; size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-grid shrink-0 place-items-center border-[3px] border-line font-display text-ink"
      style={{ width: size, height: size, borderRadius: size * 0.32, background: `var(--t-${g.tint})`, fontSize: size * 0.5, lineHeight: 1, boxShadow: "0 3px 0 var(--line)" }}
    >
      {g.initial}
    </span>
  );
}

export function PersonAvatar({ name, tint, size = 36 }: { name: string; tint: Tint; size?: number }) {
  return (
    <span aria-hidden className="inline-grid shrink-0 place-items-center rounded-full border-[2.5px] border-line font-extrabold text-ink" style={{ width: size, height: size, background: `var(--t-${tint})`, fontSize: size * 0.42, lineHeight: 1 }}>
      {name.slice(0, 1)}
    </span>
  );
}

function IconButton({ label, onClick, children, className }: { label: string; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn("grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border-[3px] border-line bg-paper p-0 text-ink shadow-[0_3px_0_var(--line)] transition-transform duration-150 ease-boing hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-none", className)}
    >
      {children}
    </button>
  );
}

/* ---------------------------------------------------------------------------- switching servers */

function ServerSwitcher({ g, compact }: { g: SampleGuild; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const d = useDash();
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        className={cn(
          "flex w-full min-w-0 cursor-pointer items-center gap-3 rounded-2xl border-[3px] border-line bg-paper text-left text-ink shadow-[0_3px_0_var(--line)] transition-transform duration-150 ease-boing hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-none",
          compact ? "min-h-11 p-1.5 pr-3" : "p-2.5 pr-3.5",
        )}
      >
        <ServerAvatar g={g} size={compact ? 32 : 44} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[1.02rem] font-extrabold leading-tight">{g.name}</span>
          {!compact && <span className="block truncate text-[0.82rem] font-bold text-ink-soft">switch server</span>}
        </span>
        <CaretUpDownIcon size={18} weight="bold" className="shrink-0" />
        <span className="sr-only">, switch server</span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content aria-label="switch server" align="start" sideOffset={10} collisionPadding={12} className="sticker z-[90] w-[min(92vw,21rem)] overflow-hidden p-2 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95" style={{ borderRadius: 26 }}>
          <p className="label m-0 px-2.5 pb-1.5 pt-2">your servers</p>
          <ul className="m-0 grid list-none gap-1 p-0">
            {d.guilds.map((s) => (
              <li key={s.id}>
                <Link
                  to={s.pup ? dashPath(s.id) : "/dashboard"}
                  onClick={() => setOpen(false)}
                  className={cn("flex min-h-14 items-center gap-3 rounded-2xl border-[2.5px] border-transparent px-2.5 no-underline hover:border-line hover:bg-t-butter", s.id === g.id && "border-line bg-t-butter")}
                >
                  <ServerAvatar g={s} size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.98rem] font-extrabold leading-tight">{s.name}</span>
                    <span className="block text-[0.8rem] font-bold text-ink">{s.pup ? (s.members ? `${s.members.toLocaleString("en-US")} members` : "pup is here") : "pup is not here yet"}</span>
                  </span>
                  {s.id === g.id && <CheckIcon size={16} weight="bold" />}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-1 grid gap-1 border-t-[3px] border-dotted border-line/25 pt-2">
            <Link to="/dashboard" onClick={() => setOpen(false)} className="flex min-h-11 items-center gap-3 rounded-2xl px-2.5 text-[0.95rem] font-extrabold text-ink no-underline hover:bg-paper-2">
              all servers
            </Link>
            <a href="/invite" className="flex min-h-11 items-center gap-3 rounded-2xl px-2.5 text-left text-[0.95rem] font-extrabold text-ink no-underline hover:bg-paper-2">
              <PlusIcon size={16} weight="bold" />
              add pup to another server
            </a>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

/* ---------------------------------------------------------------------------- the sidebar */

function SideLink({ to, icon: Ico, tint, end, dot, children }: { to: string; icon: Icon; tint?: Tint; end?: boolean; dot?: boolean; children: ReactNode }) {
  return (
    <NavLink to={to} end={end} className="relative flex min-h-11 items-center gap-3 rounded-2xl pl-1.5 pr-3 text-[1rem] font-extrabold no-underline">
      {({ isActive }) => (
        <>
          {isActive && <motion.span layoutId="dash-pill" className="absolute inset-0 rounded-2xl border-[3px] border-line bg-cherry shadow-[0_3px_0_var(--line)]" transition={{ type: "spring", stiffness: 520, damping: 34 }} />}
          <span
            className={cn("relative z-10 grid size-8 shrink-0 place-items-center rounded-xl border-[2.5px] border-line", isActive ? "bg-paper text-ink" : "text-ink")}
            style={!isActive && tint ? { background: `var(--t-${tint})` } : undefined}
          >
            <Ico size={17} weight={isActive ? "fill" : "bold"} />
          </span>
          <span className={cn("relative z-10 min-w-0 flex-1 truncate", isActive ? "text-on-accent" : "text-ink")}>{children}</span>
          {dot !== undefined && <span aria-label={dot ? "on" : "off"} className={cn("relative z-10 size-2.5 shrink-0 rounded-full border-2 border-line", dot ? "bg-grass-deep" : "bg-transparent")} />}
        </>
      )}
    </NavLink>
  );
}

function SideGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-4 first:mt-0">
      <p className="label m-0 px-2 pb-1.5">{title}</p>
      <div className="grid gap-0.5">{children}</div>
    </div>
  );
}

function Sidebar({ g }: { g: SampleGuild }) {
  const d = useDash();
  const { setOpen: openSearch } = usePalette();
  const settings = d.settings(g.id);
  return (
    <aside aria-label="dashboard menu" className="sticky top-4 hidden h-[calc(100dvh-2rem)] w-[18.5rem] shrink-0 self-start lg:block">
      <div className={cn("glass flex h-full flex-col rounded-[34px] p-3", FRAME)}>
        {/* the chip sits beside the link, not inside it, so what the link says is exactly the words it shows */}
        <div className="mb-3 flex items-center gap-2.5 px-1.5 py-1">
          <Link to="/" className="flex min-w-0 items-center gap-2.5 rounded-2xl no-underline" aria-label="pup, back to the front page">
            <BrandMark size={38} />
            <span className="font-display text-[1.6rem] leading-none text-ink">pup</span>
          </Link>
          <Chip tone="sun" className="ml-auto">dashboard</Chip>
        </div>
        <ServerSwitcher g={g} />
        <button
          type="button"
          onClick={() => openSearch(true)}
          className="mt-3 flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-2xl border-[3px] border-line bg-paper px-3 text-left text-[0.98rem] font-bold text-ink-soft shadow-[0_3px_0_var(--line)] transition-transform duration-150 ease-boing hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-none"
        >
          <MagnifyingGlassIcon size={18} weight="bold" className="shrink-0 text-ink" />
          <span className="min-w-0 flex-1 truncate">search</span>
          <span aria-hidden className="kbd !text-[0.74rem]">{isMac() ? "⌘K" : "ctrl K"}</span>
        </button>
        <nav aria-label="dashboard" className="scrollbar-none mt-4 min-h-0 flex-1 overflow-y-auto">
          <LayoutGroup id="dash-side">
            <SideGroup title="look after">
              {LOOK_AFTER.map((p) => (
                <SideLink key={p.id} to={dashPath(g.id, p.path)} icon={p.icon} end={p.path === ""}>
                  {p.label}
                </SideLink>
              ))}
            </SideGroup>
            <SideGroup title="toys">
              <SideLink to={dashPath(g.id, "toys")} icon={ToolboxIcon} end>
                all toys
              </SideLink>
              {MODULES.map((m) => (
                <SideLink key={m.id} to={toyPath(g.id, m.id)} icon={MODULE_ICON[m.id]} tint={m.tint} dot={settings.modules[m.id].enabled}>
                  {m.name}
                </SideLink>
              ))}
            </SideGroup>
            <SideGroup title="this server">
              {SERVER_PAGES.map((p) => (
                <SideLink key={p.id} to={dashPath(g.id, p.path)} icon={p.icon}>
                  {p.label}
                </SideLink>
              ))}
            </SideGroup>
          </LayoutGroup>
        </nav>
        <div className="mt-3 flex items-center gap-2 border-t-[3px] border-dotted border-line/25 pt-3">
          <PersonAvatar name={d.user.name} tint={d.user.tint} size={38} />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="m-0 truncate text-[0.98rem] font-extrabold">{d.user.name}</p>
            <p className="m-0 text-[0.78rem] font-bold text-ink-soft">signed in with discord</p>
          </div>
          <Link to="/docs" aria-label="docs" className="grid size-10 place-items-center rounded-full border-[2.5px] border-line bg-paper text-ink no-underline shadow-[0_2px_0_var(--line)]">
            <BookOpenTextIcon size={18} weight="bold" />
          </Link>
          <Link to="/" aria-label="back to the front page" className="grid size-10 place-items-center rounded-full border-[2.5px] border-line bg-paper text-ink no-underline shadow-[0_2px_0_var(--line)]">
            <ArrowSquareOutIcon size={18} weight="bold" />
          </Link>
        </div>
      </div>
    </aside>
  );
}

/* ---------------------------------------------------------------------------- the phone chrome */

function MobileBar({ g }: { g: SampleGuild }) {
  const { setOpen } = usePalette();
  return (
    <div className={cn("glass sticky top-2 z-40 mx-3 mt-3 flex items-center gap-2 rounded-[26px] p-2 lg:hidden", FRAME)}>
      <div className="min-w-0 flex-1">
        <ServerSwitcher g={g} compact />
      </div>
      <IconButton label="search" onClick={() => setOpen(true)}>
        <MagnifyingGlassIcon size={20} weight="bold" />
      </IconButton>
    </div>
  );
}

function DockTab({ to, label, icon: Ico, end }: { to: string; label: string; icon: Icon; end?: boolean }) {
  return (
    <li className="m-0 list-none">
      <NavLink to={to} end={end} className="relative flex h-14 flex-col items-center justify-center gap-0.5 rounded-[22px] no-underline">
        {({ isActive }) => (
          <>
            {isActive && <motion.span layoutId="dash-dock-pill" className="absolute inset-x-1 inset-y-0.5 rounded-[20px] border-[3px] border-line bg-cherry shadow-[0_3px_0_var(--line)]" transition={{ type: "spring", stiffness: 520, damping: 34 }} />}
            <Ico size={24} weight={isActive ? "fill" : "bold"} className={cn("relative z-10", isActive ? "text-on-accent" : "text-ink")} />
            <span className={cn("relative z-10 text-[0.7rem] font-extrabold leading-none", isActive ? "text-on-accent" : "text-ink")}>{label}</span>
          </>
        )}
      </NavLink>
    </li>
  );
}

function MobileDock({ g }: { g: SampleGuild }) {
  const [more, setMore] = useState(false);
  const { setOpen } = usePalette();
  const { theme, toggleTheme } = usePrefs();
  const [overview, cases, board] = LOOK_AFTER;
  const nav = useNavigate();
  const d = useDash();
  return (
    <>
      <nav aria-label="dashboard" className={cn("glass fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-md rounded-[32px] p-1.5 lg:hidden", FRAME)}>
        <LayoutGroup id="dash-dock">
          <ul className="m-0 grid list-none grid-cols-5 items-end p-0">
            {overview && <DockTab to={dashPath(g.id)} label="overview" icon={overview.icon} end />}
            {cases && <DockTab to={dashPath(g.id, "cases")} label="cases" icon={cases.icon} />}
            <li className="m-0 flex list-none justify-center">
              <NavLink to={dashPath(g.id, "toys")} aria-label="all toys" className="-mt-7 no-underline">
                <span className="grid size-16 place-items-center rounded-full border-[3px] border-line bg-cherry text-on-accent shadow-[0_5px_0_var(--line)] transition-transform duration-200 ease-boing active:translate-y-1 active:shadow-[0_1px_0_var(--line)]">
                  <ToolboxIcon size={30} weight="fill" />
                </span>
              </NavLink>
            </li>
            {board && <DockTab to={dashPath(g.id, "leaderboard")} label="ranks" icon={board.icon} />}
            <li className="m-0 list-none">
              <button type="button" onClick={() => setMore(true)} aria-haspopup="dialog" className="flex h-14 w-full cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[22px] border-0 bg-transparent">
                <DotsThreeOutlineIcon size={24} weight="bold" />
                <span className="text-[0.7rem] font-extrabold leading-none">more</span>
              </button>
            </li>
          </ul>
        </LayoutGroup>
      </nav>

      <Dialog.Root open={more} onOpenChange={setMore}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[60] bg-[rgb(58_40_34/0.38)] backdrop-blur-[3px] data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
          <Dialog.Content
            aria-describedby={undefined}
            className="sticker fixed inset-x-3 bottom-3 z-[61] mx-auto max-h-[88dvh] max-w-md overflow-y-auto rounded-[32px] p-4 pb-5 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:slide-out-to-bottom-8 data-[state=open]:slide-in-from-bottom-8 data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
          >
            <div className="mb-3 flex items-center justify-between">
              <Dialog.Title className="m-0 font-display text-[1.7rem]">more</Dialog.Title>
              <Dialog.Close className="grid size-11 cursor-pointer place-items-center rounded-full border-[3px] border-line bg-paper shadow-[0_3px_0_var(--line)]" aria-label="close">
                <XIcon size={20} weight="bold" />
              </Dialog.Close>
            </div>
            <div className="grid gap-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                {SERVER_PAGES.map((p) => (
                  <Link key={p.id} to={dashPath(g.id, p.path)} onClick={() => setMore(false)} className={SHEET_ITEM}>
                    <Glyph icon={p.icon} tint="butter" size={34} tilt={0} />
                    {p.label}
                  </Link>
                ))}
              </div>
              <button type="button" className={SHEET_ITEM} onClick={() => { setMore(false); setOpen(true); }}>
                <Glyph icon={MagnifyingGlassIcon} tint="sky" size={34} tilt={0} />
                search this dashboard
              </button>
              <button type="button" className={SHEET_ITEM} onClick={() => { setMore(false); nav("/dashboard"); }}>
                <Glyph icon={CaretUpDownIcon} tint="lilac" size={34} tilt={0} />
                switch server
              </button>
              <button type="button" className={SHEET_ITEM} onClick={toggleTheme}>
                <Glyph icon={theme === "night" ? SunIcon : MoonIcon} tint="peach" size={34} tilt={0} />
                {theme === "night" ? "switch to day" : "switch to night"}
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <Link to="/docs" onClick={() => setMore(false)} className={SHEET_ITEM}>
                  <Glyph icon={BookOpenTextIcon} tint="mint" size={34} tilt={0} />
                  docs
                </Link>
                <Link to="/" onClick={() => setMore(false)} className={SHEET_ITEM}>
                  <Glyph icon={HouseLineIcon} tint="pink" size={34} tilt={0} />
                  the site
                </Link>
              </div>
              <button type="button" className="mt-1 cursor-pointer border-0 bg-transparent p-2 text-center text-[0.9rem] font-bold text-ink-soft underline underline-offset-4" onClick={() => { void d.signOut(); setMore(false); }}>
                sign out
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

/* ---------------------------------------------------------------------------- the save bar */

function SaveBar({ g }: { g: SampleGuild }) {
  const d = useDash();
  const { toast } = useToast();
  const n = d.changes(g.id);
  const save = async () => {
    const ok = await d.save(g.id);
    toast(ok ? "saved. pup picks it up within a minute." : "that did not save. try again in a moment.", ok ? "ok" : "paw");
  };
  useHotkey(
    (e) => e.key.toLowerCase() === "s" && (e.metaKey || e.ctrlKey) && n > 0,
    (e) => {
      e.preventDefault();
      void save();
    },
  );
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+5.4rem)] z-[45] flex justify-center px-3 lg:bottom-6 lg:pl-[19.5rem]" aria-live="polite">
      <AnimatePresence>
        {n > 0 && (
          <motion.div
            initial={{ y: 40, opacity: 0, scale: 0.94 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 24, opacity: 0, scale: 0.96, transition: { duration: 0.14 } }}
            transition={{ type: "spring", stiffness: 420, damping: 26 }}
            className="sticker pointer-events-auto flex w-full max-w-xl items-center gap-3 p-2.5 pl-4"
            style={{ borderRadius: 28 }}
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-full border-[2.5px] border-line bg-sun text-[0.95rem] font-extrabold tabular-nums text-on-accent">{n}</span>
            <p className="m-0 min-w-0 flex-1 text-[1rem] font-extrabold leading-tight">
              {n === 1 ? "one change" : `${n} changes`}
              <span className="block text-[0.82rem] font-bold text-ink-soft">not saved yet</span>
            </p>
            <Button size="sm" onClick={() => d.discard(g.id)}>
              undo
            </Button>
            <Button size="sm" tone="cherry" onClick={() => void save()}>
              <FloppyDiskIcon size={16} weight="bold" />
              save changes
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------------------------------------------------------------------------- search */

const ITEM =
  "group flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border-[2.5px] border-transparent px-3 text-[0.98rem] font-bold data-[selected=true]:border-line data-[selected=true]:bg-t-butter data-[selected=true]:text-ink";
const GROUP =
  "[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-[0.82rem] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:text-ink-soft";

function DashPalette({ g }: { g: SampleGuild }) {
  const d = useDash();
  const { open, setOpen } = usePalette();
  const nav = useNavigate();
  const go = (to: string) => {
    setOpen(false);
    window.setTimeout(() => nav(to), 40);
  };
  const pages = useMemo(() => [...LOOK_AFTER, ...SERVER_PAGES], []);
  // every setting, so "prefix" or "mod log" finds the page it lives on
  const settings = useMemo(() => {
    const out: { key: string; label: string; where: string; to: string; words: string }[] = [
      { key: "general-prefix", label: "text command prefix", where: "settings", to: dashPath(g.id, "settings"), words: "prefix command symbol character change" },
      { key: "general-slash", label: "slash commands", where: "settings", to: dashPath(g.id, "settings"), words: "slash commands" },
      { key: "general-language", label: "language", where: "settings", to: dashPath(g.id, "settings"), words: "language locale" },
      { key: "general-timezone", label: "time zone", where: "settings", to: dashPath(g.id, "settings"), words: "timezone time zone clock" },
      { key: "general-color", label: "embed colour", where: "settings", to: dashPath(g.id, "settings"), words: "embed color colour accent" },
    ];
    for (const m of MODULES) for (const sec of SCHEMA[m.id].sections) for (const f of sec.fields) out.push({ key: `${m.id}-${f.key}`, label: f.label, where: m.name, to: toyPath(g.id, m.id), words: `${f.key} ${sec.title} ${f.hint ?? ""}` });
    return out;
  }, [g.id]);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[70] bg-[rgb(58_40_34/0.4)] backdrop-blur-[4px] data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          className="sticker fixed left-1/2 top-[8vh] z-[71] w-[min(94vw,38rem)] -translate-x-1/2 overflow-hidden p-0 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
          style={{ borderRadius: 30 }}
        >
          <VisuallyHidden.Root>
            <Dialog.Title>search the dashboard</Dialog.Title>
          </VisuallyHidden.Root>
          <Command label="search the dashboard" loop className="flex max-h-[min(78vh,34rem)] flex-col">
            <div className="flex items-center gap-3 border-b-[3px] border-line bg-paper-2 px-4">
              <MagnifyingGlassIcon size={22} weight="bold" className="shrink-0" />
              <Command.Input autoFocus placeholder="search pages, toys and servers" className="h-16 min-w-0 flex-1 border-0 bg-transparent text-[1.08rem] font-bold text-ink outline-none placeholder:text-ink-soft" />
              <span className="kbd hidden shrink-0 sm:inline-block">esc</span>
            </div>
            <Command.List className="min-h-0 flex-1 overflow-y-auto p-2.5">
              <Command.Empty className="px-4 py-10 text-center text-[1rem] font-bold text-ink-soft">nothing fetched. try another word.</Command.Empty>
              <Command.Group heading={g.name} className={GROUP}>
                {pages.map((p) => (
                  <Command.Item key={p.id} value={`page ${p.label}`} className={ITEM} onSelect={() => go(dashPath(g.id, p.path))}>
                    <p.icon size={22} weight="bold" />
                    {p.label}
                  </Command.Item>
                ))}
                <Command.Item value="page all toys modules" className={ITEM} onSelect={() => go(dashPath(g.id, "toys"))}>
                  <ToolboxIcon size={22} weight="bold" />
                  all toys
                </Command.Item>
              </Command.Group>
              <Command.Group heading="settings" className={GROUP}>
                {settings.map((x) => (
                  <Command.Item key={x.key} value={`setting ${x.label} ${x.where} ${x.words}`} className={ITEM} onSelect={() => go(x.to)}>
                    <GearSixIcon size={22} weight="bold" />
                    {x.label}
                    <span className="ml-auto text-[0.8rem] font-bold text-ink-soft group-data-[selected=true]:text-ink">{x.where}</span>
                  </Command.Item>
                ))}
              </Command.Group>
              <Command.Group heading="toys" className={GROUP}>
                {MODULES.map((m) => {
                  const Ico = MODULE_ICON[m.id];
                  return (
                    <Command.Item key={m.id} value={`toy ${m.name} ${m.plain}`} className={ITEM} onSelect={() => go(toyPath(g.id, m.id))}>
                      <Ico size={22} weight="bold" />
                      {m.name}
                      <span className="ml-auto text-[0.8rem] font-bold text-ink-soft group-data-[selected=true]:text-ink">{m.plain}</span>
                    </Command.Item>
                  );
                })}
              </Command.Group>
              <Command.Group heading="servers" className={GROUP}>
                {d.guilds.filter((s) => s.id !== g.id).map((s) => (
                  <Command.Item key={s.id} value={`server ${s.name}`} className={ITEM} onSelect={() => go(s.pup ? dashPath(s.id) : "/dashboard")}>
                    <ServerAvatar g={s} size={26} />
                    {s.name}
                  </Command.Item>
                ))}
              </Command.Group>
              <Command.Group heading="the site" className={GROUP}>
                <Command.Item value="site docs help guides" className={ITEM} onSelect={() => go("/docs")}>
                  <BookOpenTextIcon size={22} weight="bold" />
                  docs
                </Command.Item>
                <Command.Item value="site front page home" className={ITEM} onSelect={() => go("/")}>
                  <HouseLineIcon size={22} weight="bold" />
                  front page
                </Command.Item>
              </Command.Group>
            </Command.List>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/* ---------------------------------------------------------------------------- frames */

/** the page starts at the top after a new page, and keyboard focus goes with it */
function useFreshPage() {
  const { pathname } = useLocation();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo(0, 0);
    document.getElementById("main")?.focus({ preventScroll: true });
  }, [pathname]);
}

/** everything inside one server: sidebar on a computer, bar and dock on a phone */
export function GuildFrame() {
  const g = useGuild();
  useFreshPage();
  return (
    <div className="min-h-dvh">
      <Sky clouds={false} />
      <a href="#main" className="fixed left-4 top-4 z-[90] -translate-y-24 rounded-full border-[3px] border-line bg-sun px-5 py-3 font-extrabold text-on-accent no-underline shadow-[0_4px_0_var(--line)] focus:translate-y-0">
        skip to the settings
      </a>
      <MobileBar g={g} />
      <div className="mx-auto flex w-full max-w-[96rem] items-start gap-6 px-3 pb-40 pt-4 sm:px-5 lg:px-4 lg:pb-24">
        <Sidebar g={g} />
        <main id="main" tabIndex={-1} className="min-w-0 flex-1 pt-2 outline-none lg:pt-1">
          <div className="mx-auto w-full max-w-[64rem]">
            <Outlet />
          </div>
        </main>
      </div>
      <MobileDock g={g} />
      <SaveBar g={g} />
      <DashPalette g={g} />
    </div>
  );
}

/** the server picker: no sidebar yet, because there is no server yet */
export function PickerFrame() {
  const { theme, toggleTheme } = usePrefs();
  const { setOpen } = usePalette();
  useFreshPage();
  return (
    <div className="min-h-dvh">
      <Sky clouds={false} />
      <a href="#main" className="fixed left-4 top-4 z-[90] -translate-y-24 rounded-full border-[3px] border-line bg-sun px-5 py-3 font-extrabold text-on-accent no-underline shadow-[0_4px_0_var(--line)] focus:translate-y-0">
        skip to the servers
      </a>
      <header className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-4 sm:px-6">
        <Link to="/" className="flex min-w-0 items-center gap-2.5 no-underline" aria-label="pup, back to the front page">
          <BrandMark size={44} />
          <span className="font-display text-[1.9rem] leading-none text-ink">pup</span>
        </Link>
        <Chip tone="sun" className="hidden sm:inline-flex">dashboard</Chip>
        <div className="ml-auto flex items-center gap-2">
              <IconButton label="search" onClick={() => setOpen(true)} className="hidden sm:grid">
            <MagnifyingGlassIcon size={20} weight="bold" />
          </IconButton>
          <IconButton label={theme === "night" ? "switch to day mode" : "switch to night mode"} onClick={toggleTheme}>
            {theme === "night" ? <SunIcon size={20} weight="bold" /> : <MoonIcon size={20} weight="bold" />}
          </IconButton>
          <Link to="/docs" className="btn btn-sm hidden sm:inline-flex">
            docs
          </Link>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl px-4 pb-24 pt-2 outline-none sm:px-6">
        <Outlet />
      </main>
      <PickerPalette />
    </div>
  );
}

function PickerPalette() {
  const d = useDash();
  const { open, setOpen } = usePalette();
  const nav = useNavigate();
  const go = (to: string) => {
    setOpen(false);
    window.setTimeout(() => nav(to), 40);
  };
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[70] bg-[rgb(58_40_34/0.4)] backdrop-blur-[4px] data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content aria-describedby={undefined} className="sticker fixed left-1/2 top-[8vh] z-[71] w-[min(94vw,34rem)] -translate-x-1/2 overflow-hidden p-0 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95" style={{ borderRadius: 30 }}>
          <VisuallyHidden.Root>
            <Dialog.Title>search servers</Dialog.Title>
          </VisuallyHidden.Root>
          <Command label="search servers" loop className="flex max-h-[min(70vh,28rem)] flex-col">
            <div className="flex items-center gap-3 border-b-[3px] border-line bg-paper-2 px-4">
              <MagnifyingGlassIcon size={22} weight="bold" className="shrink-0" />
              <Command.Input autoFocus placeholder="find a server" className="h-16 min-w-0 flex-1 border-0 bg-transparent text-[1.08rem] font-bold text-ink outline-none placeholder:text-ink-soft" />
            </div>
            <Command.List className="min-h-0 flex-1 overflow-y-auto p-2.5">
              <Command.Empty className="px-4 py-10 text-center text-[1rem] font-bold text-ink-soft">no server by that name.</Command.Empty>
              {d.guilds.map((s) => (
                <Command.Item key={s.id} value={`server ${s.name}`} className={ITEM} onSelect={() => go(s.pup ? dashPath(s.id) : "/dashboard")}>
                  <ServerAvatar g={s} size={30} />
                  {s.name}
                </Command.Item>
              ))}
            </Command.List>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/* ---------------------------------------------------------------------------- the top of every page */

export function PageHeader({ icon, tint = "pink", title, sub, right }: { icon: Icon; tint?: Tint; title: ReactNode; sub?: ReactNode; right?: ReactNode }) {
  return (
    <motion.header initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 260, damping: 24 }} className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-4 pt-1">
      <Glyph icon={icon} tint={tint} size={64} weight="fill" tilt={-4} />
      <div className="min-w-0 flex-1 basis-60">
        <h1 className="m-0 text-[clamp(2rem,4.6vw,3rem)]">{title}</h1>
        {sub && <p className="m-0 mt-1.5 max-w-[42rem] text-[1.05rem] text-ink-soft">{sub}</p>}
      </div>
      {right}
    </motion.header>
  );
}
