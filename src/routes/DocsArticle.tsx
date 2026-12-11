import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeftIcon, ArrowRightIcon, CaretRightIcon } from "@phosphor-icons/react";
import { ButtonLink } from "@/components/ui/Button";
import { Glyph } from "@/components/ui/Glyph";
import { PageHead } from "@/components/ui/PageHead";
import { DOC_FOR, toyPath } from "@/dash/nav";
import { MODULE_BY_ID } from "@/data/modules";
import { MODULE_ICON } from "@/data/moduleIcons";
import { Blocks, headingsOf } from "@/docs/Blocks";
import { DOC_BODY } from "@/docs/content";
import { DOC_BY_SLUG, DOC_GROUPS, DOC_META, type DocMeta } from "@/docs/index";
import { useHeadingSpy } from "@/lib/hooks";
import { useTitle } from "@/lib/title";
import { cn } from "@/lib/utils";

/** the toy a guide is about, for the "open it in the dashboard" card */
const TOY_OF: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(DOC_FOR).map(([toy, slug]) => [slug, toy]));

/** the sample server every visitor can open without logging in */
const SAMPLE_SERVER = "mochis-den";

function GuideList({ current }: { current: string }) {
  return (
    <nav aria-label="guides" className="grid gap-5">
      {DOC_GROUPS.map((group) => (
        <div key={group}>
          <p className="label mb-1.5 px-3">{group}</p>
          <ul className="m-0 grid list-none gap-1 p-0">
            {DOC_META.filter((d) => d.group === group).map((d) => {
              const on = d.slug === current;
              return (
                <li key={d.slug} className="m-0">
                  <Link
                    to={`/docs/${d.slug}`}
                    aria-current={on ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center gap-2.5 rounded-2xl border-[2.5px] px-3 text-[0.98rem] font-bold leading-tight no-underline transition-colors",
                      on ? "border-line bg-cherry text-on-accent shadow-[0_3px_0_var(--line)]" : "border-transparent text-ink hover:bg-paper-2",
                    )}
                  >
                    <d.icon size={20} weight={on ? "fill" : "bold"} className="shrink-0" />
                    <span className="min-w-0">{d.title}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function Neighbour({ doc, dir }: { doc: DocMeta; dir: "prev" | "next" }) {
  return (
    <Link
      to={`/docs/${doc.slug}`}
      className={cn(
        "sticker group flex min-h-24 items-center gap-4 p-4 text-ink no-underline transition-[transform,box-shadow] duration-200 ease-boing hover:-translate-y-1 hover:shadow-[0_10px_0_var(--line)] active:translate-y-1 active:shadow-[0_2px_0_var(--line)]",
        dir === "next" && "sm:col-start-2 sm:flex-row-reverse sm:text-right",
      )}
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-full border-[3px] border-line bg-paper-2">
        {dir === "prev" ? <ArrowLeftIcon size={20} weight="bold" className="transition-transform group-hover:-translate-x-0.5" /> : <ArrowRightIcon size={20} weight="bold" className="transition-transform group-hover:translate-x-0.5" />}
      </span>
      <span className="min-w-0">
        <span className="label block">{dir === "prev" ? "before this" : "up next"}</span>
        <span className="block font-display text-[1.25rem] leading-tight">{doc.title}</span>
      </span>
    </Link>
  );
}

export default function DocsArticle() {
  const { slug = "" } = useParams();
  const doc = DOC_BY_SLUG[slug];
  const blocks = doc ? DOC_BODY[slug] : undefined;
  useTitle(doc ? doc.title : "no such guide", { description: doc?.summary, noindex: !doc });

  const heads = useMemo(() => (blocks ? headingsOf(blocks) : []), [blocks]);
  const active = useHeadingSpy(heads.map((h) => h.id));

  if (!doc || !blocks) {
    return (
      <div className="min-h-[78dvh]">
        <PageHead title="no such guide">
          <span>that page is not in the docs. the list has everything there is.</span>
          <span className="mt-6 flex justify-center">
            <ButtonLink to="/docs" tone="cherry">
              see all guides
            </ButtonLink>
          </span>
        </PageHead>
      </div>
    );
  }

  const at = DOC_META.indexOf(doc);
  const prev = DOC_META[at - 1];
  const next = DOC_META[at + 1];
  const toy = TOY_OF[slug] ? MODULE_BY_ID[TOY_OF[slug]] : undefined;

  return (
    <div className="wrap pb-24 pt-24 [--w:76rem] lg:pt-14">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-8 lg:grid-cols-[14.5rem_minmax(0,1fr)] xl:grid-cols-[14.5rem_minmax(0,1fr)_12.5rem]">
        <div className="hidden lg:block">
          <div className="scrollbar-none sticky top-8 max-h-[calc(100dvh-4rem)] overflow-y-auto pb-6">
            <Link to="/docs" className="mb-5 inline-flex min-h-11 items-center gap-2 px-3 font-extrabold text-ink no-underline hover:underline hover:decoration-[3px] hover:underline-offset-4">
              <ArrowLeftIcon size={18} weight="bold" />
              all guides
            </Link>
            <GuideList current={slug} />
          </div>
        </div>

        <article className="min-w-0 max-w-[46rem]">
          <nav aria-label="breadcrumb" className="mb-5 flex flex-wrap items-center gap-1 text-[0.95rem] font-bold text-ink-soft">
            <Link to="/docs" className="inline-flex min-h-11 items-center text-ink-soft no-underline hover:text-ink hover:underline hover:decoration-2 hover:underline-offset-4">
              docs
            </Link>
            <CaretRightIcon size={14} weight="bold" aria-hidden />
            <span className="inline-flex min-h-11 items-center">{doc.group}</span>
          </nav>

          <header className="mb-6">
            <Glyph icon={doc.icon} tint={doc.tint} size={64} tilt={-4} weight="fill" />
            <h1 className="m-0 mt-5 text-[clamp(2.3rem,5.4vw,3.8rem)]">{doc.title}</h1>
            <p className="m-0 mt-3 max-w-xl text-[1.2rem] text-ink-soft">{doc.summary}</p>
          </header>

          {/* on a phone there is no side list, so the headings sit in a row you can swipe */}
          {heads.length > 1 && (
            <nav aria-label="on this page" className="scrollbar-none -mx-6 mb-2 flex gap-2 overflow-x-auto px-6 pb-2 xl:hidden">
              {heads.map((h) => (
                <Link key={h.id} to={{ hash: h.id }} className="chip min-h-11 shrink-0 text-[0.92rem] font-bold text-ink no-underline">
                  {h.text}
                </Link>
              ))}
            </nav>
          )}

          <Blocks blocks={blocks} />

          {toy && (
            <div className="sticker mt-12 flex flex-wrap items-center gap-x-5 gap-y-4 p-5" style={{ background: `color-mix(in oklab, var(--t-${toy.tint}) 55%, var(--paper))` }}>
              <Glyph icon={MODULE_ICON[toy.id]} tint={toy.tint} size={56} tilt={3} weight="fill" />
              <div className="min-w-0 flex-1 basis-56">
                <p className="m-0 font-display text-[1.35rem] leading-tight text-ink">open {toy.name} in the dashboard</p>
                <p className="m-0 mt-1 text-[0.98rem] font-bold text-ink">it runs on a sample server, so nothing you change is real.</p>
              </div>
              <ButtonLink to={toyPath(SAMPLE_SERVER, toy.id)} tone="cherry" size="sm">
                try it
                <ArrowRightIcon size={18} weight="bold" />
              </ButtonLink>
            </div>
          )}

          <div className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
            {prev && <Neighbour doc={prev} dir="prev" />}
            {next && <Neighbour doc={next} dir="next" />}
          </div>

          <p className="mt-10 text-[1.05rem] font-bold text-ink-soft">
            still stuck?{" "}
            <Link to="/help" className="text-ink underline decoration-[3px] underline-offset-4">
              the help page
            </Link>{" "}
            has every way to reach a person.
          </p>
        </article>

        {heads.length > 1 && (
          <div className="hidden xl:block">
            <nav aria-label="on this page" className="sticky top-8">
              <p className="label mb-3">on this page</p>
              <ul className="m-0 grid list-none gap-0.5 border-l-[3px] border-dotted border-line/25 p-0">
                {heads.map((h) => {
                  const on = h.id === active;
                  return (
                    <li key={h.id} className="m-0">
                      <Link
                        to={{ hash: h.id }}
                        aria-current={on ? "location" : undefined}
                        className={cn(
                          "-ml-[3px] flex min-h-10 items-center border-l-[3px] py-1 pl-4 text-[0.95rem] font-bold leading-snug no-underline transition-colors",
                          on ? "border-cherry text-ink" : "border-transparent text-ink-soft hover:text-ink",
                        )}
                      >
                        {h.text}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>
        )}
      </div>
    </div>
  );
}
