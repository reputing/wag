import { useCallback, useEffect, useMemo, useState, type KeyboardEvent, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CopyIcon, MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/Button";
import { Glyph } from "@/components/ui/Glyph";
import { PageHead } from "@/components/ui/PageHead";
import { COMMANDS, PREMIUM_COUNT, commandsIn } from "@/data/commands";
import { MODULES, MODULE_BY_ID } from "@/data/modules";
import { MODULE_ICON } from "@/data/moduleIcons";
import type { Command } from "@/data/types";
import { useConfig } from "@/lib/config";
import { useMediaQuery } from "@/lib/hooks";
import { useTitle } from "@/lib/title";
import { useToast } from "@/lib/toast";
import { clamp, cn } from "@/lib/utils";

const rowId = (name: string) => `cmd-${name.replace(/\s+/g, "-")}`;

function haystack(c: Command): string {
  const m = MODULE_BY_ID[c.module];
  return [c.name, c.summary, ...(c.aliases ?? []), m?.name ?? "", m?.plain ?? ""].join(" ").toLowerCase();
}

/** the closer the name is to what was typed, the nearer the top */
function rank(c: Command, needle: string): number {
  const n = c.name.toLowerCase();
  if (n === needle) return 0;
  if (n.startsWith(needle)) return 1;
  if ((c.aliases ?? []).some((a) => a.toLowerCase().startsWith(needle))) return 2;
  if (n.includes(needle)) return 3;
  return 4;
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="label">{label}</dt>
      <dd className="m-0 mt-1 flex flex-wrap items-center gap-2 text-[1rem] font-bold">{children}</dd>
    </div>
  );
}

/** everything about one command, from the same row the chat preview and the palette read */
function Detail({ cmd, lead }: { cmd: Command; lead: string }) {
  const { toast } = useToast();
  const m = MODULE_BY_ID[cmd.module];
  const line = `${lead}${cmd.name}${cmd.args ? " " + cmd.args : ""}`;

  const copy = () => {
    navigator.clipboard
      .writeText(line)
      .then(() => toast("copied. paste it in your server.", "ok"))
      .catch(() => toast("could not copy that one. select it and copy by hand.", "warn"));
  };

  return (
    <div>
      {m && (
        <div className="flex items-center gap-3">
          <Glyph icon={MODULE_ICON[cmd.module]} tint={m.tint} size={46} weight="fill" tilt={-3} />
          <div>
            <p className="m-0 font-display text-[1.2rem] leading-tight">{m.name}</p>
            <p className="label m-0">{m.plain}</p>
          </div>
        </div>
      )}

      {/* the usage box and the button always stack, so the button does not hop sideways from one command to the next.
          A long usage wraps at its spaces, and only a single huge token is allowed to break. */}
      <div className="mt-5 flex flex-col items-start gap-3">
        <code className="w-fit max-w-full whitespace-pre-wrap rounded-2xl border-[3px] border-line bg-paper-2 px-4 py-3 font-mono text-[1.02rem] font-medium [overflow-wrap:anywhere]">{line}</code>
        <Button size="sm" onClick={copy} aria-label={`copy ${line}`}>
          <CopyIcon size={18} weight="bold" />
          copy
        </Button>
      </div>

      <p className="mt-4 text-[1.08rem]">{cmd.summary}</p>

      <dl className="m-0 mt-5 grid gap-4">
        {cmd.aliases && cmd.aliases.length > 0 && (
          <Fact label="also works as">
            {cmd.aliases.map((a) => (
              <span key={a} className="kbd">
                {lead}
                {a}
              </span>
            ))}
          </Fact>
        )}
        <Fact label="who can run it">{cmd.perms && cmd.perms.length > 0 ? cmd.perms.map((p) => p.toLowerCase()).join(", ") : "anyone"}</Fact>
        {cmd.cooldown && <Fact label="cooldown">{cmd.cooldown}</Fact>}
        {cmd.example && (
          <Fact label="try it">
            <span className="kbd">
              {lead}
              {cmd.example}
            </span>
          </Fact>
        )}
      </dl>

      {cmd.premium && (
        <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-[0.98rem] font-bold">
          <span className="chip bg-sun text-on-accent">wag+</span>
          this one is part of wag+.
          <Link to="/premium" className="underline decoration-[3px] underline-offset-4">
            see wag+
          </Link>
        </p>
      )}
    </div>
  );
}

