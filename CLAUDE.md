# wag.moe, for an agent working in this repo

The website for pup, an all-purpose Discord bot. Vite 8, React 19, TypeScript strict, Tailwind v4,
framer-motion, Lenis, Radix, cmdk, and one Cloudflare Worker. `README.md` has the map and the commands.

## Verification

```bash
npm run typecheck    # app, worker and vite config
npm run build        # check:copy + typecheck + vite build
```

There is no test suite. Do not invent `npm test`. Say which checks you ran. For anything visual, look at it:
Playwright and Chromium are installed in the sandbox, so screenshot day and night at 1440 and 390 and read them
before you say it is done. Batch the checks at the end of a piece of work instead of looping on them.

## Rules the owner gave, each one out loud

- **No em dashes, en dashes or look-alikes.** `npm run check:copy` enforces it across the repo.
- **Copy is lowercase, short and warm.** Buttons say what they do. No filler and no disclaimers: a
  "not affiliated with discord" line was rejected as pointless. Samples are labelled "sample", never passed off as real.
- **No drawn objects.** A hanging dog tag, a collar band, a glossy coin, a pink strap and a bead chain were each
  called ugly and AI. The owner will supply art later (`src/assets/mascot/`). Type, colour, motion and layout
  carry the design. Do not draw a puppy or props, and do not bring any of those back.
- **The whole page moves**, and something follows you as you scroll (`ScrollPaw`). The playground is a pinned
  scroll sequence. Every animation must stop under `prefers-reduced-motion` and the "wiggles off" preference
  (`[data-motion="off"]`).
- **Not generic SaaS.** Hard offset shadows, ink outlines, scalloped section edges, jelly buttons. Glass is only for
  frames (the rail, the dock, pop-ups), never for body content.
- 44px touch targets. No spinning gradient borders. No empty space for its own sake.
- **pup has its own Discord app.** The sandbox environment may hold `DISCORD_*` and `STRIPE_*` values that belong
  to a different project. Never use or print them. The invite stays empty until pup's own application id is set.

## Things that cost time

1. The base layer has `img, svg { max-width: 100% }`. An absolutely placed svg inside a zero-width parent collapses to nothing. Give it `max-w-none`.
2. Big outlined type uses `inkRing()` (`src/lib/outline.ts`) as a text-shadow. `-webkit-text-stroke` joins with a spiky miter and `stroke-linejoin` does nothing on HTML text.
3. framer-motion adds `tabindex="0"` to anything with `whileTap`. On decoration that is `aria-hidden`, pass `tabIndex={-1}` or axe fails it.
4. Use `overflow-x: clip`, never `hidden`, on ancestors of the pinned playground. `hidden` makes a scroll container and breaks `position: sticky`.
5. A single column phone grid must be `grid-cols-[minmax(0,1fr)]`. Otherwise one wide child props the track open past the screen.
6. Night theme: `--paper` and `--cream` go dark at night, so they are not "cream". Words on `--t-*` tint fills use `text-ink`. Words on bright fills (cherry, sun) use `text-on-accent`. Check contrast in both themes (axe finds it).
7. `wrangler dev` serves a snapshot of `dist/`. After `vite build`, restart it, or the new hashed files fall through to `index.html` and the page loads unstyled.
8. Fonts are preloaded by a plugin in `vite.config.ts` that matches the file names. A new font file needs its name added to that pattern, or the page reflows when it lands.
9. The CSP in `public/_headers` is strict (`script-src 'self'`). No inline scripts and no third party hosts without changing it on purpose. The one exception is Cloudflare's own Web Analytics beacon, which the zone injects into every page; its two hosts are allowed so the browser does not log an error on each visit.
10. Unknown paths get the app shell with status 200 (single page app fallback). `NotFound` sets `noindex`, and every page sets its own canonical through `useTitle`.
11. Lenis intercepts the wheel. The config allows nested scrolling and stands down while a Radix dialog has locked the page (`data-scroll-locked`). Keep both if you touch `src/lib/scroll.ts`.
12. `ScrollPaw` moves with transforms. Do not go back to `top`/`left`, which forces layout on every scroll frame.
13. Scrollbars are styled in `src/index.css`: a sticker bar for the page, a thin soft one for everything else, and a `scrollbar-color` path for Firefox only (Chromium ignores `::-webkit-scrollbar` once `scrollbar-color` is set, hence the `@supports` split). The page bar is read from `body`, not `html`, because `body { overflow-x: clip }` is what reaches the viewport. Playwright hides scrollbars unless you launch with `ignoreDefaultArgs: ['--hide-scrollbars']`, so you will not see them in a normal screenshot.
14. Short windows have two named height tiers, `short:` (700px) and `tiny:` (620px), registered in `index.css` with `tiny` last so it wins. The rail, dock and hero use them. A raw `[@media(max-height:...)]` variant sorts unpredictably against another one.
15. The hero is `100svh` minus a strip, and its wordmark is capped by window height (`min(26vw, 34svh)`), so it fills the first screen on a 1440p monitor and still fits a 560px window.
16. `ScrollManager` (in `Layout.tsx`) owns scroll position: new pages start at the top and take focus on `main`, back and forward restore where each entry was left, and the browser's own restoring is switched off. With Lenis on, leaving that to the browser made Back snap to the top and then glide down.
17. Inputs are at least 16px on a phone or iOS zooms the page in when they take focus. The focus ring is `--ring`, which is the ink colour, not blue.
18. **The dashboard is an app outside the front page layout** (`src/dash/`, mounted at `dashboard/*` in `App.tsx`). It has
    its own frame, no rail, no Lenis, and its own `noindex` title. Everything in it runs on **sample data** from
    `src/dash/sample.ts` and saves to `localStorage`. Say "sample" or "preview" wherever a number is made up, and never
    present it as real. Pages are described as data in `src/dash/schema.ts`; add a field there, not a new page.
