# BooGoo PRD — v0.1 snapshot

> Snapshot of the live claude.ai doc "BooGoo PRD" (https://claude.ai/artifact/NoxvLj1GG35fTSLXj9Z9PD), reconstructed 2026-11-30 from the authoring chat. Diagrams re-drawn as Mermaid.
> **Text below is v0.1 (2026-11-05) as written.** Decisions made afterwards override it — see `DECISIONS.md`. Known stale spots: "16+" → now **18+** (D-013); "boogoo.kg" → now **boogoo.media** (D-015); roadmap dates need re-baselining.

## Summary

BooGoo MVP = a ky/ru mobile-web PWA of short interactive apps with shareable result cards, built solo in 8 weeks, to prove retention and viral sharing in Kyrgyzstan before anything else is built.

**Status:** v0.1 draft — source of truth once approved. Decisions marked **[D-0xx]** live in the BooGoo Decisions log.

## Assumptions

| # | Assumption | Why it matters | How we validate |
| --- | --- | --- | --- |
| A1 | Target users are on Android majority, many mid/low-end devices, mobile data | Perf budget, no heavy 3D/video | Device mix from analytics, week 1 of beta |
| A2 | Telegram, WhatsApp, Instagram are the dominant share channels in KG | Share card formats + login options | share_clicked by channel |
| A3 | ky + ru both required; many users switch between them | Every app ships bilingual from day 1 | locale_changed rate |
| A4 | 1–3 min "identity" content (personality tests, quizzes, "which X are you") drives the most sharing | Launch catalog skews to config-driven quizzes | share rate per app type |
| A5 | Most first visits arrive via a shared link, not the home page | Landing on a result page must convert in one tap | % sessions with ref param |
| A6 | No revenue needed for ~6 months; budget ≈ $50–100/mo fixed | Stack choice | — |
| A7 | KG personal data law permits processing on EU/US managed cloud with consent | Hosting region **[D-016]** | **Unverified — needs KG lawyer review before launch** |

MVP success targets (hypotheses, revisit after beta): D1 ≥ 25%, D7 ≥ 10%, ≥ 1.5 sessions/user/week, share rate ≥ 8% of completions, K-factor ≥ 0.3.

## Problem & vision

**Problem.** Kyrgyz-speaking and bilingual users get almost no interactive entertainment made for them: global quiz/test/game sites are in English or Russian, culturally generic, and never in Kyrgyz. Local media is passive (news, Instagram pages). There is no local place for short, shareable, "made for us" interactive content.

**Vision.** BooGoo becomes Central Asia's home for interactive media — starting as a catalog of short engaging apps, growing into feed, community and a platform where third parties publish apps to KG audiences.

**MVP thesis to prove (8 weeks + 4 weeks of measuring):**

1. Users finish a 1–3 min local-language app and share the result (share rate ≥ 8%).
2. Shared links bring new users who also finish and share (K ≥ 0.3).
3. A steady drop of new apps brings users back (D7 ≥ 10%).
4. One person + AI can ship ≥ 2 new apps per week on the shared SDK.

If 1–2 fail, the problem is content/format → iterate apps, not platform. If 3 fails, the problem is cadence/notifications. If 4 fails, the SDK is too heavy.

## KG user personas

P1 and P2 are the launch focus: they share the most and pull others in. P3 is the scale test (regions, ky-first, weak devices). P4 is reachable at no extra cost via shared links.

| Persona | Profile | Language · device | Channels | Why they play | Share behaviour | Design implication |
| --- | --- | --- | --- | --- | --- | --- |
| **P1 Aigerim** — student (primary) | 19, university, Bishkek | ky + ru switch · mid-range Android | Instagram, TikTok, Telegram | Self-discovery, "which X are you", fun with friends | Stories with result card; tags friends | 9:16 story card; result must flatter / be identity-worthy |
| **P2 Nurlan** — office worker (primary) | 27, Bishkek, commutes | ru-first, some ky · Android/iPhone | Telegram groups/channels, WhatsApp | Kill 3 min, compete, trivia about KG | Drops link in work/friends Telegram chat | Link preview (OG image) must look great in Telegram; score-based quizzes |
| **P3 Gulzat** — regional parent | 34, Osh / regions | ky-first · low-end Android, limited data | WhatsApp family groups, Instagram | Light fun, culture, tradition quizzes | Forwards to family WhatsApp groups | < 1 MB first load, ky defaults, large tap targets |
| **P4 Bakyt** — diaspora (secondary) | 24, migrant worker abroad | ky + ru · Android | Telegram, WhatsApp, Instagram | Nostalgia, home-culture content | Shares to friends back home | Culture/nostalgia apps; no geo-block |
| **P0 Eldar** — operator | Founder/admin | — | Admin dashboard | Ship apps fast, read metrics | — | Add an app in < 30 min for config apps |

Out of target: under-16s (age gate, see **[D-013]**).

## MVP scope + explicit non-goals

MVP = three pillars only: **runtime/shell**, **admin**, **light accounts + sharing**. Anything that does not move retention or sharing in the first 12 weeks is out.

### In scope (MVP)

| Pillar | Feature | Priority | Note |
| --- | --- | --- | --- |
| Runtime | PWA shell: home catalog, categories, app page, player, installable | P0 | Mobile-first, works on 360 px wide |
| Runtime | Engine apps: Quiz + Personality test engine (config/JSON-driven) | P0 | Most launch apps; < 30 min to add one |
| Runtime | Code apps: sandboxed iframe + BooGoo SDK v0 | P0 | Mini-games, custom interactions; same SDK later opened to 3rd parties |
| Runtime | ky/ru i18n, ky default, switch anywhere | P0 | en = later |
| Sharing | Result page with OG image (Telegram/WhatsApp preview) + 9:16 story PNG | P0 | Core growth lever |
| Sharing | Share sheet: Web Share API → fallbacks (Telegram, WhatsApp, copy link, download image) | P0 | |
| Sharing | Referral attribution on every shared link (ref = sharer + app) | P0 | Needed for K-factor |
| Accounts | Play anonymously; account optional (to save history/results) | P0 | Anon-first lowers friction **[D-012]** |
| Accounts | Age gate (DOB / age confirm) before first play or signup | P0 | **[D-013]** |
| Accounts | Profile: my results, history, language, delete account/export data | P1 | Data-subject rights |
| Retention | "New this week" shelf, daily featured app, streak counter | P1 | Cheap retention hooks |
| Retention | Telegram channel/bot announcing new apps | P1 | Ops only, not product code |
| Admin | App CRUD, bundle/config upload, preview, publish, rollback | P0 | See Admin spec |
| Admin | Metrics overview per app + platform (funnel, retention, shares) | P0 | |
| Legal | Privacy policy, terms, consent capture (ky/ru), cookie-less analytics where possible | P0 | |

### Explicit non-goals (MVP)

| Not building | Why not now | Earliest phase |
| --- | --- | --- |
| Feed, forum, chat, comments, any UGC | Moderation load + legal exposure; doesn't test the thesis | Phase 2 |
| 3rd-party developer portal / public API | SDK is designed for it, but opening it needs review, sandboxing hardening, terms | Phase 3 |
| Native iOS/Android apps | PWA proves demand at zero install friction | After PMF |
| Multi-role interfaces (Citizen / Moderator / Manager / Legal Entity / CEO) | No roles needed beyond user + admin | Phase 2–3 |
| Payments, ads, monetization | Goal is traction | After retention proven |
| English locale | KG only | Phase 2 |
| Global leaderboards, friends graph | Anti-cheat + social graph cost; share loop first | Phase 2 |
| ML recommendations | Catalog < 50 apps; editorial ordering is enough | Later |
| Video/audio hosting, rehosted 3rd-party content | Cost + copyright; only original or licensed content | — |
| SMS phone-OTP login | Per-SMS cost; Telegram/Google cover the audience | Re-evaluate at scale |

## Core loop

Two loops, one product: the **viral loop** (play → result → share → friend plays) drives acquisition; the **retention loop** (new apps every week, announced in Telegram) drives return visits.

```mermaid
flowchart LR
  A[Discover<br/>home or shared link] --> B[Play 1–3 min<br/>completion ≥ 60%]
  B --> C[Result card<br/>identity-worthy, ky/ru]
  C --> D[[Share<br/>share rate ≥ 8%]]
  D -- Telegram / WhatsApp / IG --> E[Friend opens link<br/>K-factor ≥ 0.3]
  E -- new player repeats the loop --> A
  F[New apps weekly<br/>D7 ≥ 10%] -- Telegram channel + daily featured --> A
```

The share step is the growth lever, so every app must end on a result worth posting.

| Loop step | What must be true | Lever we own |
| --- | --- | --- |
| Land | A shared link opens the result + "Try it yourself" in < 3 s, no signup | SSR result page, tiny shell |
| Play | Finishable in 1–3 min, one-thumb UI, ky default | Engine templates, perf budget |
| Result | Personal, flattering or funny, culturally local | Result copy, card design A/B |
| Share | One tap to Telegram / WhatsApp / IG story; preview looks great | OG + story PNG, Web Share API |
| Return | Something new every week; reason to come back | 2+ new apps/week, daily featured, streak, Telegram channel |

Account prompt appears only *after* a result ("save your result"), never before play.

## App-runtime architecture (shared SDK)

Two kinds of apps share one contract: **engine apps** (quiz, personality — pure JSON content rendered by the shell, the fastest to add) and **code apps** (mini-games, custom interactions — a static bundle in a sandboxed iframe that talks to the shell only through `@boogoo/sdk`). The shell owns identity, sharing, analytics and the result card; apps never touch them directly. That boundary is what later lets 3rd-party developers publish without new architecture **[D-011]**.

```mermaid
flowchart TB
  subgraph PHONE["Phone browser · PWA shell"]
    EA["Engine apps<br/>quiz + personality<br/>JSON config, in-process"]
    SH["Shell: catalog + player<br/>age gate, ky/ru, share UI<br/>anon id, sends events"]
    CA["Code app (iframe)<br/>sandboxed, own origin<br/>bundle from R2 CDN"]
    EA --- SH
    SH <-- "SDK (postMessage)" --> CA
  end
  subgraph APP["BooGoo app · one Next.js codebase"]
    SP["Share pages /r/:id<br/>OG image + story PNG"]
    API["API + auth<br/>anon, Telegram, Google<br/>plays, results, storage"]
    ADM["Admin /admin<br/>apps, versions, publish<br/>metrics, users, audit"]
  end
  subgraph MS["Managed services"]
    PH["PostHog Cloud EU<br/>funnels, retention, K"]
    SB["Supabase<br/>Postgres + RLS, Auth, Storage"]
    R2["Cloudflare R2 + CDN<br/>immutable bundles, separate apps domain"]
  end
  SH -- HTTPS --> API
  SH --> PH
  API --> SB
  ADM -- publish bundle --> R2
  R2 --> CA
```

The iframe runs on a separate registrable domain with `sandbox="allow-scripts"` (no `allow-same-origin`), so a code app cannot read BooGoo cookies or storage.

### SDK v0 surface (`@boogoo/sdk`, postMessage, versioned)

| Call | Returns / effect | Why |
| --- | --- | --- |
| `init({ appId, sdkVersion })` | `{ locale, theme, player: { appScopedId, displayName? } }` | Per-app pseudonymous id — apps never see real user ids or PII |
| `track(name, props)` | Shell forwards as `app_*` events with app context | Uniform analytics across all apps |
| `progress(step, total)` | Fires `app_progress`, shows shell progress bar | Funnel drop-off per step |
| `save(key, value)` / `load(key)` | Per-user, per-app storage (≤ 16 KB) | Resume, streaks inside apps |
| `submitResult({ resultKey, score?, title, subtitle, cardData })` | Shell shows result screen, renders cards, opens share UI | Sharing stays consistent and attributable |
| `requestLogin(reason)` | Shell login sheet | Apps can't run their own auth |
| `haptic(kind)`, `close()` | UX helpers | — |

### App manifest (`boogoo.json`)

| Field | Example | Rule |
| --- | --- | --- |
| `id`, `slug`, `version` | `kok-boru-quiz`, `1.2.0` | Semver; published versions immutable |
| `type` | `quiz` \| `personality` \| `code` | Engine apps need `content`; code apps need `entry` |
| `title`, `description`, `shareText` | `{ "ky": …, "ru": … }` | ky + ru required to publish |
| `sdkVersion` | `0.x` | Shell supports current + previous major |
| `permissions` | `["storage", "displayName"]` | Declared, shown in admin; enforced by shell |
| `estMinutes`, `ageRating`, `category` | `2`, `16+`, `culture` | Catalog + gate |
| `shareCard` | template id + fields | Shell renders OG + story PNG |

### Code-app rules (enforced at upload)

- Bundle ≤ 3 MB, static files only, no server code.
- CSP: no outbound network except BooGoo asset CDN; no 3rd-party trackers or ads.
- No PII collection, no external links without shell confirmation.
- Only original or licensed assets (fonts, images, audio).
- Starts from the Vite + TypeScript template: SDK, i18n, perf budget and result hooks pre-wired.

## Admin dashboard spec

Admin lives in the same codebase at `/admin`, desktop-first, restricted to `role = admin` (2FA on). Goal: a config app goes from idea to live in < 30 min; a code app in < 10 min after its bundle is built.

| Screen | Purpose | Key elements | Priority |
| --- | --- | --- | --- |
| Apps list | See and sort all apps | Title (ky/ru), type (quiz / personality / code), status (draft / preview / live / archived), live version, 7-day plays, completion %, share rate, D7 of players; sort + filter | P0 |
| App editor — metadata | Define the manifest | Slug, titles + descriptions ky/ru, cover 1:1 + 16:9, category, tags, est. minutes, age rating, featured flag, share-card template + copy ky/ru | P0 |
| App editor — content | Build engine apps | JSON/form editor for questions, answers, scoring, result profiles (ky/ru), result images; live mobile preview pane; validation (missing translation = blocks publish) | P0 |
| App editor — bundle | Ship code apps | Upload zip (Vite build) → validated (size ≤ 3 MB, has manifest, SDK version) → stored as immutable version | P0 |
| Versions & publish | Safe releases | Version list, diff of manifest, preview link (secret URL, QR for phone), publish, one-click rollback, schedule publish time | P0 |
| Home curation | Control what users see | Drag-order shelves: Featured, New this week, Categories; daily featured scheduler | P1 |
| Metrics — platform | Health at a glance | DAU/WAU, new users, D1/D7 cohorts, sessions/user, share rate, K-factor, top apps, traffic by source/ref | P0 (embedded analytics dashboards) |
| Metrics — per app | Is this app working? | Funnel: viewed → started → completed → result viewed → share clicked → share link opened → new user; drop-off by question; avg time | P0 |
| Users | Support + data requests | Lookup by id/email/Telegram handle, view consents, export data, delete account (hard delete + audit) | P1 |
| Audit log | Accountability | Every publish, rollback, delete, role change: who, what, when | P1 |

Roles in MVP: `user`, `admin`. Data model keeps a `role` field so Moderator/Manager/etc. can be added later without migration pain.

## Data model

Postgres (relational), row-level security on every user table. Behavioural events go to the analytics tool, not Postgres; Postgres stores only what the product needs to function. PII is kept minimal and isolated in `users`.

| Table | Key fields | Notes |
| --- | --- | --- |
| `users` | id (uuid), created_at, auth_provider (anon / telegram / google / email), provider_id, display_name, email?, birth_year, age_verified_at, locale (ky/ru), role (user/admin), deleted_at | Anonymous users get a row too (id = device anon id) and are merged on login |
| `consents` | id, user_id, type (privacy / terms / analytics / marketing), version, granted (bool), at, ip_hash | Proof of consent per KG data law |
| `apps` | id, slug, type (quiz / personality / code), status, live_version_id, category, tags[], est_minutes, age_rating, featured_rank, created_by, created_at | Catalog entity |
| `app_versions` | id, app_id, semver, manifest (jsonb), content (jsonb, engine apps), bundle_url (code apps), sdk_version, status (draft/preview/live/retired), published_at, published_by | Immutable once published; rollback = repoint `live_version_id` |
| `app_i18n` | app_id, locale, title, description, share_title, share_text | Required ky + ru before publish |
| `plays` | id, user_id, app_id, app_version_id, started_at, completed_at?, ref_id?, source (home / share / direct) | One row per attempt; drives history + funnel cross-check |
| `results` | id (short, public), play_id, user_id, app_id, result_key, score?, payload (jsonb), card_image_url, created_at | Public `/r/{id}` page; contains no PII except chosen display name |
| `shares` | id, result_id?, app_id, sharer_user_id, channel, created_at | `ref_id` in links = `shares.id` → attribution |
| `app_storage` | user_id, app_id, key, value (jsonb ≤ 16 KB), updated_at | SDK save/load progress |
| `home_shelves` | id, name, locale, ordered app_ids[], active_from, active_to | Curation |
| `audit_log` | id, actor_id, action, entity, entity_id, diff (jsonb), at | Admin actions |

Retention policy (proposal): anonymous users with no activity for 12 months → deleted; deleted accounts hard-deleted in ≤ 30 days; results of deleted users anonymised.

## Analytics events

One event schema for shell and apps; apps emit only through the SDK, so every app is measured the same way. Every event carries: `anon_id`, `user_id?`, `session_id`, `locale`, `app_id?`, `app_version?`, `ref_id?`, `utm_*`, `device_class` (low/mid/high by memory + cores), `pwa_installed` (bool).

| Event | Fired when | Extra properties |
| --- | --- | --- |
| `session_started` | Shell boots or resumes after 30 min idle | entry_path, referrer, source (share / home / direct / telegram_bot) |
| `share_link_opened` | Visit lands on `/r/{id}` or link with ref | ref_id, sharer_id, app_id, channel |
| `age_gate_shown` / `age_gate_passed` / `age_gate_blocked` | Gate interaction | method, age_bucket (no raw DOB) |
| `app_viewed` | App page or card opened | position, shelf |
| `app_started` | Player loads and first interaction | load_ms |
| `app_progress` | Engine step / SDK checkpoint | step, total_steps |
| `app_completed` | SDK `submitResult` or engine finish | duration_s, result_key, score? |
| `app_abandoned` | Exit before completion | last_step, duration_s |
| `result_viewed` | Result screen shown | result_id |
| `share_clicked` | Any share button | channel (native / telegram / whatsapp / instagram_story / copy / download) |
| `share_completed` | Web Share promise resolves / link copied | channel |
| `signup_started` / `signup_completed` | Optional account flow | method (telegram / google / email), trigger (save_result / profile / prompt) |
| `locale_changed` | Language switch | from, to |
| `pwa_install_prompted` / `pwa_installed` | Install flow | platform |
| `notification_opt_in` | Telegram bot / web push opt-in | channel |
| `error` | JS error / SDK error / bundle load fail | code, app_id, message (no PII) |

### KPI definitions

| KPI | Formula | MVP target |
| --- | --- | --- |
| D1 / D7 retention | % of new users (by first `session_started`) with any session on day 1 / day 7 | ≥ 25% / ≥ 10% |
| Sessions per user | sessions / active users, weekly | ≥ 1.5 |
| Completion rate | `app_completed` / `app_started` per app | ≥ 60% |
| Share rate | users with `share_clicked` / users with `app_completed` | ≥ 8% |
| K-factor | (new users whose first session has a ref_id) / (users who shared), same period × share rate | ≥ 0.3 |
| North star | Weekly Completing Users (WCU): users with ≥ 1 `app_completed` in the week | Grow week over week |

Identity: `anon_id` (first-party, localStorage + cookie) → aliased to `user_id` on login. No third-party ad pixels in MVP.

## Tech stack options (ranked)

Recommendation: **Option 1** — the fastest path for one developer working with AI, fully managed, ≈ $50–70/mo. Option 2 is the fallback if cost becomes the constraint. Decision **[D-010]** awaits Eldar. Prices are approximate list prices at MVP scale (< 20k MAU), to be re-checked at signup.

| Rank | Stack | Cost / month (MVP) | Strengths | Weaknesses / risks |
| --- | --- | --- | --- | --- |
| **1** | **Next.js (App Router, PWA) on Vercel · Supabase (Postgres, Auth, Storage, RLS) · Cloudflare R2 + CDN on a separate domain for app bundles · PostHog Cloud EU** | ≈ $50–70 (Vercel Pro ~$20, Supabase Pro ~$25, R2 ~$0–5, PostHog free ≤ 1M events, domains ~$3) | One TypeScript codebase for shell + admin + API; best AI-codegen coverage; OG images built in; Postgres + RLS fits relational model; anonymous auth + OAuth built in | Two vendors' bills grow with traffic; Vercel bandwidth pricing at scale; EU region latency to KG ~80–120 ms (acceptable) |
| 2 | Cloudflare-native: Next.js via OpenNext or Hono on Workers · D1 (SQLite) · R2 · KV · Better Auth · PostHog | ≈ $5–25 | Cheapest; one vendor; edge everywhere; generous free tiers | More DIY (auth, admin, migrations); D1 size/query limits; less AI-codegen polish; more edge cases solo |
| 3 | Firebase: Hosting · Auth · Firestore · Storage · GA4 | ≈ $0–50 (usage-based) | Fast start, anonymous auth native, generous free tier | NoSQL makes funnels, admin lists, migrations harder; strong lock-in; GA4 weak for retention/K-factor analysis |
| 4 | Self-hosted: Hetzner VPS + Coolify · Postgres · self-hosted PostHog/Umami | ≈ $15–40 | Lowest unit cost; full data control (helps if KG data localization is required) | Ops, backups, security patching on a solo founder; single point of failure |

### Stack details (Option 1)

| Concern | Choice | Why |
| --- | --- | --- |
| Frontend shell | Next.js + Tailwind + next-intl (ky/ru), Serwist/next-pwa service worker | One codebase, SSR for share pages, offline catalog cache |
| App runtime | Sandboxed iframe on separate origin (e.g. `apps.boogoo-cdn.com`) + `@boogoo/sdk` (postMessage) | Isolation now = 3rd-party-ready later **[D-011]** |
| App template | Vite + TypeScript starter with SDK, i18n, result-card hooks | New code app = clone template |
| Auth | Supabase anonymous sessions → Telegram Login + Google OAuth (+ email magic link) | Anon-first, no SMS cost **[D-012]** |
| DB | Supabase Postgres, RLS, daily backups (Pro) | Relational, admin queries easy |
| Files | Supabase Storage (covers, result images) · R2 (app bundles, immutable, cached) | Cheap egress for bundles |
| Share images | `@vercel/og` (Satori) rendering 1200×630 OG + 1080×1920 story PNG | Server-rendered cards, ky/ru fonts embedded |
| Analytics | PostHog Cloud EU (events, funnels, retention, cohorts; session replay off by default) | Covers all KPIs free at MVP scale |
| Errors | Sentry free tier | Bundle/SDK errors per app |
| Bot protection | Cloudflare Turnstile on signup | Fake-account / referral abuse |
| Notifications | Telegram channel + bot (manual posts in MVP) | Highest-reach channel in KG; no push dependency on iOS |

## 8-week solo roadmap

The build runs 9 Nov – 3 Jan; **recommended public launch Mon 11 Jan 2027**, not during New Year week — weeks 7–8 become soft launch + buffer, and launch opens with a backlog of ready apps.

```mermaid
gantt
  dateFormat YYYY-MM-DD
  title Original 8-week plan from Mon 9 Nov 2026 (needs re-baseline, see STATE.md)
  section W1-2 Core
  W1 repo, stack, CI, anon auth, age gate, ky/ru i18n, PWA :2026-11-09, 7d
  W2 iframe runtime, SDK v0 + template, events wired :2026-11-16, 7d
  section W3-4 Loop
  W3 quiz + personality engines, result/OG cards, share + ref links :2026-11-23, 7d
  W4 admin CRUD + upload, preview, publish (Gate 1) :2026-11-30, 7d
  section W5-6 Content
  W5 8-10 launch apps, native ky edit, low-end phone QA :2026-12-07, 7d
  W6 metrics dashboards, profile + login, beta 50-100 users (Gate 2) :2026-12-14, 7d
  section W7-8 Launch
  W7 fix beta issues, KG legal review, Telegram channel, soft launch :2026-12-21, 7d
  W8 4 apps in buffer, launch-ready :2026-12-28, 7d
  Public launch (Gate 3) :milestone, 2027-01-11, 0d
```

Gate 1 is the critical one: if one app can't go from admin to a shared link that converts a new user by end of week 4, cut scope (drop code apps from launch, ship engine apps only) rather than slip.

| Gate | Pass criteria | If it fails |
| --- | --- | --- |
| Gate 1 · end W4 (6 Dec) | One engine app live via admin; shared link opens result page; new user plays; all events visible in analytics | Cut code-app runtime from launch; engines only |
| Gate 2 · end W6 (20 Dec) | 50–100 beta users; completion ≥ 60%; share rate ≥ 5%; no P0 bugs on low-end Android | Rework result cards/copy before adding more apps |
| Gate 3 · launch (11 Jan) | Legal review done; privacy policy + consent live (ky/ru); 10+ apps live, 4+ in buffer; KPI dashboard live | Delay launch; keep soft-launch cohort |

Time assumption: ≥ 30 focused hours/week. At ~15 h/week, the same plan takes ~16 weeks — cut to engine apps only to stay near 8.

## Risks

Top three: low share-driven growth, content throughput of one person, and unverified KG data-law requirements. Everything else is manageable within the 8 weeks.

| # | Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- | --- |
| R1 | Share rate / K too low — novelty fades, no viral loop | High | High | Test 3 card styles + copy per app; flattering identity results; measure per app weekly; kill formats < 3% share rate |
| R2 | Content bottleneck: solo founder can't ship ≥ 2 apps/week | High | High | Engine apps (JSON) + AI-drafted content with human ky/ru edit; backlog of 20 app ideas before launch |
| R3 | KG personal data law: consent form, possible localization or cross-border transfer rules, registration duties | Medium | High | Legal review before public launch (week 7); data minimisation; EU hosting with documented consent; Option 4 self-host as fallback **[D-016]** |
| R4 | Kyrgyz translation quality feels "machine" → users bounce | Medium | High | Native ky editor per app (paid per piece); ky glossary; ky-first writing, not translation |
| R5 | Sensitive content (ethnic, religious, political, regional) causes backlash or legal issues | Medium | High | Content guidelines; no politics/religion quizzes in MVP; pre-publish checklist in admin |
| R6 | Age gate easily bypassed; minors use product | High | Medium | Self-declared gate + terms; no UGC/chat in MVP limits exposure; no targeting of minors **[D-013]** |
| R7 | iOS PWA limits (push only if installed, Web Share files partial) | High | Low | Telegram bot for re-engagement; download-image fallback for stories |
| R8 | Low-end Android / costly data → slow load, drop-off | Medium | Medium | Budget: shell < 200 KB JS, app bundle ≤ 3 MB, first play < 3 s on 4G; `device_class` tracked |
| R9 | Copyright: images, music, characters, brand names in apps | Medium | Medium | Original or licensed assets only; AI-generated images reviewed; no rehosting |
| R10 | Code-app security (XSS, data exfiltration) — matters more when 3rd parties arrive | Low (1st-party only) | High later | Sandboxed iframe on separate origin, no `allow-same-origin`, CSP, SDK permission list from day 1 |
| R11 | Referral/share abuse inflating metrics | Low | Medium | Turnstile; count only ref users who complete an app |
| R12 | Vendor price changes / lock-in | Low | Medium | Standard Postgres + static bundles = portable; export scripts |
| R13 | Bus factor = 1 | High | High | Everything in repo + this PRD + Decisions log; IaC/env documented |

## Open decisions (need Eldar's choice)

Recommended option in bold. Logged as *Proposed* in BooGoo Decisions until chosen.

| ID | Decision | Options | Recommendation | Reversibility |
| --- | --- | --- | --- | --- |
| D-010 | Tech stack | 1 Next+Vercel+Supabase · 2 Cloudflare-native · 3 Firebase · 4 Self-host | **Option 1** | Hard after week 2 |
| D-011 | App runtime isolation | A sandboxed iframe + postMessage SDK · B in-process React components · C hybrid (engines in-process, code apps in iframe) | **C — hybrid**: engine apps render natively (fast, light), code apps always iframe so the SDK is 3rd-party-ready | Hard (SDK contract) |
| D-012 | Login methods | A anon + Telegram + Google · B phone SMS OTP · C email only | **A** (+ email magic link as fallback) | Medium |
| D-013 | Minimum age | 13+ · **16+** · 18+ | **16+** at MVP (no UGC/chat); revisit to 18+ before chat/forum | Medium |
| D-014 | Analytics | **PostHog Cloud EU** · GA4 · Umami/Plausible | **PostHog** | Medium |
| D-015 | Domains | boogoo.kg + separate apps origin · .com only | **boogoo.kg** (local trust) + separate registrable domain for app sandbox | Medium |
| D-016 | Data hosting region | EU managed cloud · KG-local hosting · hybrid (PII local) | **EU managed** pending legal review in week 7 | Hard if law requires localization |
