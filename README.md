# boogoo.media

BOOGOO MEDIA PLATFORM: an installable web app (PWA) for Kyrgyzstan in Kyrgyz, Russian and English. **Start with `CLAUDE.md`, then `docs/STATE.md`.**

## Run
```bash
npm install
npm run dev                          # http://localhost:5173 (uses .env.local → live Supabase; without it, demo mode)
npm run build && npm run preview:cf  # production build under Cloudflare's server, :8788
supabase/test/run.sh                 # database rules: all migrations + seed on local Postgres 17, attack tests
node scripts/brand.mjs               # regenerate every brand asset
```
Deploy: push to `main`; Cloudflare builds and serves it at https://boogoo.media. Release check: `docs/../DEPLOY.md`.

## Layout
```
src/shell/          dial, spaces (Home, Tools, Sky, Me), search, sign-in, widget hosts, toasts
src/widgets/        built-in widgets + registry loader + update announcements
src/lib/            backend (Supabase / demo), bus + bridge (widget contract), track (analytics), i18n, router
src/brand/          generated brand paths + mark/wordmark components
supabase/           migrations (matches live), seed, rule tests
templates/widget/   starting point for an independent widget site
docs/               STATE, DECISIONS, reviews, widget contract, brand, handoff (PRD, SDK contract)
scripts/brand.mjs   builds all brand assets from the brand sheet's construction specs
```

## Widgets
Built-in: `src/widgets/<id>/manifest.ts` + a row in the `widgets` table. Independent: copy `templates/widget/` into its own repo, deploy as a Cloudflare Worker on `<id>.boogoo.media`, add a row. Contract: `docs/widget-contract.md`.
