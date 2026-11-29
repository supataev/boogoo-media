# Deploy runbook: boogoo.media

Status 2026-11-29: ready to deploy. The production build was tested locally with Cloudflare's own server (`npm run build && npm run preview:cf`, port 8788): routes, the `/mandelbrot` redirect, headers, caching, the service worker, the manifest, and the explorer frame (byte-identical copy). Nothing is online yet.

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

## Step 2: Cloudflare Pages project [Eldar] + [yes]
1. [Eldar] Cloudflare account (free) at dash.cloudflare.com, if you don't have one.
2. Workers & Pages → Create → Pages → **Connect to Git** → pick `supataev/boogoo-media`.
3. Settings:
   - Project name `boogoo` (gives `https://boogoo.pages.dev`)
   - Framework preset: None · Build command `npm run build` · Output directory `dist`
   - Environment variables (Production and Preview):
     - `NODE_VERSION` = `22`
     - `VITE_SUPABASE_URL` = `https://zsltcfkadveysjqcenpu.supabase.co`
     - `VITE_SUPABASE_PUBLISHABLE_KEY` = the `sb_publishable_…` key (public by design, same as in `.env.local`)
     - `VITE_EMAIL_CODES` = `off`, `VITE_APPLE_SIGN_IN` = `off`
4. Save and deploy. Each push to `main` deploys, and each other branch gets its own preview address.

## Step 3: Let the test address sign in [Eldar]
- Supabase → Authentication → URL Configuration → Redirect URLs: add `https://boogoo.pages.dev/auth/callback` (and `https://*.boogoo.pages.dev/auth/callback` for previews).
- Google Cloud → Clients → BooGoo web → Authorized JavaScript origins: add `https://boogoo.pages.dev`.

## Step 4: iPhone test on boogoo.pages.dev (before touching DNS)
Safari → `https://boogoo.pages.dev` → Share → Add to Home Screen → open it from the icon. Then check:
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
5. Cloudflare Pages → `boogoo` → Custom domains → add `boogoo.media` and `www.boogoo.media` (www redirects to the bare domain).
6. Send yourself a test email to and from your @boogoo.media address.

*Alternative with zero DNS move:* keep Namecheap DNS and add `www` CNAME → `boogoo.pages.dev`. The app then lives at `www.boogoo.media`, and the bare domain needs a Namecheap URL redirect to `https://www.boogoo.media`. This is simpler for email, but the bare domain is only a redirect.

## Step 6: Final URLs [Eldar]
- Supabase → URL Configuration: Site URL `https://boogoo.media`; Redirect URLs add `https://boogoo.media/auth/callback`.
- Google → Authorized JavaScript origins: add `https://boogoo.media`. On the Branding page: home page `https://boogoo.media` and authorized domain `boogoo.media`.
- Repeat the iPhone checklist on `https://boogoo.media` (delete the pages.dev icon first).

## Later
- Email codes: Resend account + its DNS records (easy once DNS is on Cloudflare) → Supabase custom SMTP → templates with `{{ .Token }}` → `VITE_EMAIL_CODES=on`.
- Analytics without cookies: a `site_events` table, as on Fabao.

## Rollback
Cloudflare Pages → Deployments → any earlier deployment → "Rollback to this deployment". DNS: switch the Namecheap nameservers back to "Namecheap BasicDNS". Before step 5, take a screenshot or export of Namecheap's Advanced DNS page, so the old records can be restored if Namecheap doesn't keep them.
