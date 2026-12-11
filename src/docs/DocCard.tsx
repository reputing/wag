import { Link } from "react-router-dom";
import { ArrowRightIcon } from "@phosphor-icons/react";
import { Glyph } from "@/components/ui/Glyph";
import type { DocMeta } from "@/docs/index";
import { marked } from "@/docs/search";

// each guide leans its own way, like a sticker put on by hand
const TILT = [-3, 2, -2, 3, -1.5, 2.5, -2.5, 1.5, -3, 2, -1, 3];

/** a guide as a card: what it is, and the line it was found by when it came out of a search */
export function DocCard({ doc, index, snippet, tokens }: { doc: DocMeta; index: number; snippet?: string | null; tokens?: readonly string[] }) {
  return (
    <Link
      to={`/docs/${doc.slug}`}
      className="sticker group flex h-full flex-col gap-3 p-5 text-ink no-underline transition-[transform,box-shadow] duration-200 ease-boing hover:-translate-y-1 hover:shadow-[0_10px_0_var(--line)] active:translate-y-1 active:shadow-[0_2px_0_var(--line)]"
    >
      <Glyph icon={doc.icon} tint={doc.tint} size={52} tilt={TILT[index % TILT.length] ?? -2} weight="fill" />
      <h3 className="m-0 font-display text-[1.45rem] leading-tight">{doc.title}</h3>
      <p className="m-0 text-[1.02rem] font-medium leading-snug text-ink-soft">{doc.summary}</p>
      {snippet && (
        <p className="m-0 rounded-2xl border-[2.5px] border-dotted border-line/40 bg-paper-2 px-3.5 py-2.5 text-[0.95rem] leading-snug">
          {marked(snippet, tokens ?? []).map((m, i) =>
            m.hit ? (
              <mark key={i} className="rounded-md bg-sun px-0.5 text-on-accent">
                {m.text}
              </mark>
            ) : (
              <span key={i}>{m.text}</span>
            ),
          )}
        </p>
      )}
      <span className="mt-auto inline-flex items-center gap-1.5 pt-1 font-extrabold">
        read it
        <ArrowRightIcon size={18} weight="bold" className="transition-transform duration-200 ease-boing group-hover:translate-x-1" />
      </span>
    </Link>
  );
}
