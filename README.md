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

## Going live (each step needs Eldar's yes)
1. **Supabase:** create project `boogoo` (free). In the SQL Editor run `schema.sql`, then `seed.sql` (nothing highlighted). Check with `select count(*) from public.polls;`.
2. **Auth settings:** Site URL `https://boogoo.media`. Redirect URLs `https://boogoo.media/auth/callback` and `http://localhost:5173/auth/callback`.
   **Email template** (Magic Link / OTP): include `{{ .Token }}` so people get a 6-digit code. Supabase's built-in mailer is for testing only (a few emails per hour), so set up custom SMTP (e.g. Resend) before launch.
3. **Google:** Google Cloud Console → APIs & Services → Credentials → OAuth client (Web). Authorized redirect URI: `https://<ref>.supabase.co/auth/v1/callback`. Paste the client ID and secret into Supabase → Auth → Providers → Google.
4. **Owner:** sign in once, then run the `owner` snippet at the bottom of `schema.sql` with your email.
5. **.env.local:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (see `.env.example`). Use the publishable key only, never the secret one.
6. **Hosting:** Cloudflare Pages, build `npm run build`, output `dist`, same env vars. `_headers` and `_redirects` are in `public/`.
7. **Domain:** add `boogoo.media` to the Pages project, then test on the iPhone: Add to Home Screen → sign in with Google → vote.
8. **Apple (later):** Apple Developer account → Services ID + key → Supabase Apple provider → `VITE_APPLE_SIGN_IN=on`.
