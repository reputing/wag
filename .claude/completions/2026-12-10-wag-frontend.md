# wag.moe frontend, shipped 2026-12-10

The frontend for wag, an all-purpose Discord bot, built and live at https://wag.moe. The bot itself is not built yet.

## What was built

- Front page: a type-only hero (giant cherry "wag" that wags, hops when pressed and comes apart as you scroll), a pinned
  scroll-frame playground with a sample chat, the toy box (14 modules), a walkies trail, the two plans, the faq, and a
  footer with a huge cropped wordmark.
- Navigation: a translucent vertical glass rail with pop-out flyouts (desktop), a floating dock (phone), a command
  palette on `/` or ctrl+k, and a paw on a string that follows the scroll and takes you back to the top.
- Pages: commands explorer (160 commands, search, module rail, detail pane, copy), premium, status, terms, privacy, 404.
- Motion everywhere: Lenis smooth scroll, scroll-linked drift and parallax, velocity-tilting cards, spring entrances.
  All of it stops under prefers-reduced-motion and the "wiggles off" setting.
- Day and night themes, both checked for contrast.
- The Worker (`worker/index.ts`): `/api/health`, `/api/config`, `/api/status`, a stub `/api/checkout`, `/invite`, `/support`.

## Decisions worth knowing

- No drawn mascot or objects. The hanging dog tag, the collar band, the glossy coin, the pink strap, the bead chain and
  the tennis ball were each rejected, so the hero is type only. Art slots exist in `src/assets/mascot/`.
- "type check" was read as both a typography overhaul (Mochiy Pop P One, Zen Maru Gothic, DM Mono for typed commands)
  and the TypeScript check.
- wag has its own Discord app. Nothing from the sandbox's other Discord or Stripe credentials is used or stored.
  The invite stays empty until `DISCORD_CLIENT_ID` in `wrangler.jsonc` is set.
- Prices are empty and checkout answers 501 on purpose. The Premium page handles that cleanly.
- Cloudflare's Web Analytics beacon is injected into pages by the zone by default. Its two hosts are allowed in the CSP
  so the browser does not log an error on each visit, and the privacy draft says so.

## Checks run

- `npm run build`: check:copy, typecheck (app, worker, vite config, all strict) and vite build, all passing.
- Worker API tested locally with `wrangler dev` and again on workers.dev and wag.moe: health, config, status, checkout
  (GET 405, POST 501), 404 json, `/invite` and `/support` redirects.
- Browser audit on every route, 1440 and 390, day and night: axe (wcag 2 a and aa, 2.1, 2.2, best practice), console,
  CSP violations, failed requests, horizontal overflow, dashes and filler copy in the rendered DOM. Clean after fixes.
- Overflow sweep at 320, 360, 414, 600, 768, 820, 1024, 1180, 1280, 1536 and 1920: 88 page loads, none overflow.
- 24 functional checks: hero hop and scroll split, redirects and toast, premium stub and real POST path, commands search,
  toggle, keyboard, deep link, copy, noindex on 404, skip link and focus ring, Lenis with the palette dialog open.
- Live check of https://wag.moe in a real browser: 7 routes, no console errors, no CSP violations, no failed requests.
- Layout shift: 0 on load for the front page; the scripted chat swap in the pinned playground adds about 0.09 while scrolling fast.

## What changed in the Cloudflare account

- Created the Worker `wag` (static assets plus `worker/index.ts`), with its workers.dev address on.
- Attached `wag.moe` and `www.wag.moe` as Custom Domains, which created two proxied AAAA records in the wag.moe zone.
- Zone settings: Always Use HTTPS off to on, minimum TLS version 1.0 to 1.2.
- Added one redirect rule (ruleset phase `http_request_dynamic_redirect`): www.wag.moe to wag.moe, 301, path and query kept.
- Nothing else was touched. The other Workers on the account were left alone.

## Still open for the owner

- The mascot art (slots: hero, logo, peek, sleep).
- wag's own Discord application id, and a support server invite, to turn every "fetch wag" button live.
- The bot, and the real command behaviour. `src/data/commands.ts` is draft product copy.
- Stripe: the secret key, the prices, and the `/api/checkout` branch.
- Terms and privacy are plain-language drafts and need a real review before launch.
- Analytics: keep Cloudflare's beacon or switch Web Analytics off for the zone (and drop the CSP hosts if so).
