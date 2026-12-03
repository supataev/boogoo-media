# boogoo.media: architecture plan (v1, agreed 2026-11-29)

Agreed with Eldar: the stack as proposed; Google + email code now, Apple later; demo mode until the Supabase project is approved; Russian + English.

**Name:** BooGoo, long name **BOOGOO MEDIA PLATFORM**, after the Bugu tribe of the Kyrgyz people. Ambition: a major social media platform (Eldar, 2026-12-03).

Goal: an installable web app (PWA) that people add to their phone's home screen and use full screen, a small "OS" that hosts widgets. v1 has the launcher, sign-in, "Question of the day", and the Mandelbrot explorer. Next: an Issyk-Kul exploration game, and later a forum.

## 1. Stack

| Layer | Choice | Why |
|---|---|---|
| App | **Vite + TypeScript + Preact** (a 3 KB React-compatible library), single-page app, static build | A PWA shell is client-side anyway. A static build hosts free anywhere, opens instantly from the home screen, and keeps static widgets such as the explorer as plain files beside it. Next.js would add a server we don't need. |
| PWA | `vite-plugin-pwa` (Workbox): manifest, service worker, offline shell | The standard tool, with an update prompt when a new version ships |
| Backend | **Supabase**: Postgres + Auth + row-level security (RLS) | The same tool as Fabao. The database enforces the rules, so we need no backend code of our own. Free tier. |
| Charts | Hand-written SVG components (no chart library) | Three small chart types; a chart library would be 50–200 KB |
| Hosting | **Cloudflare Pages** (free, recommended) or GitHub Pages | Cloudflare Pages works from a private repo, supports `_headers` (caching, security headers) and SPA fallback, and puts the custom domain on a CDN. GitHub Pages from a private repo needs GitHub Pro. |
| Repo | New private repo `boogoo-media`, code in `~/Websites/boogoo-media` | One repo per site (Web Studio rule) |

## 2. How widgets plug in

Each widget is a folder with a manifest:

```
src/widgets/
  qotd/        manifest.ts + Widget.tsx    (native: runs inside the shell)
  mandelbrot/  manifest.ts                 (frame: a static page in public/apps/mandelbrot/)
```

```ts
export default {
  id: 'qotd', title: { ru: 'Вопрос дня', en: 'Question of the day' },
  icon: '/icons/qotd.svg', color: '#ff7a59',
  kind: 'native',               // 'native' = lazily loaded Preact module; 'frame' = full-screen iframe
  requiresAuth: false,          // reading is open; voting asks for sign-in
  load: () => import('./Widget'),   // native only
  src: '/apps/mandelbrot/',         // frame only
} satisfies WidgetManifest
```

- `src/widgets/index.ts` lists the manifests. The launcher draws the icon grid from it, and the router maps `/w/<id>` to the widget. Adding a widget is one folder plus one line.
- **Native** widgets get a small context from the shell: `user`, `supabase` client, `t()` (translate), `navigate()`. Each is a separate lazily loaded chunk, so the launcher stays light.
- **Frame** widgets (the explorer, later games built elsewhere) run as their own static page in a full-screen iframe. The shell adds a small, draggable home button on top. This matters because a home-screen app has no browser back button. Frames get no sign-in token by default. If a game later needs the user, it gets a narrow `postMessage` bridge (`getUser`, `saveScore`), never the raw session.
- **Mandelbrot:** `scripts/sync-explorer.mjs` copies `explorer/index.html` byte for byte from branch `explorer` of `supataev/fractol` (`git show explorer:explorer/index.html`) into `public/apps/mandelbrot/index.html`. The file is not edited. A checksum is printed so we can tell which version shipped. The same page also works opened directly at `/apps/mandelbrot/` (also `/mandelbrot` as a redirect).

## 3. Sign-in, including iOS home-screen mode

