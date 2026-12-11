import { DOC_META, type DocMeta } from "@/docs/index";
import { DOC_BODY, type Block } from "@/docs/content";

export interface DocHit {
  doc: DocMeta;
  /** a short stretch of the article around the match, or null when only the title or summary matched */
  snippet: string | null;
  score: number;
}

interface Piece {
  text: string;
  lower: string;
  heading: boolean;
}

/** inline markers (`code`, **bold**, *italic*) are for the screen; search reads the words */
const plain = (s: string): string => s.replace(/`([^`]+)`/g, "$1").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\*([^*]+)\*/g, "$1");

/** every sentence-sized piece of an article, in reading order */
function piecesOf(blocks: readonly Block[]): Piece[] {
  const out: Piece[] = [];
  const add = (text: string, heading = false) => out.push({ text, lower: text.toLowerCase(), heading });
  for (const b of blocks) {
    switch (b.t) {
      case "p":
      case "tip":
      case "warn":
        add(plain(b.text));
        break;
      case "h":
        add(plain(b.text), true);
        break;
      case "list":
        b.items.forEach((it) => add(plain(it)));
        break;
      case "steps":
        b.items.forEach((s) => add(`${plain(s.title)}. ${plain(s.text)}`));
        break;
      case "table":
        b.rows.forEach((r) => add(r.map(plain).join(", ")));
        break;
      case "cmds":
        add(b.names.join(", "));
        break;
      case "code":
        break;
    }
  }
  return out;
}

const cache = new Map<string, Piece[]>();
function load(slug: string): Piece[] {
  let hit = cache.get(slug);
  if (!hit) {
    hit = piecesOf(DOC_BODY[slug] ?? []);
    cache.set(slug, hit);
  }
  return hit;
}

/** the words of a search, lowercased. "+" stays so that "pup+" can be found. */
export const tokensOf = (q: string): string[] => q.toLowerCase().split(/[^a-z0-9+]+/).filter(Boolean);

/** a window of about 140 characters around a match, cut on word edges */
function around(text: string, at: number): string {
  if (text.length <= 150) return text;
  const from = Math.max(0, at - 55);
  let start = from;
  if (from > 0) {
    const sp = text.indexOf(" ", from);
    start = sp === -1 ? from : sp + 1;
  }
  let end = Math.min(text.length, start + 140);
  if (end < text.length) {
    const sp = text.lastIndexOf(" ", end);
    if (sp > start) end = sp;
  }
  return `${start > 0 ? "..." : ""}${text.slice(start, end).trim()}${end < text.length ? "..." : ""}`;
}

/**
 * Guides that contain every word typed, best first: a title match beats a heading, which beats
 * the summary, which beats a line in the body. Each hit carries the line that matched best.
 */
export function searchDocs(q: string): DocHit[] {
  const tokens = tokensOf(q);
  if (!tokens.length) return [];
  const hits: DocHit[] = [];

  for (const doc of DOC_META) {
    const title = doc.title.toLowerCase();
    const summary = doc.summary.toLowerCase();
    const pieces = load(doc.slug);
    let score = 0;
    let ok = true;

    for (const t of tokens) {
      const inTitle = title.includes(t);
      const inSummary = summary.includes(t);
      const inHeading = pieces.some((p) => p.heading && p.lower.includes(t));
      const inBody = pieces.some((p) => !p.heading && p.lower.includes(t));
      if (!inTitle && !inSummary && !inHeading && !inBody) {
        ok = false;
        break;
      }
      score += (inTitle ? 100 : 0) + (inHeading ? 30 : 0) + (inSummary ? 20 : 0) + (inBody ? 5 : 0);
    }
    if (!ok) continue;

    // show the line that holds the most of what was typed
    let best: { piece: Piece; count: number } | null = null;
    for (const piece of pieces) {
      if (piece.heading) continue;
      const count = tokens.filter((t) => piece.lower.includes(t)).length;
      if (count > 0 && (!best || count > best.count)) best = { piece, count };
    }
    const snippet = best ? around(best.piece.text, Math.max(0, best.piece.lower.indexOf(tokens.find((t) => best?.piece.lower.includes(t)) ?? ""))) : null;
    hits.push({ doc, snippet, score });
  }

  return hits.sort((a, b) => b.score - a.score || DOC_META.indexOf(a.doc) - DOC_META.indexOf(b.doc));
}

/** split text into runs and mark the ones that match a typed word, so a result can highlight them */
export function marked(text: string, tokens: readonly string[]): { text: string; hit: boolean }[] {
  const real = tokens.filter((t) => t.length > 1);
  if (!real.length) return [{ text, hit: false }];
  const re = new RegExp(`(${real.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
  // splitting on a capture group puts every match at an odd index
  return text
    .split(re)
    .map((s, i) => ({ text: s, hit: i % 2 === 1 }))
    .filter((s) => s.text.length > 0);
}
