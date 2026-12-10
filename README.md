# wag

The website for **wag**, an all-purpose Discord bot, live at [wag.moe](https://wag.moe).
This repo is the frontend and a very small Cloudflare Worker. The bot itself is not in here yet.

## Run it

```bash
npm install
npm run dev
```

`npm run dev` is plain Vite on port 5173. It does not serve `/api/*`, so the status page will say
"not answering" there. To test the real thing (assets, headers and the Worker together):

```bash
npm run cf:dev
```

## Checks

```bash
npm run typecheck
npm run check:copy
npm run build
```

`typecheck` runs the app, the Worker and the Vite config, all with strict TypeScript.
`check:copy` fails on any em dash, en dash or look-alike anywhere in the repo, because wag never uses them.
`build` runs both and then builds the site into `dist/`.

There is no test suite. Verification is the typecheck, the build and looking at it in a browser
(day and night, 1440px and 390px).

## What is where

| path | what |
| --- | --- |
| `src/routes/` | the pages: Home, Commands, Premium, Status, Legal (terms and privacy), NotFound |
| `src/components/home/` | the sections of the front page: hero, playground, toy box, walkies, treats, faq |
| `src/components/shell/` | the translucent rail, the phone dock, the command palette, the sky, the footer, the scroll paw |
| `src/components/ui/` | small pieces: buttons, glyph tiles, accordion, reveal, page heads |
| `src/data/` | the command catalogue (14 toys, 160 commands), plans, faq, chat demos. Draft product copy, edit freely |
| `src/index.css` | design tokens for day and night, the sticker, jelly button and wordmark styles |
| `worker/index.ts` | the only server code (see below) |
| `public/_headers` | security headers and the CSP, applied by Cloudflare to the static files |

## The Worker

Static files are answered by Cloudflare without running any code. The Worker only wakes up for
`/api/*`, `/invite` and `/support` (`run_worker_first` in `wrangler.jsonc`).

| route | does |
| --- | --- |
| `GET /api/health` | `{ ok: true }` |
| `GET /api/config` | `{ invite, support, prefix, checkout }`, which the site reads on load |
| `GET /api/status` | `{ site, bot, at }`, which the status page shows |
| `POST /api/checkout` | answers 501 `checkout_not_ready` until Stripe is wired up |
| `GET /invite`, `GET /support` | 302 to Discord, or home with a note while there is no bot or server yet |

## Turning on the invite

The site is live and says "soon" wherever the bot would be added. When the bot exists:

1. Create wag's own application at the Discord developer portal. Do not reuse another bot's.
2. Put its application id in `wrangler.jsonc` as `DISCORD_CLIENT_ID` and run `npm run deploy`.
   Every "fetch wag" button on the site becomes the real invite. No rebuild of the pages is needed
   for later changes either, since the site reads `/api/config` at runtime.
3. Do the same with `SUPPORT_INVITE` for a `discord.gg` link.

`DISCORD_PERMISSIONS` is `8` (Administrator) for now. Swap in an exact permission integer once the bot's needs are final.
Keep variables in `wrangler.jsonc`: a deploy replaces whatever was typed into the dashboard.

## Premium and Stripe

Prices are left empty on purpose (`src/data/plans.ts`). With no prices the pricing page shows
"price lands at launch" and the monthly and yearly switch stays hidden. To wire checkout later:

1. `npx wrangler secret put STRIPE_SECRET_KEY`
2. Fill in the prices in `src/data/plans.ts`.
3. In `worker/index.ts`, make the `POST /api/checkout` branch create a Checkout Session and return `{ url }`,
   and return `checkout: true` from `/api/config`. The Premium page already handles both answers.

## Mascot art

There is no drawn mascot in the code. Drop art into `src/assets/mascot/` and the site picks it up on the
next build, no code changes. See `src/assets/mascot/README.md` for the slots.

## Deploy

```bash
npm run deploy
```

This builds, then runs `wrangler deploy`. It needs `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`
in the environment, or `npx wrangler login`. `wrangler.jsonc` attaches `wag.moe` and `www.wag.moe` as
Custom Domains, so Cloudflare creates the DNS records and certificates itself. The wag.moe zone has to be on the same account.

Fonts are self-hosted and preloaded. The CSP in `public/_headers` only allows the site's own origin, plus the two
hosts of Cloudflare's own Web Analytics beacon, which the zone injects into every page by default. Check the CSP
before adding anything external.