- **Supabase Auth with the PKCE flow.** The app sends the user to Google (or Apple) with a full-page redirect, never a popup. The user comes back to `https://boogoo.media/auth/callback?code=…`, and the app exchanges the code for a session kept in `localStorage`.
- **Why this works in iOS home-screen mode:** an iOS home-screen app keeps its own storage, separate from Safari. A full-page redirect stays inside the home-screen app: iOS shows the Google page in the app with a small top bar, and when it returns to our domain, the app's own storage receives the session. A popup (`window.open`) would open in a separate Safari view with different storage, so the session would land in the wrong place. That is why the app never uses popups.
- **Fallback that always works: an email code.** The user types an email and gets a 6-digit code, then enters it in the same app. No redirect, so it can't land in the wrong storage. It is also the way to sign in where Google is blocked or unwanted.
- **Google:** needs an OAuth client in Google Cloud Console (Eldar creates it; free). Redirect URI = the Supabase callback.
- **Sign in with Apple:** needs a paid Apple Developer account ($99/year): a Services ID, a key and the domain verified. Apple's rules require it only for native iOS apps that offer other social logins, not for websites. Proposal: ship Google + email code in v1, and add Apple when the account exists. The code is ready for it.
- Must be tested on the real iPhone 15 after the first deploy to a test address: localhost can't be tested as a home-screen app from the phone.

## 4. Question of the day: data model

```
profiles   (id uuid PK → auth.users, display_name, avatar_url, created_at)
           -- created by a trigger on sign-up
polls      (id bigint PK, slug, question jsonb {ru,en}, kind 'yes_no'|'choice'|'scale',
            publish_on date UNIQUE, closes_at timestamptz NULL, created_at)
poll_options (id bigint PK, poll_id → polls, label jsonb {ru,en}, position int)
votes      (poll_id → polls, user_id uuid DEFAULT auth.uid() → auth.users,
            option_id → poll_options, created_at,  PRIMARY KEY (poll_id, user_id))
```

Roles (asked for by Eldar on 2026-11-29): `user` < `power` < `admin` < `owner`, a ranked Postgres enum.
```
user_roles   (user_id PK, role app_role, granted_by, granted_at)   -- no row = 'user'
role_changes (id, user_id, old_role, new_role, changed_by, changed_at)  -- history for the dashboard
my_role(), has_role(min)          -- used by every policy that needs staff rights
set_user_role(target, new_role)   -- the only way to change a role from the app
```
- Admins can move users between `user` and `power`; the owner can also make or remove admins.
- Nobody can change their own role or touch someone of equal or higher rank. `owner` is set only in the SQL Editor.
- Polls: admins and the owner write them; power users have no extra rights yet (planned: propose polls, moderate the forum).
- The admin dashboard (users and roles, poll editor, stats) is the next piece of work; the database side is ready.

