import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Command } from "cmdk";
import { Dialog, VisuallyHidden } from "radix-ui";
import { ArrowBendDownLeftIcon, MagnifyingGlassIcon, MoonIcon, SparkleIcon, SunIcon } from "@phosphor-icons/react";
import { COMMANDS, usage } from "@/data/commands";
import { MODULES } from "@/data/modules";
import { MODULE_ICON } from "@/data/moduleIcons";
import { HOME_SECTIONS, MORE, NAV, jumpTo } from "@/components/shell/nav";
import { DOC_META } from "@/docs/index";
import { useConfig } from "@/lib/config";
import { usePalette } from "@/lib/palette";
import { usePrefs } from "@/lib/prefs";
import { cn } from "@/lib/utils";

const ITEM =
  "group flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border-[2.5px] border-transparent px-3 text-[0.98rem] font-bold data-[selected=true]:border-line data-[selected=true]:bg-t-butter data-[selected=true]:text-ink";
const GROUP_HEAD =
  "[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:text-[0.82rem] [&_[cmdk-group-heading]]:text-ink-soft";

type GroupId = "go to" | "do" | "guides" | "toys" | "commands";
/** the order the groups appear in when nothing has been typed, and the tie-break when two score the same */
const ORDER: readonly GroupId[] = ["go to", "do", "guides", "toys", "commands"];

interface Entry {
  id: string;
  group: GroupId;
  /** what people would type to mean this: a name, its aliases. These count the most. */
  names: readonly string[];
  /** anything else it can be found by */
  extra: string;
  node: ReactNode;
  run: () => void;
  tall?: boolean;
}

/**
 * How well what was typed fits an entry, from 0 (not at all) to 100 (it is the name).
 * cmdk's own matching lets any letters in order count, which made a search for "ban" light up half the
 * palette once guides were in it, so ranking is done here: the name beats a word in the name, which
 * beats a mention in the small print.
 */
export function fit(names: readonly string[], extra: string, q: string): number {
  let best = 0;
  for (const raw of names) {
    const n = raw.toLowerCase();
    if (n === q) best = Math.max(best, 100);
    else if (n.startsWith(q)) best = Math.max(best, 85);
    else if (n.split(/[^a-z0-9+]+/).some((w) => w.startsWith(q))) best = Math.max(best, 70);
    else if (n.includes(q)) best = Math.max(best, 55);
  }
  if (best) return best;
  const hay = `${names.join(" ")} ${extra}`.toLowerCase();
  if (hay.includes(q)) return 35;
  const words = q.split(/\s+/).filter(Boolean);
  return words.length > 1 && words.every((w) => hay.includes(w)) ? 25 : 0;
}