export default function Commands() {
  useTitle("commands", { description: "every command wag knows, searchable by name, with its usage, aliases, who can run it and an example." });
  const { prefix } = useConfig();
  const pane = useMediaQuery("(min-width: 1280px)");
  const [params, setParams] = useSearchParams();
  const [slash, setSlash] = useState(false);

  const q = params.get("q") ?? "";
  const needle = q.trim().toLowerCase();
  const modParam = params.get("module");
  const mod = MODULES.find((m) => m.id === modParam)?.id ?? null;
  const picked = params.get("c");
  const lead = slash ? "/" : prefix;

  const set = useCallback(
    (patch: Record<string, string | null>) =>
      setParams(
        (cur) => {
          const next = new URLSearchParams(cur);
          for (const [k, v] of Object.entries(patch)) {
            if (v === null || v === "") next.delete(k);
            else next.set(k, v);
          }
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );

  // a link straight to one command (the palette's) opens that command's toy too
  useEffect(() => {
    if (picked && !modParam && !needle) {
      const hit = COMMANDS.find((c) => c.name === picked);
      if (hit) set({ module: hit.module });
    }
  }, [picked, modParam, needle, set]);

  const list = useMemo<readonly Command[]>(() => {
    if (needle) {
      return COMMANDS.map((c, i) => ({ c, i, r: rank(c, needle) }))
        .filter((x) => haystack(x.c).includes(needle))
        .sort((a, b) => a.r - b.r || a.i - b.i)
        .map((x) => x.c);
    }
    return mod ? commandsIn(mod) : COMMANDS;
  }, [needle, mod]);

  // wide screens always show one command; narrow ones open a row only when it is tapped
  const current = list.find((c) => c.name === picked) ?? (pane ? list[0] : undefined);

  // arriving from a link: bring the row into view
  useEffect(() => {
    if (!picked) return;
    const el = document.getElementById(rowId(picked));
    if (el) el.scrollIntoView({ block: "nearest" });
  }, [picked, mod]);

  const onKeys = (e: KeyboardEvent<HTMLUListElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const rows = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>("button[data-cmd]"));
    const at = rows.findIndex((r) => r === document.activeElement);
    const next = rows[clamp(at + (e.key === "ArrowDown" ? 1 : -1), 0, rows.length - 1)];
    if (!next) return;
    e.preventDefault();
    next.focus();
    if (pane) set({ c: next.dataset.cmd ?? null });
  };

  const showGroups = !needle && !mod;

  return (
    <>
      <PageHead title="every trick wag knows.">
        <p className="m-0">
          {COMMANDS.length} commands across {MODULES.length} toys{PREMIUM_COUNT > 0 ? `, ${PREMIUM_COUNT} of them for wag+` : ""}. type one with <span className="kbd">{prefix}</span> in front, or use the slash version.
        </p>
      </PageHead>

      <section aria-label="command explorer" className="pb-28 lg:pb-32">
        <div className="wrap [--w:80rem]">
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <label className="relative min-w-0 flex-1 basis-72">
              <span className="sr-only">search commands</span>
              <MagnifyingGlassIcon aria-hidden size={22} weight="bold" className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={q}
                onChange={(e) => set({ q: e.target.value, c: null })}
                placeholder="find a command, like ban or poll"
                autoComplete="off"
                spellCheck={false}
                className="h-14 w-full rounded-full border-[3px] border-line bg-paper pl-14 pr-14 text-[1.05rem] font-bold shadow-[0_4px_0_var(--line)] outline-none placeholder:font-medium placeholder:text-ink-soft focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-ring [&::-webkit-search-cancel-button]:hidden"
              />
              {q && (
                <button
                  type="button"
                  aria-label="clear the search"
                  onClick={() => set({ q: null, c: null })}
                  className="absolute right-2 top-1/2 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 hover:bg-paper-2"
                >
                  <XIcon size={20} weight="bold" />
                </button>
              )}
            </label>

            <div role="group" aria-label="how you type commands" className="inline-flex rounded-full border-[3px] border-line bg-paper-2 p-1 shadow-[0_4px_0_var(--line)]">
              {[
                { on: !slash, text: `${prefix}command`, set: () => setSlash(false) },
                { on: slash, text: "/command", set: () => setSlash(true) },
              ].map((o) => (
                <button
                  key={o.text}
                  type="button"
                  aria-pressed={o.on}
                  onClick={o.set}
                  className={cn(
                    "min-h-11 cursor-pointer rounded-full border-0 px-4 font-mono text-[0.95rem] font-medium transition-colors",
                    o.on ? "bg-cherry text-on-accent" : "bg-transparent text-ink hover:bg-paper",
                  )}
                >
                  {o.text}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[15rem_minmax(0,1fr)_23rem]">
            {/* the toys: a swipe rail on a phone, a column from tablets up */}
            <nav aria-label="toys" className="min-w-0 lg:sticky lg:top-6">
              <ul className="scrollbar-none -mx-6 m-0 flex list-none snap-x scroll-pl-6 gap-2 overflow-x-auto px-6 pb-3 lg:mx-0 lg:flex-col lg:gap-1.5 lg:overflow-visible lg:px-0 lg:pb-0">
                {[{ id: null, name: "all toys", plain: "", count: COMMANDS.length }, ...MODULES.map((m) => ({ id: m.id as string | null, name: m.name, plain: m.plain, count: commandsIn(m.id).length }))].map((m) => {
                  const on = !needle && mod === m.id;
                  const meta = m.id ? MODULE_BY_ID[m.id] : undefined;
                  return (
                    <li key={m.id ?? "all"} className="m-0 shrink-0 snap-start lg:shrink">
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => set({ module: m.id, c: null, q: null })}
                        className={cn(
                          "flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-2xl border-[3px] px-3 text-left transition-[background-color,box-shadow,translate] duration-150",
                          on ? "border-line bg-cherry text-on-accent shadow-[0_4px_0_var(--line)]" : "border-transparent bg-transparent hover:border-line hover:bg-paper",
                        )}
                      >
                        {meta ? <Glyph icon={MODULE_ICON[meta.id]} tint={meta.tint} size={30} tilt={0} weight="fill" /> : <span aria-hidden className="size-[30px]" />}
                        <span className="min-w-0 flex-1 whitespace-nowrap text-[1rem] font-extrabold">{m.name}</span>
                        <span className={cn("label !text-inherit", !on && "opacity-70")}>{m.count}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>

            {/* the commands */}
            <div className="min-w-0">
              <p className="label m-0 mb-2 pl-1" aria-live="polite">
                {needle ? `${list.length} ${list.length === 1 ? "match" : "matches"} for “${q.trim()}”` : mod ? `${list.length} in ${MODULE_BY_ID[mod]?.name ?? mod}` : `all ${list.length}`}
              </p>

              {list.length === 0 ? (
                <div className="sticker px-6 py-12 text-center">
                  <p className="m-0 font-display text-[1.7rem]">nothing by that name.</p>
                  <p className="mx-auto mb-6 mt-3 max-w-sm text-ink-soft">try a shorter word, or the name of what you want done, like “ticket” or “poll”.</p>
                  <Button tone="cherry" onClick={() => set({ q: null, c: null })}>
                    show every command
                  </Button>
                </div>
              ) : (
                <ul onKeyDown={onKeys} className="sticker m-0 list-none overflow-hidden p-2">
                  {list.map((c, i) => {
                    const open = current?.name === c.name && (pane || picked === c.name);
                    const prev = list[i - 1];
                    const head = showGroups && prev?.module !== c.module ? MODULE_BY_ID[c.module] : undefined;
                    return (
                      <li key={c.name} className="m-0">
                        {head && <p className={cn("label m-0 px-3 pb-1 pt-4", i === 0 && "pt-2")}>{head.name}, {head.plain}</p>}
                        <button
                          id={rowId(c.name)}
                          type="button"
                          data-cmd={c.name}
                          aria-expanded={pane ? undefined : open}
                          aria-current={pane && open ? "true" : undefined}
                          onClick={() => set({ c: pane || picked !== c.name ? c.name : null })}
                          className={cn(
                            "flex min-h-[3.6rem] w-full cursor-pointer items-center gap-3 rounded-2xl border-0 px-3 py-2 text-left transition-colors duration-150",
                            open ? "bg-t-pink" : "bg-transparent hover:bg-paper-2",
                          )}
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block break-words font-mono text-[0.98rem] font-medium">
                              <b className="font-medium">
                                {lead}
                                {c.name}
                              </b>
                              {c.args && <span className="text-ink-soft"> {c.args}</span>}
                            </span>
                            <span className="block text-[0.95rem] leading-snug text-ink-soft">{c.summary}</span>
                          </span>
                          {needle && MODULE_BY_ID[c.module] && <span className="label hidden shrink-0 sm:block">{MODULE_BY_ID[c.module]?.name}</span>}
                          {c.premium && <span className="chip shrink-0 bg-sun text-on-accent">wag+</span>}
                        </button>
                        {!pane && open && (
                          <div className="mx-1 mb-2 mt-1 rounded-2xl border-[3px] border-line bg-paper-2 p-4">
                            <Detail cmd={c} lead={lead} />
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* one command, in full, beside the list on a wide screen */}
            {pane && (
              <aside aria-label="command details" className="xl:sticky xl:top-6">
                <div className="sticker p-6">{current ? <Detail key={current.name} cmd={current} lead={lead} /> : <p className="m-0 text-ink-soft">pick a command to see how it works.</p>}</div>
              </aside>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