Rules, enforced in the database:
- **One vote per user per question:** the primary key `(poll_id, user_id)`, plus RLS: users can only insert a vote with `user_id = auth.uid()`, only for a poll that is published and open, and only with an option that belongs to that poll (checked by a trigger). No update or delete policy, so a vote can't be changed or deleted from the client.
- **Polls:** anyone can read polls whose `publish_on <= today` (Bishkek time, UTC+6); future polls stay hidden. Only admins and the owner can write.
- **Votes:** users can read only their own votes. Nobody can list other users' votes.
- **Results:** `poll_results(poll_id)` is a `SECURITY DEFINER` function that returns counts per option, but only to someone who has voted on that poll, or after the poll has closed. So you see the result only after you answer, as specified.
- **Today:** `today_poll()` returns the poll whose `publish_on` is the newest date not after today, so if a day is missed the previous question stays up.
- **Past polls:** a list (newest first), opening a past poll shows its results if you voted or it has closed. Voting on past polls: proposal is no, each question is open on its own day only (closes_at = the next day's start); easy to change.

Chart that suits the data:
| Poll kind | Chart |
|---|---|
| yes_no (2 options) | One split bar, 75% / 25%, with big numbers |
| choice (3–8 options) | Horizontal bars sorted by count; your answer highlighted |
| scale (1–5, 1–10) | Column histogram in scale order, with the average marked |
Every chart shows the total number of votes, and percentages are hidden until there are at least 5 votes (to avoid revealing who voted what in a tiny sample).

## 5. Manifest, icons, full screen

- `manifest.webmanifest`: `display: "standalone"` (`fullscreen` on Android hides the status bar; standalone is the safe default), `start_url: "/"`, `scope: "/"`, theme and background colours, icons 192/512 + maskable 512, `apple-touch-icon` 180.
- iOS: `apple-mobile-web-app-capable`, `status-bar-style: black-translucent`, `viewport-fit=cover`, and padding with `env(safe-area-inset-*)`.
- An "Install" hint: on Android, the browser's install prompt; on iOS, a short guide card (Share → Add to Home Screen), shown only in Safari and never in the installed app.

## 6. Languages

Russian first, English second, with Kyrgyz ready to add. The interface follows the phone's language, with a switch in settings.

## 7. What needs Eldar's yes (nothing is done yet)

1. ~~Create a new free Supabase project `boogoo`~~. Done 2026-11-29 with Eldar's yes: ref `zsltcfkadveysjqcenpu`, Frankfurt.
2. Create a private GitHub repo `supataev/boogoo-media`.
3. Google Cloud OAuth client (Eldar does it; I'll write the steps).
4. Apple Developer account ($99/year), now or later.
5. Hosting account (Cloudflare Pages) and pointing boogoo.media's DNS to it.

## 8. Local prototype (this step)

Runs at `http://localhost:5173` with the shell, launcher, both widgets, and Question of the day.
- Without a Supabase project yet, it runs in **demo mode**: a local fake backend in the browser with the same API, so the screens and charts can be tested. Once the project exists, the same code talks to Supabase.
- The SQL (schema + RLS + functions) is tested on a local Postgres 17 with the Supabase role stubs, including attack tests (double vote, vote for someone else, a vote with another poll's option, reading results before voting).

## 9. Independent widgets (agreed 2026-11-30)

**Done 2026-12-03:** Mandelbrot runs at https://mandelbrot.boogoo.media/ (Worker `boogoo-mandelbrot` from fractol `explorer`, with frame-ancestors limited to BooGoo); the widgets row points there, and BooGoo's copy and sync script are removed.

Earlier status: the registry (`widgets` table + shell) is live (1c8020c), and the template is in `templates/widget/`. Mandelbrot's own Worker is waiting for the explorer session to add `wrangler.jsonc` to the fractol repo (request in the shared notes).

Goal: widgets are built separately (own repo, own session), and every change reaches all users with no work on the shell. Only shell changes need the "A new version is ready" notice, which is built (f02434a).

### Three kinds of widget, and how each one updates
| Kind | Lives in | How an update reaches users |
|---|---|---|
| **Native** (e.g. Question of the day) | `boogoo-media` repo, Preact inside the shell | push → auto-deploy → the in-app "new version · Reload" notice |
| **Hosted** (Mandelbrot, Issyk-Kul game, future ones) | **its own repo + its own Cloudflare Worker at its own subdomain**, e.g. `mandelbrot.boogoo.media` | push to the widget's repo → it deploys → users get it the next time they open the widget. No shell deploy, no notice. |
| **Registry** (which icons the home screen shows) | a `widgets` table in Supabase, edited in the admin dashboard | changes show at the next app start, with no deploy at all. The built-in list stays as the offline fallback. |

### Why a subdomain per hosted widget
- **Safety:** each site keeps its own storage. A widget on `mandelbrot.boogoo.media` can't read the BooGoo sign-in, which lives on `boogoo.media`. A widget with a bug, or one written by someone else later, can't touch accounts.
- **Independence:** separate repo, separate deploy, separate rollback. The free Cloudflare certificate covers `*.boogoo.media`.
- A widget that needs the signed-in user later (game scores) gets a small, explicit bridge from the shell (`postMessage`: who is playing, save a score), never the session itself.

### What it takes for Mandelbrot
1. In the fractol repo (owned by the explorer session): add a `wrangler.jsonc` that serves `explorer/` with the custom domain `mandelbrot.boogoo.media`. The explorer file itself is not changed.
2. Eldar: Cloudflare → Workers → Import `supataev/fractol`, branch `explorer` (like BooGoo).
3. Shell: the Mandelbrot frame points to `https://mandelbrot.boogoo.media`. Remove the copied file and `scripts/sync-explorer.mjs`.
4. A template repo for new widgets (`boogoo-widget-template`): static page + wrangler config + safe-area CSS + the bridge, so each new widget starts with one copy.

### Simpler alternative (not recommended)
Keep copying widgets into the shell repo, with a GitHub Action that syncs and redeploys when a widget repo changes. Every widget change would then show users the "new version" notice, the repos stay coupled, and widgets share the sign-in storage.

## 10. The user-centred core (decisions 2026-12-03; design specs to follow)

This session is the shell, the owner of the core. Widgets plug into it; everything a user creates in any widget belongs to that user.

### Decisions by Eldar
1. **Friends and follows**: both. Friends are mutual (request → accept); follows are one-way. If two people aren't friends but share friends, BooGoo **suggests friendship** ("3 mutual friends").
2. **Invite only at first.** Joining through someone's invitation makes you that person's **friend automatically**.
3. **Identity**: KYC later. For now the name comes from the Google account and can be edited. **Profiles are always public.** Required: **first name, last name, age, gender**; everything else is optional.
4. **Widget data is private by default**; the user chooses to share it with friends or everyone.
5. **Languages: Russian, Kyrgyz, English.** Kyrgyz needs proofreading by a native speaker.
6. **Gender: Male or Female** (required).
7. **No minimum age for now**, until a requirement comes from outside. The birth date is stored, so a limit can be switched on later without asking anyone again.

### Data model (draft)
| Table | Purpose |
|---|---|
| `profiles` | first_name, last_name, **birth_date** (age is calculated; it stays correct every year), gender, handle (unique, optional at first), avatar, bio and other optional fields, locale, `member_since` (null = signed in but not admitted yet) |
| `invitations` | code, inviter, created_at, expires_at, max_uses, uses. A personal link + QR per user. |
| `invite_redemptions` | who joined with which invitation, when (the private "who invited whom" tree) |
| `friendships` | one row per pair (a < b), status pending/accepted, requested_by, timestamps |
| `follows` | follower → followee |
| `blocks` | blocker → blocked; hides people from each other everywhere, including suggestions |
| `friend_suggestions()` | function: friends of friends who aren't friends, blocked or pending, ranked by mutual-friend count |
| `widget_data` | user × widget × key → jsonb value, visibility private/friends/public (default private) |
| `activity` | append-only "user did X in widget Y", for feeds, achievements and "on this day" later |

### Invite only, done safely
- Anyone can sign in with Google, but a new account is **not a member** until it redeems an invitation. RLS lets only members vote, post or befriend. The owner and admins are members already.
- The invitation is **claimed on the server** (the invite page has the person sign in, then redeems it), so the iPhone trap (Safari and the home-screen app keep separate storage) can't lose it. There's an "Enter invite code" field in the app as a backup.
- Redeeming creates the friendship with the inviter in the same transaction.

### Onboarding
After the first sign-in: the name from Google is shown prefilled to confirm or edit, then birth date and gender (required) → done. Optional fields can come any time later.

## 11. Earlier decisions (handoff bundle, 30 Nov) vs what was built — for Eldar to settle
The `boogoo-handoff.zip` decisions log (D-001…D-016) predates this build. Where they differ, Eldar's later instructions were followed:
| Earlier | Now | Note |
|---|---|---|
| D-013 minimum age 18+ | No age limit for now (Eldar, 3 Dec) | Add a D-017 row superseding D-013, or bring 18+ back. Birth date is stored, so either is a switch. |
| D-010 Next.js + Vercel + PostHog | Vite/Preact + Cloudflare Workers + Supabase (agreed 29 Nov) | Analytics (D-014) still open |
| D-011 code apps in `sandbox="allow-scripts"` iframes on a separate registrable domain | Widgets on `<id>.boogoo.media` subdomains | Fine for our own widgets (separate origins, no shared storage). For third-party code apps, adopt a separate sandbox domain (D-015b) before opening the platform. |
| D-001 ky + ru at launch, en later | ky + ru + en | — |
| D-012 Telegram Login + Google + email | Google now; email codes need SMTP | Telegram Login is worth adding (dominant in KG) |
| SDK v0 (`init`, `save`/`load`, `submitResult`, `track`, `requestLogin`, pseudonymous app-scoped player id) | Bridge v2 (context, events, open, notify) | Bridge v3 should adopt the SDK v0 calls; the envelope can stay ours. |
