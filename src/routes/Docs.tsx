import { useMemo, type KeyboardEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRightIcon, MagnifyingGlassIcon, TerminalWindowIcon, XIcon } from "@phosphor-icons/react";
import { ButtonLink } from "@/components/ui/Button";
import { Glyph } from "@/components/ui/Glyph";
import { PageHead } from "@/components/ui/PageHead";
import { Reveal } from "@/components/ui/Reveal";
import { DocCard } from "@/docs/DocCard";
import { DOC_GROUPS, DOC_META } from "@/docs/index";
import { searchDocs, tokensOf } from "@/docs/search";
import { useTitle } from "@/lib/title";

/** how many columns each group gets, so a row is never left with a hole in it */
const COLS: Record<(typeof DOC_GROUPS)[number], string> = {
  "start here": "md:grid-cols-2",
  toys: "md:grid-cols-2 xl:grid-cols-3",
  "going further": "md:grid-cols-3",
};

/** the toys group is seven guides, so this fills the last row of three and points at the list of every command */
function CommandsTile() {
  return (
    <Link
      to="/commands"
      className="sticker group flex h-full flex-col justify-between gap-4 p-5 text-ink no-underline transition-[transform,box-shadow] duration-200 ease-boing hover:-translate-y-1 hover:shadow-[0_10px_0_var(--line)] active:translate-y-1 active:shadow-[0_2px_0_var(--line)]"
      style={{ background: "color-mix(in oklab, var(--t-butter) 60%, var(--paper))" }}
    >
      <Glyph icon={TerminalWindowIcon} tint="paper" size={52} tilt={3} />
      <div>
        <h3 className="m-0 font-display text-[1.45rem] leading-tight">looking for one command?</h3>
        <p className="m-0 mt-1.5 text-[1.02rem] font-medium leading-snug">the commands page lists every one, with its usage, who can run it and an example.</p>
      </div>
      <span className="inline-flex items-center gap-1.5 font-extrabold">
        see all commands
        <ArrowRightIcon size={18} weight="bold" className="transition-transform duration-200 ease-boing group-hover:translate-x-1" />
      </span>
    </Link>
  );
}

export default function Docs() {
  useTitle("docs", { description: "step by step guides for every part of pup: setup, permissions, moderation, security, logging, welcomes, roles, tickets, levels and pup+." });
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const q = params.get("q") ?? "";
  const tokens = useMemo(() => tokensOf(q), [q]);
  const hits = useMemo(() => searchDocs(q), [q]);
  const searching = tokens.length > 0;

  const set = (value: string) => setParams(value ? { q: value } : {}, { replace: true });
  // enter opens the best match, so a search can be done without the mouse
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && hits[0]) navigate(`/docs/${hits[0].doc.slug}`);
    if (e.key === "Escape" && q) set("");
  };

  return (
    <>
      <PageHead title="the docs">step by step guides for every toy, written for whoever runs the server.</PageHead>

      <div className="wrap pb-24 [--w:72rem]">
        <div className="relative mx-auto mb-10 max-w-2xl">
          <label>
            <span className="sr-only">search the guides</span>
            <MagnifyingGlassIcon aria-hidden size={22} weight="bold" className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={q}
              onChange={(e) => set(e.target.value)}
              onKeyDown={onKey}
              placeholder="search the guides, like timeout or welcome"
              autoComplete="off"
              spellCheck={false}
              className="h-14 w-full rounded-full border-[3px] border-line bg-paper pl-14 pr-14 text-[1.05rem] font-bold shadow-[0_4px_0_var(--line)] outline-none placeholder:font-medium placeholder:text-ink-soft focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-ring [&::-webkit-search-cancel-button]:hidden"
            />
          </label>
          {q && (
            <button
              type="button"
              aria-label="clear the search"
              onClick={() => set("")}
              className="absolute right-2 top-1/2 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 hover:bg-paper-2"
            >
              <XIcon size={20} weight="bold" />
            </button>
          )}
        </div>

        {searching ? (
          <section aria-labelledby="results">
            <h2 id="results" className="label mb-5 text-center" aria-live="polite">
              {hits.length === 0 ? "nothing found" : `${hits.length} ${hits.length === 1 ? "guide" : "guides"}`}
            </h2>
            {hits.length > 0 ? (
              <ul className="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-5 p-0 md:grid-cols-2">
                {hits.map((h, i) => (
                  <li key={h.doc.slug} className="m-0">
                    <DocCard doc={h.doc} index={i} snippet={h.snippet} tokens={tokens} />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="sticker mx-auto max-w-xl p-7 text-center">
                <p className="m-0 font-display text-[1.6rem]">no guide has “{q.trim()}” in it.</p>
                <p className="mx-auto mt-2 max-w-md text-ink-soft">try one word, or a topic like tickets or roles. the commands page searches every command by name too.</p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <ButtonLink to="/commands" tone="cherry" size="sm">
                    search commands
                  </ButtonLink>
                  <ButtonLink to="/help" size="sm">
                    get help
                  </ButtonLink>
                </div>
              </div>
            )}
          </section>
        ) : (
          <div className="grid gap-14">
            {DOC_GROUPS.map((group) => {
              const docs = DOC_META.filter((d) => d.group === group);
              return (
                <section key={group} aria-labelledby={`g-${group.replace(/\s+/g, "-")}`}>
                  <div className="mb-5 flex items-baseline gap-4">
                    <h2 id={`g-${group.replace(/\s+/g, "-")}`} className="m-0 text-[clamp(1.8rem,3.4vw,2.5rem)]">
                      {group}
                    </h2>
                    <span aria-hidden className="h-0 flex-1 translate-y-[-0.3em] border-t-[3px] border-dotted border-line/25" />
                    <span className="label">
                      {docs.length} {docs.length === 1 ? "guide" : "guides"}
                    </span>
                  </div>
                  <ul className={`m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-5 p-0 ${COLS[group]}`}>
                    {docs.map((d, i) => (
                      <li key={d.slug} className="m-0">
                        <Reveal delay={Math.min(i, 3) * 0.05} tilt={i % 2 ? 1.2 : -1.2} className="h-full">
                          <DocCard doc={d} index={DOC_META.indexOf(d)} />
                        </Reveal>
                      </li>
                    ))}
                    {group === "toys" && (
                      <li className="m-0 md:col-span-1 xl:col-span-2">
                        <Reveal delay={0.1} className="h-full">
                          <CommandsTile />
                        </Reveal>
                      </li>
                    )}
                  </ul>
                </section>
              );
            })}

            <Reveal className="sticker mx-auto flex w-full max-w-3xl flex-col items-center gap-4 bg-t-butter p-7 text-center">
              <p className="m-0 font-display text-[1.7rem] leading-tight text-ink">want to poke at it instead?</p>
              <p className="m-0 max-w-md text-[1.05rem] font-bold text-ink">the dashboard preview runs on sample servers, so you can flip every switch without touching a real one.</p>
              <div className="flex flex-wrap justify-center gap-3">
                <ButtonLink to="/dashboard" tone="cherry">
                  try the dashboard
                </ButtonLink>
                <ButtonLink to="/help">get help</ButtonLink>
              </div>
            </Reveal>
          </div>
        )}
      </div>
    </>
  );
}
