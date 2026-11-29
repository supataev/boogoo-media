# boogoo.media

An installable web app (PWA) that works like a small "OS" for community widgets. The plan and the decisions behind it are in [PLAN.md](PLAN.md).

## Run locally
```bash
npm install
npm run dev        # http://localhost:5173 (demo mode: no backend needed)
npm run build      # type-check + production build into dist/
```
Without `.env.local`, the app runs in **demo mode**: sign-in and votes are kept in this browser only, with the same rules as the database. On the demo sign-in screen, the email code is shown on screen.

## Layout
```
src/shell/          launcher, top bar, sign-in and account sheets, widget hosts, install hint
src/widgets/        one folder per widget + index.ts (the list)
src/lib/backend/    Backend interface: supabase.ts (real) and demo.ts (in-browser)
supabase/           schema.sql (tables, RLS, functions), seed.sql, test/run.sh (rule tests on local Postgres)
public/apps/        frame widgets (static pages), e.g. mandelbrot/ (copied, never edited)
scripts/            sync-explorer.mjs
```

## Add a widget
1. Create `src/widgets/<id>/manifest.ts` (see `src/widgets/types.ts`).
   - `kind: 'native'` + `load: () => import('./Widget')` for a Preact screen inside the shell (route `/w/<id>/…`).
   - `kind: 'frame'` + `src: '/apps/<id>/index.html'` for a self-contained page; the shell adds a draggable Home button.
   - Optional `card` for a live card on the home screen.
2. Add it to the list in `src/widgets/index.ts`.

## Mandelbrot explorer
Copied byte for byte from `supataev/fractol`, branch `explorer`:
```bash
node scripts/sync-explorer.mjs            # or: node scripts/sync-explorer.mjs /path/to/fractol
```
It writes `public/apps/mandelbrot/VERSION.txt` with the commit and checksum. Another session develops the explorer, so never edit the copy here.

## Database rules
```bash
supabase/test/run.sh     # needs brew postgresql@17; runs 35 checks (votes, results, roles)
```

## Supabase project
Project `boogoo` (ref `zsltcfkadveysjqcenpu`, region eu-central-1 Frankfurt, FABAO org, free plan). Created 2026-11-29. Live schema = `supabase/schema.sql` + sample polls from `seed.sql`. Helper functions live in the `private` schema, which the API does not expose. The app reads `VITE_SUPABASE_*` from `.env.local` (gitignored). Delete that file to go back to demo mode.

## Still to do in the Supabase dashboard (Eldar)
1. **Authentication → URL Configuration:** Site URL `http://localhost:5173` for now (later `https://boogoo.media`). Redirect URLs: `http://localhost:5173/auth/callback`, later also `https://boogoo.media/auth/callback`.
2. **Email codes (later, with the domain):** Supabase only lets you edit email templates after custom SMTP is set up. Plan: Resend (free tier) + DNS records on boogoo.media (needs Eldar's yes). Then put `{{ .Token }}` in the **Magic Link** and **Confirm signup** templates and set `VITE_EMAIL_CODES=on`. Until then the app offers Google only: the built-in mailer sends a link, and on iPhone that opens Safari instead of the home-screen app.
3. **Google:** Google Cloud Console → APIs & Services → OAuth consent screen (External, app name BooGoo), then Credentials → Create OAuth client → Web application. Authorized JavaScript origins: `http://localhost:5173` (later `https://boogoo.media`). Authorized redirect URI: `https://zsltcfkadveysjqcenpu.supabase.co/auth/v1/callback`. Paste the client ID and secret into Supabase → Authentication → Providers → Google, and turn it on.
4. **Owner:** after your first sign-in, run in the SQL Editor (nothing highlighted):
   ```sql
   insert into public.user_roles (user_id, role)
   select id, 'owner' from auth.users where email = 'YOUR-EMAIL'
   on conflict (user_id) do update set role = 'owner';
   ```
   Check it: `select u.email, r.role from public.user_roles r join auth.users u on u.id = r.user_id;`

## Going live (each step needs Eldar's yes)
1. **Hosting:** Cloudflare Pages, build `npm run build`, output `dist`, env vars as in `.env.local`. `_headers` and `_redirects` are in `public/`.
2. **Domain:** add `boogoo.media` to the Pages project, add it to the Supabase and Google URLs above, then test on the iPhone: Add to Home Screen → sign in with Google → vote.
3. **Email:** custom SMTP for sign-in codes.
4. **Apple (later):** Apple Developer account → Services ID + key → Supabase Apple provider → `VITE_APPLE_SIGN_IN=on`.
