import { Link } from "react-router-dom";
import { LightbulbIcon, WarningIcon } from "@phosphor-icons/react";
import { Rich } from "@/components/ui/Rich";
import type { Block } from "@/docs/content";
import { Callout } from "@/components/ui/Callout";
import { useConfig } from "@/lib/config";

export const slugify = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** the headings of an article, for the "on this page" list */
export const headingsOf = (blocks: readonly Block[]): { id: string; text: string }[] => blocks.filter((b): b is Extract<Block, { t: "h" }> => b.t === "h").map((b) => ({ id: slugify(b.text), text: b.text }));

export function Blocks({ blocks }: { blocks: readonly Block[] }) {
  const { prefix } = useConfig();
  return (
    <div className="docs-body">
      {blocks.map((b, i) => {
        switch (b.t) {
          case "p":
            return (
              <p key={i} className="my-4 text-[1.08rem] leading-[1.8] text-ink">
                <Rich text={b.text} />
              </p>
            );
          case "h": {
            const id = slugify(b.text);
            return (
              <h2 key={i} id={id} className="mb-2 mt-12 scroll-mt-8 text-[clamp(1.55rem,3vw,2.1rem)]">
                <Link to={{ hash: id }} className="text-ink no-underline hover:underline hover:decoration-[3px] hover:underline-offset-4">
                  {b.text}
                </Link>
              </h2>
            );
          }
          case "steps":
            return (
              <ol key={i} className="m-0 my-5 grid list-none gap-3 p-0">
                {b.items.map((s, n) => (
                  <li key={s.title} className="m-0 flex gap-4 rounded-[22px] border-[3px] border-line bg-paper p-4 shadow-[0_3px_0_var(--line)]">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full border-[3px] border-line bg-cherry font-display text-[1.2rem] text-on-accent">{n + 1}</span>
                    <div className="min-w-0">
                      <p className="m-0 text-[1.1rem] font-extrabold leading-snug">{s.title}</p>
                      <p className="m-0 mt-1 text-[1.02rem] leading-relaxed text-ink-soft">
                        <Rich text={s.text} />
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            );
          case "list":
            return (
              <ul key={i} className="my-4 grid list-none gap-2.5 p-0">
                {b.items.map((it) => (
                  <li key={it} className="m-0 flex gap-3 text-[1.06rem] leading-relaxed">
                    <span aria-hidden className="mt-[0.62em] size-2.5 shrink-0 rounded-full border-2 border-line bg-cherry" />
                    <span className="min-w-0">
                      <Rich text={it} />
                    </span>
                  </li>
                ))}
              </ul>
            );
          case "tip":
            return (
              <Callout key={i} icon={LightbulbIcon} tone="butter" className="my-5">
                <Rich text={b.text} />
              </Callout>
            );
          case "warn":
            return (
              <Callout key={i} icon={WarningIcon} tone="peach" className="my-5">
                <Rich text={b.text} />
              </Callout>
            );
          case "cmds":
            return (
              <p key={i} className="my-4 flex flex-wrap gap-2">
                {b.names.map((n) => (
                  <Link key={n} to={`/commands?c=${encodeURIComponent(n)}`} className="inline-flex min-h-10 items-center rounded-full border-[2.5px] border-line bg-paper px-3.5 font-mono text-[0.9rem] font-medium text-ink no-underline shadow-[0_2px_0_var(--line)] transition-transform duration-150 ease-boing hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-none">
                    {prefix}
                    {n}
                  </Link>
                ))}
              </p>
            );
          case "code":
            return (
              <pre key={i} className="my-5 overflow-x-auto rounded-2xl border-[3px] border-line bg-paper-2 p-4 font-mono text-[0.92rem]">
                {b.text}
              </pre>
            );
          case "table":
            return (
              <div key={i} className="scrollbar-none my-6 overflow-x-auto rounded-[22px] border-[3px] border-line bg-paper shadow-[0_4px_0_var(--line)]">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="bg-paper-2">
                      {b.head.map((hd) => (
                        <th key={hd} scope="col" className="label px-3 py-3 align-bottom font-extrabold sm:px-4">
                          {hd}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.rows.map((r, n) => (
                      <tr key={n} className="border-t-[3px] border-dotted border-line/20">
                        {r.map((c, k) => (
                          <td key={k} className={k === 0 ? "px-3 py-3 align-top text-[0.96rem] font-extrabold sm:px-4 sm:text-[0.98rem]" : "px-3 py-3 align-top text-[0.96rem] font-medium text-ink-soft sm:px-4 sm:text-[0.98rem]"}>
                            <Rich text={c} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
        }
      })}
    </div>
  );
}
