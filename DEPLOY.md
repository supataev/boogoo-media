# Deploy runbook: boogoo.media

**2026-12-11: Instagram OAuth redirect** at `https://boogoo.media/instagram/callback` (Worker route on `boogoo`). `/auth/callback` is still Supabase Google sign-in. The page confirms a code immediately; token exchange stays off until the two Worker secrets below are set. Live only after this commit is on `main` (a push to `main` deploys production).

**2026-12-03 (late): brand v2 live** (c4fb152): mark, wordmark, Night/Bugu Blue/Signal palette, icons, splash, link card, tokens.css. Widget bus + bridge v2 live (191dca7). Release check passed: update notice, Question of the day, Mandelbrot (manifest 1.0.0 read; frame with ?lang; Home button).

**2026-12-03: shell v2 live** (26f942e): tunduk dial, yurt home, people sky (sample data), profile card, ky/ru/en, widget bridge v1. Release check passed for every widget: update notice → Reload; Question of the day (ky texts, past list); Mandelbrot framed from mandelbrot.boogoo.media/?lang=ky with the Home button; 3D sky; no console errors. Branch preview builds still fail at Cloudflare (reason only in the dashboard).

Status 2026-11-30: **live at https://boogoo.media**; Google sign-in from the iPhone home-screen app works there. Supabase Site URL = https://boogoo.media. The workers.dev address was switched off by Cloudflare when the custom domains were added. First live at https://boogoo.nomad-web.workers.dev (Cloudflare Worker `boogoo`, account subdomain `nomad-web`, auto-deploys from `main`). **The iPhone home-screen test passed on 2026-11-30**: full screen, Google sign-in inside the home-screen app, voting. **boogoo.media connected 2026-11-30**: DNS moved to Cloudflare (nameservers brad/monika), and custom domains are set in `wrangler.jsonc` `routes` (Cloudflare creates the DNS records and certificates when it deploys). Email records were kept (see `docs/dns-backup-2026-11-30.md`). Always Use HTTPS is on, and a redirect rule sends www → root (query string kept); verified 2026-11-30.

Earlier: The production build was tested locally with Cloudflare's own server (`npm run build && npm run preview:cf`, port 8788): routes, the `/mandelbrot` redirect, headers, caching, the service worker, the manifest, and the explorer frame (byte-identical copy). Nothing is online yet.

Every step marked **[yes]** needs Eldar's explicit go-ahead. Steps marked **[Eldar]** are done by Eldar (accounts, passwords, secrets).

