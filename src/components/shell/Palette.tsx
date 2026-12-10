import { useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Command } from "cmdk";
import { Dialog, VisuallyHidden } from "radix-ui";
import { ArrowBendDownLeftIcon, MagnifyingGlassIcon, MoonIcon, SparkleIcon, SunIcon } from "@phosphor-icons/react";
import { COMMANDS, usage } from "@/data/commands";
import { MODULES, MODULE_BY_ID } from "@/data/modules";
import { MODULE_ICON } from "@/data/moduleIcons";
import { HOME_SECTIONS, NAV, jumpTo } from "@/components/shell/nav";
import { useConfig } from "@/lib/config";
import { usePalette } from "@/lib/palette";
import { usePrefs } from "@/lib/prefs";
import { cn } from "@/lib/utils";

const ITEM =
  "flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border-[2.5px] border-transparent px-3 text-[0.98rem] font-bold data-[selected=true]:border-line data-[selected=true]:bg-t-butter data-[selected=true]:text-ink";

/** ctrl or cmd + K, or just / : jump anywhere, find any command */
export function Palette() {
  const { open, setOpen } = usePalette();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const { prefix } = useConfig();
  const { theme, toggleTheme, wiggles, toggleWiggles } = usePrefs();

  const go = (run: () => void) => {
    setOpen(false);
    // let the dialog close before the page moves, or focus lands in the wrong place
    window.setTimeout(run, 40);
  };

  const commands = useMemo(
    () =>
      COMMANDS.map((c) => ({
        c,
        value: `${c.name} ${c.aliases?.join(" ") ?? ""} ${c.summary} ${MODULE_BY_ID[c.module]?.name ?? ""} ${MODULE_BY_ID[c.module]?.plain ?? ""}`,
      })),
    [],
  );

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
            <Dialog.Title>search wag</Dialog.Title>
          </VisuallyHidden.Root>
          <Command label="search wag" loop className="flex max-h-[min(78vh,34rem)] flex-col">
            <div className="flex items-center gap-3 border-b-[3px] border-line bg-paper-2 px-4">
              <MagnifyingGlassIcon size={22} weight="bold" className="shrink-0" />
              <Command.Input
                autoFocus
                placeholder="search commands, pages and tricks"
                className="h-16 min-w-0 flex-1 border-0 bg-transparent text-[1.08rem] font-bold text-ink outline-none placeholder:text-ink-soft"
              />
              <span className="kbd hidden shrink-0 sm:inline-block">esc</span>
            </div>

            <Command.List className="min-h-0 flex-1 overflow-y-auto p-2.5">
              <Command.Empty className="px-4 py-10 text-center text-[1rem] font-bold text-ink-soft">nothing fetched. try another word.</Command.Empty>

              <Command.Group heading="go to" className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:text-[0.82rem] [&_[cmdk-group-heading]]:text-ink-soft">
                {NAV.map((n) => (
                  <Command.Item key={n.id} value={`page ${n.label}`} className={ITEM} onSelect={() => go(() => nav(n.to))}>
                    <n.icon size={22} weight="bold" />
                    {n.label}
                  </Command.Item>
                ))}
                {HOME_SECTIONS.slice(1).map((s) => (
                  <Command.Item
                    key={s.id}
                    value={`section ${s.label} front page`}
                    className={ITEM}
                    onSelect={() => go(() => (pathname === "/" ? jumpTo(s.id) : nav(`/#${s.id}`)))}
                  >
                    <span className="grid size-[22px] place-items-center text-[1rem] font-bold">#</span>
                    {s.label}
                    <span className="ml-auto text-[0.8rem] font-bold opacity-60">front page</span>
                  </Command.Item>
                ))}
                {(["terms", "privacy"] as const).map((p) => (
                  <Command.Item key={p} value={`legal ${p}`} className={ITEM} onSelect={() => go(() => nav(`/${p}`))}>
                    <span className="grid size-[22px] place-items-center text-[1rem] font-bold">/</span>
                    {p}
                  </Command.Item>
                ))}
              </Command.Group>

              <Command.Group heading="do" className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:text-[0.82rem] [&_[cmdk-group-heading]]:text-ink-soft">
                <Command.Item value="switch theme night day dark light" className={ITEM} onSelect={() => go(toggleTheme)}>
                  {theme === "night" ? <SunIcon size={22} weight="bold" /> : <MoonIcon size={22} weight="bold" />}
                  {theme === "night" ? "switch to day mode" : "switch to night mode"}
                </Command.Item>
                <Command.Item value="wiggles calm motion animation" className={ITEM} onSelect={() => go(toggleWiggles)}>
                  <SparkleIcon size={22} weight="bold" />
                  {wiggles ? "calm everything down" : "bring the wiggles back"}
                </Command.Item>
              </Command.Group>

              <Command.Group heading="toys" className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:text-[0.82rem] [&_[cmdk-group-heading]]:text-ink-soft">
                {MODULES.map((m) => {
                  const Ico = MODULE_ICON[m.id];
                  return (
                    <Command.Item key={m.id} value={`toy module ${m.name} ${m.plain}`} className={ITEM} onSelect={() => go(() => nav(`/commands?module=${m.id}`))}>
                      <Ico size={22} weight="bold" />
                      {m.name}
                      <span className="ml-auto text-[0.8rem] font-bold opacity-60">{m.plain}</span>
                    </Command.Item>
                  );
                })}
              </Command.Group>

              <Command.Group heading="commands" className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:text-[0.82rem] [&_[cmdk-group-heading]]:text-ink-soft">
                {commands.map(({ c, value }) => (
                  <Command.Item key={c.name} value={value} className={cn(ITEM, "min-h-[3.25rem]")} onSelect={() => go(() => nav(`/commands?c=${encodeURIComponent(c.name)}`))}>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-mono text-[0.92rem] font-medium">{usage(c, prefix)}</span>
                      <span className="block truncate text-[0.84rem] font-semibold opacity-70">{c.summary}</span>
                    </span>
                    {c.premium && <span className="shrink-0 rounded-full border-2 border-line bg-sun px-2 py-0.5 text-[0.72rem] font-bold text-on-accent">wag+</span>}
                  </Command.Item>
                ))}
              </Command.Group>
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