19. **Calm mode is `useCalm()`** (`src/lib/prefs.tsx`): the system's reduced motion setting or wiggles off. Framer's own
    `useReducedMotion()` only reads the system setting, so scroll drift, entrances and springs must use `useCalm()`.
20. **The rail has its own height tiers** (`rail-snug` 800px, `rail-tight` 705px, `rail-squeezed` 636px, registered in
    `index.css`), because it has eleven rows. `short` and `tiny` still belong to the hero and the dock. Measure that the
    rail fits (`scrollHeight <= clientHeight`) at heights from 560 to 1400 when a row is added.
21. **Docs text is split on purpose.** `src/docs/index.ts` is only the list and is safe for the palette and the rail flyout.
    `content.ts` holds the article text and may only be imported by the lazy docs routes. `Blocks.tsx` draws it.
22. **Hash links respect `scroll-margin-top`.** `ScrollManager` reads it, so headings use `scroll-mt-*` and a `Link` with a hash.
23. **Do not put `Reveal` on a `display: contents` element.** It has no box, so `whileInView` never fires and it stays invisible.
24. **A dock tab for pages that live in the "more" sheet** lights up from the `IN_MORE` pattern in `Dock.tsx`. Add new
    sheet pages to it, and to `MORE` in `nav.ts` (which feeds the sheet, the footer and the palette).

## Cloudflare

Workers Static Assets plus one Worker (`worker/index.ts`), configured in `wrangler.jsonc`. The Worker only runs for
`/api/*`, `/invite` and `/support`. Secrets go in with `wrangler secret put`, never in the repo. The account also
holds other projects' Workers: deploy only the worker named `wag` (the bot is called pup, but the Worker kept its first name,
see the comment in `wrangler.jsonc`), and never touch the rest.

## Where to look

| need | go to |
| --- | --- |
| colours, fonts, wordmark, buttons, stickers | `src/index.css` |
| the command catalogue, plans, faq | `src/data/` |
| the rail, dock, palette, sky, footer | `src/components/shell/` |
| front page sections | `src/components/home/` |
| page title, canonical, noindex | `src/lib/title.ts` |
| runtime config from the Worker | `src/lib/config.tsx` |
| the dashboard (sample data, schema, form kit, shell) | `src/dash/` |
| guides, their text and search | `src/docs/` |
| what shipped and what is next | `src/data/changelog.ts` |