## Current state of the domain (checked 2026-11-29)
- Registrar and DNS: **Namecheap** (`dns1/dns2.registrar-servers.com`).
- `boogoo.media` → Namecheap parking (162.255.119.178); `www` → parking page.
- **Email is live on the domain (Namecheap Private Email). These records must survive any DNS change:**
  - MX `mx1.privateemail.com`, `mx2.privateemail.com` (priority 10)
  - TXT `v=spf1 include:spf.privateemail.com ~all`
  - CNAME `mail`, `autodiscover`, `autoconfig` → `privateemail.com`
  - SRV `_autodiscover._tcp` → `0 0 443 privateemail.com`
  - TXT `google-site-verification=…` (two values)
  - Possibly DKIM `default._domainkey` and `_dmarc` (the lookup timed out, so copy them from Namecheap's Advanced DNS page)

## Step 1: GitHub repo [yes]
Private repo `supataev/boogoo-media`, then push `main`. (`gh` is signed in as supataev.)
```bash
cd ~/Websites/boogoo-media && gh repo create supataev/boogoo-media --private --source . --push
```

## Step 2: Cloudflare Workers project [Eldar] + [yes]
Cloudflare now creates new sites as **Workers with static assets** (same free CDN as Pages). The repo has everything the build needs:
- `wrangler.jsonc`: name `boogoo`, serve `dist/`, single-page-app fallback, `/dir/index.html` → `/dir/`
- `.node-version`: 22
- `.env.production`: the Supabase URL and **publishable** key (public by design), so no build variables are needed

In the dashboard: Workers & Pages → Create → Import a repository → `supataev/boogoo-media`, then:
- Project name `boogoo` (must match `name` in `wrangler.jsonc`)
- Build command `npm run build`
- Deploy command `npx wrangler deploy` (default)
- Deploy. The address is `https://boogoo.nomad-web.workers.dev`. Every push to `main` redeploys.

Test the same setup locally: `npm run build && npm run preview:cf` (http://localhost:8788).

## Step 3: Let the test address sign in [Eldar]
- Supabase → Authentication → URL Configuration → Redirect URLs: add `https://boogoo.nomad-web.workers.dev/auth/callback`.
- Google Cloud → Clients → BooGoo web → Authorized JavaScript origins: add `https://boogoo.nomad-web.workers.dev`.

## Step 4: iPhone test on the workers.dev address (before touching DNS)
Safari → `https://boogoo.nomad-web.workers.dev` → Share → Add to Home Screen → open it from the icon. Then check:
- [ ] It opens full screen, with no Safari bars
- [ ] Sign in with Google: the Google page opens inside the app, and you return signed in **inside the home-screen app**
- [ ] Vote, then the results chart appears; close and reopen the app: still signed in
- [ ] Mandelbrot opens full screen; the Home button works and can be dragged
- [ ] Airplane mode: the app still opens (offline shell); the polls show an error with "Try again"

## Step 5: Point boogoo.media at it [yes]
**Recommended: move DNS to Cloudflare** (free). The bare `boogoo.media` can then serve the app directly.
0. Save a screenshot of Namecheap → Advanced DNS (every record), for the rollback.
1. Cloudflare → Add a domain → `boogoo.media` → Free plan. Cloudflare scans and imports the existing records.
2. **Before changing anything at Namecheap,** check that every email record listed above is in Cloudflare's list. Add any that are missing, and set the mail records to "DNS only" (grey cloud).
3. Delete the imported parking records (`@` A 162.255.119.178, `www` CNAME parkingpage.namecheap.com).
4. Namecheap → Domain → Nameservers → Custom DNS → the two Cloudflare nameservers. This takes minutes to a few hours to spread.
5. Workers & Pages → `boogoo` → Settings → Domains & Routes → Add → Custom domain: `boogoo.media`, and `www.boogoo.media` as well.
6. Send yourself a test email to and from your @boogoo.media address.

*Alternative with zero DNS move:* keep Namecheap DNS. Workers custom domains need the zone on Cloudflare, so this option means Pages instead, with a `www` CNAME → `<project>.pages.dev`. The app then lives at `www.boogoo.media`, and the bare domain needs a Namecheap URL redirect to `https://www.boogoo.media`. This is simpler for email, but the bare domain is only a redirect.

## Step 6: Final URLs [Eldar]
- Supabase → URL Configuration: Site URL `https://boogoo.media`; Redirect URLs add `https://boogoo.media/auth/callback`.
- Google → Authorized JavaScript origins: add `https://boogoo.media`. On the Branding page: home page `https://boogoo.media` and authorized domain `boogoo.media`.
- Repeat the iPhone checklist on `https://boogoo.media` (delete the workers.dev icon first).

## Instagram API redirect (Unified Login) [Eldar]

Meta's newer apps use **API setup with Unified login** (Facebook Login for Business, system-user access token). The redirect URL registered there must be exactly:

```
https://boogoo.media/instagram/callback
```

Use the apex host, not `www`. Do not register `/auth/callback` for Meta: that path is the Google sign-in return inside the app (`src/app.tsx`). The shell service worker does not answer this Instagram URL; the Worker does. An installed copy from before this release still serves the app shell for it until that copy Reloads once (or use a private window).

The Worker exchanges `code` with `POST https://graph.facebook.com/v27.0/oauth/access_token` (`client_id`, `client_secret`, `redirect_uri`, `code`). The secret is not put in a URL. Nothing is stored: the page shows the token so it can be copied, then it is gone.

Until both secrets exist, the same URL returns 200 and shows the escaped code (and `state`, if Meta sent one) with a Copy button. It does not call Meta.

Set the secrets on the `boogoo` Worker (Cloudflare dashboard → Workers → boogoo → Settings → Variables and Secrets, or from a checkout of `main` while Wrangler is logged into this account):

```bash
npx wrangler secret put META_APP_ID
npx wrangler secret put META_APP_SECRET
```

Each command prompts for the value. They are Worker secrets, not build variables. Do not put them in `wrangler.jsonc`, `.env`, `.env.production`, or a committed `.dev.vars` (`.dev.vars*` is gitignored if you need a local exchange). A secret change applies on the next request; the Worker script itself has to be deployed first. `META_APP_ID` is the Meta app id, not an Instagram app id. `META_APP_SECRET` is the Meta app secret.

Local check without secrets: `npm run build && npm run preview:cf`, then open `http://127.0.0.1:8788/instagram/callback`. Other paths, including `/auth/callback`, still serve the SPA.

## Later
- Email codes: Resend account + its DNS records (easy once DNS is on Cloudflare) → Supabase custom SMTP → templates with `{{ .Token }}` → `VITE_EMAIL_CODES=on`.
- Analytics without cookies: a `site_events` table, as on Fabao.

## Rollback
Workers & Pages → `boogoo` → Deployments → an earlier version → Rollback. DNS: switch the Namecheap nameservers back to "Namecheap BasicDNS". Before step 5, take a screenshot or export of Namecheap's Advanced DNS page, so the old records can be restored if Namecheap doesn't keep them.

## Release check (every shell or widget release)
On https://boogoo.media at phone size, for every row in the `widgets` table:
1. Installed copies show "new version · Reload"; Reload brings up the new version.
2. The widget appears on Home and in Tools and opens from both.
3. Native widgets work (Question of the day: question, answers, past list, voting when signed in).
4. Frame widgets: the frame source is `https://<id>.boogoo.media/?lang=<lang>`, the page renders (not blocked by frame-ancestors), the Home button returns home, and the dial is hidden.
5. The language follows the shell (switch ky/ru/en in Мен → Жөндөөлөр); widgets that support bridge v1 switch live.
6. No console errors. Report problems to the session that owns the widget.