/** ctrl or cmd + K, or just / : jump anywhere, find any command */
export function Palette() {
  const { open, setOpen } = usePalette();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const { prefix } = useConfig();
  const { theme, toggleTheme, auto, followDaylight, wiggles, toggleWiggles } = usePrefs();
  const [q, setQ] = useState("");

  // each time it opens it starts empty
  useEffect(() => {
    if (open) setQ("");
  }, [open]);

  const go = (run: () => void) => {
    setOpen(false);
    // let the dialog close before the page moves, or focus lands in the wrong place
    window.setTimeout(run, 40);
  };

  const entries = useMemo<Entry[]>(() => {
    const out: Entry[] = [];
    for (const n of NAV) {
      out.push({
        id: `page-${n.id}`,
        group: "go to",
        names: [n.label],
        extra: "page",
        node: (
          <>
            <n.icon size={22} weight="bold" />
            {n.label}
          </>
        ),
        run: () => nav(n.to),
      });
    }
    for (const s of HOME_SECTIONS.slice(1)) {
      out.push({
        id: `section-${s.id}`,
        group: "go to",
        names: [s.label],
        extra: "section front page",
        node: (
          <>
            <span className="grid size-[22px] place-items-center text-[1rem] font-bold">#</span>
            {s.label}
            <span className="ml-auto text-[0.8rem] font-bold text-ink-soft group-data-[selected=true]:text-ink">front page</span>
          </>
        ),
        run: () => (pathname === "/" ? jumpTo(s.id) : nav(`/#${s.id}`)),
      });
    }
    for (const m of MORE) {
      out.push({
        id: `more-${m.to}`,
        group: "go to",
        names: [m.label],
        extra: "page",
        node: (
          <>
            <m.icon size={22} weight="bold" />
            {m.label}
          </>
        ),
        run: () => nav(m.to),
      });
    }
    for (const p of ["terms", "privacy"] as const) {
      out.push({
        id: `legal-${p}`,
        group: "go to",
        names: [p],
        extra: "legal small print",
        node: (
          <>
            <span className="grid size-[22px] place-items-center text-[1rem] font-bold">/</span>
            {p}
          </>
        ),
        run: () => nav(`/${p}`),
      });
    }

    out.push({
      id: "do-theme",
      group: "do",
      names: [theme === "night" ? "switch to day mode" : "switch to night mode"],
      extra: "theme night day dark light",
      node: (
        <>
          {theme === "night" ? <SunIcon size={22} weight="bold" /> : <MoonIcon size={22} weight="bold" />}
          {theme === "night" ? "switch to day mode" : "switch to night mode"}
        </>
      ),
      run: toggleTheme,
    });
    if (!auto) {
      out.push({
        id: "do-daylight",
        group: "do",
        names: ["follow the daylight"],
        extra: "theme auto day night cycle sun clock",
        node: (
          <>
            <SunIcon size={22} weight="bold" />
            follow the daylight
          </>
        ),
        run: followDaylight,
      });
    }
    out.push({
      id: "do-wiggles",
      group: "do",
      names: [wiggles ? "calm everything down" : "bring the wiggles back"],
      extra: "wiggles calm motion animation",
      node: (
        <>
          <SparkleIcon size={22} weight="bold" />
          {wiggles ? "calm everything down" : "bring the wiggles back"}
        </>
      ),
      run: toggleWiggles,
    });

    for (const d of DOC_META) {
      out.push({
        id: `guide-${d.slug}`,
        group: "guides",
        names: [d.title],
        extra: `guide docs ${d.summary}`,
        node: (
          <>
            <d.icon size={22} weight="bold" />
            <span className="min-w-0 flex-1 truncate">{d.title}</span>
            <span className="hidden shrink-0 text-[0.8rem] font-bold text-ink-soft group-data-[selected=true]:text-ink sm:inline">{d.group}</span>
          </>
        ),
        run: () => nav(`/docs/${d.slug}`),
      });
    }

    for (const m of MODULES) {
      const Ico = MODULE_ICON[m.id];
      out.push({
        id: `toy-${m.id}`,
        group: "toys",
        names: [m.name, m.plain],
        extra: `toy module ${m.blurb}`,
        node: (
          <>
            <Ico size={22} weight="bold" />
            {m.name}
            <span className="ml-auto text-[0.8rem] font-bold text-ink-soft group-data-[selected=true]:text-ink">{m.plain}</span>
          </>
        ),
        run: () => nav(`/commands?module=${m.id}`),
      });
    }

    for (const c of COMMANDS) {
      const mod = MODULES.find((m) => m.id === c.module);
      out.push({
        id: `cmd-${c.name}`,
        group: "commands",
        names: [c.name, ...(c.aliases ?? [])],
        extra: `${c.summary} ${mod?.name ?? ""} ${mod?.plain ?? ""}`,
        tall: true,
        node: (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-mono text-[0.92rem] font-medium">{usage(c, prefix)}</span>
              <span className="block truncate text-[0.84rem] font-semibold text-ink-soft group-data-[selected=true]:text-ink">{c.summary}</span>
            </span>
            {c.premium && <span className="shrink-0 rounded-full border-2 border-line bg-sun px-2 py-0.5 text-[0.72rem] font-bold text-on-accent">pup+</span>}
          </>
        ),
        run: () => nav(`/commands?c=${encodeURIComponent(c.name)}`),
      });
    }
    return out;
  }, [nav, pathname, prefix, theme, toggleTheme, auto, followDaylight, wiggles, toggleWiggles]);

  // what to show: everything in its usual order while nothing is typed, otherwise only what fits,
  // best group first and best entry first inside it
  const groups = useMemo(() => {
    const query = q.trim().toLowerCase();
    const scored = entries.map((e, i) => ({ e, i, s: query ? fit(e.names, e.extra, query) : 1 }));
    const kept = scored.filter((x) => x.s > 0);
    return ORDER.map((id) => {
      const items = kept.filter((x) => x.e.group === id);
      if (query) items.sort((a, b) => b.s - a.s || a.i - b.i);
      return { id, items: items.map((x) => x.e), top: items.reduce((m, x) => Math.max(m, x.s), 0) };
    })
      .filter((g) => g.items.length > 0)
      .sort((a, b) => (query ? b.top - a.top : 0) || ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
  }, [entries, q]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[70] bg-[rgb(58_40_34/0.4)] backdrop-blur-[4px] data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          className="sticker fixed left-1/2 top-[8vh] z-[71] w-[min(94vw,40rem)] -translate-x-1/2 overflow-hidden p-0 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 lg:top-[12vh]"
          style={{ borderRadius: 30 }}
        >
          <VisuallyHidden.Root>
            <Dialog.Title>search pup</Dialog.Title>
          </VisuallyHidden.Root>
          <Command label="search pup" loop shouldFilter={false} className="flex max-h-[min(78vh,34rem)] flex-col">
            <div className="flex items-center gap-3 border-b-[3px] border-line bg-paper-2 px-4">
              <MagnifyingGlassIcon size={22} weight="bold" className="shrink-0" />
              <Command.Input
                autoFocus
                value={q}
                onValueChange={setQ}
                placeholder="search commands, guides and pages"
                className="h-16 min-w-0 flex-1 border-0 bg-transparent text-[1.08rem] font-bold text-ink outline-none placeholder:text-ink-soft"
              />
              <span className="kbd hidden shrink-0 sm:inline-block">esc</span>
            </div>

            <Command.List className="min-h-0 flex-1 overflow-y-auto p-2.5">
              {groups.length === 0 && <Command.Empty className="px-4 py-10 text-center text-[1rem] font-bold text-ink-soft">nothing fetched. try another word.</Command.Empty>}

              {groups.map((g) => (
                <Command.Group key={g.id} heading={g.id} className={GROUP_HEAD}>
                  {g.items.map((e) => (
                    <Command.Item key={e.id} value={e.id} className={cn(ITEM, e.tall && "min-h-[3.25rem]")} onSelect={() => go(e.run)}>
                      {e.node}
                    </Command.Item>
                  ))}
                </Command.Group>
              ))}
            </Command.List>

            <div className="flex items-center gap-4 border-t-[3px] border-line bg-paper-2 px-4 py-2.5 text-[0.82rem] font-bold text-ink-soft">
              <span className="flex items-center gap-1.5"><span className="kbd">↑</span><span className="kbd">↓</span> move</span>
              <span className="flex items-center gap-1.5"><span className="kbd inline-flex items-center"><ArrowBendDownLeftIcon size={12} weight="bold" /></span> open</span>
            </div>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
