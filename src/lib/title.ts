import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { site } from "@/lib/site";

/** every tag a page may rewrite, with the value the HTML shell shipped for the front page */
const TAGS = {
  canonical: 'link[rel="canonical"]',
  ogUrl: 'meta[property="og:url"]',
  ogTitle: 'meta[property="og:title"]',
  twTitle: 'meta[name="twitter:title"]',
  description: 'meta[name="description"]',
  ogDescription: 'meta[property="og:description"]',
  twDescription: 'meta[name="twitter:description"]',
} as const;

type TagName = keyof typeof TAGS;

const shell = new Map<TagName, string>();

function put(name: TagName, value: string | undefined): void {
  const el = document.head.querySelector(TAGS[name]);
  if (!el) return;
  const attr = el.tagName === "LINK" ? "href" : "content";
  // remember what the shell said the first time, so the front page can get it back
  if (!shell.has(name)) shell.set(name, el.getAttribute(attr) ?? "");
  el.setAttribute(attr, value ?? shell.get(name) ?? "");
}

/**
 * Sets what a tab, a search result and a link preview show for the current page: the title
 * ("commands | pup", or the brand line on the front page), the canonical address and the
 * description. The HTML shell is the same file for every route and describes the front page,
 * so without this /commands would claim to be a copy of /.
 */
export function useTitle(title?: string, opts: { noindex?: boolean; description?: string } = {}): void {
  const { noindex = false, description } = opts;
  const { pathname } = useLocation();

  useEffect(() => {
    const full = title ? `${title} | ${site.name}` : `${site.name} | ${site.tagline}`;
    document.title = full;
    put("ogTitle", full);
    put("twTitle", full);
    for (const name of ["description", "ogDescription", "twDescription"] as const) put(name, description);

    // a page that asks not to be indexed has no business naming itself the canonical address
    const clean = pathname.replace(/\/+$/, "") || "/";
    put("canonical", noindex ? undefined : `${site.url}${clean === "/" ? "/" : clean}`);
    put("ogUrl", noindex ? undefined : `${site.url}${clean === "/" ? "/" : clean}`);
  }, [title, description, noindex, pathname]);

  // The edge answers every unknown path with the app shell (status 200) so the router
  // can draw the 404 itself. Search engines would call that a soft 404, so the page
  // says "do not index" for as long as it is on screen.
  useEffect(() => {
    if (!noindex) return;
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, [noindex]);
}
