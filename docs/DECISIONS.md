# BooGoo Decisions log — snapshot 2026-11-30

Live doc: https://claude.ai/artifact/WZny6Qyyxc46SwEC9ykAPT (claude.ai). This file is the repo copy; **append rows, never rewrite history**. A reversed decision gets a new row that supersedes the old one.

Status: **Decided** · **Proposed** (rec in bold, awaiting Eldar) · **Superseded**

| ID | Date | Decision | Status | Choice | Rationale | Reversibility |
|---|---|---|---|---|---|---|
| D-022 | 2026-12-11 | Instagram API redirect URL | **Decided** | **`https://boogoo.media/instagram/callback` on the existing shell Worker**, not a new host and not `/auth/callback` (that path stays Supabase Google sign-in). The Worker exchanges the OAuth `code` at `graph.facebook.com/v27.0/oauth/access_token` only when secrets `META_APP_ID` and `META_APP_SECRET` are set; until then it shows the code. The secret never enters the repo, the client bundle, or the HTML. The page is an operator screen in English (not a player surface, so not ky/ru/en). | Eldar asked for Meta's Instagram API with Unified Login (Facebook Login for Business, system-user token). One Worker route keeps the SPA fallback for every other path. | Easy |
| D-021 | 2026-12-04 | Supabase plan (review T2) | **Decided** | **Stay on the free plan for now; move to Pro later.** Claude recommends upgrading before inviting real users (free has no backups). Eldar approved a daily keep-alive job (`.github/workflows/keepalive.yml`) against pausing; delete it after the move | Eldar's call; no real user data yet beyond Eldar's own account | Easy |
| D-020 | 2026-12-04 | Analytics tool (review T1, D-014) | **Decided (reversible default)** | **Own `events` table in Supabase** with the PRD's event names, through one `track()` helper. PostHog EU stays the upgrade path when funnels get complex | Free, private, no new account or vendor; switching later only changes `track()` | Easy |
| D-019 | 2026-12-04 | Invite-only vs open sharing (review S2) | **Decided** | **Open play**: anyone who opens a link can play and see a result without signing in. An invitation is needed for the social features (profile, friends, later posting). Refines the 3 Dec "invite only at first" | Keeps the viral loop measurable and the membership exclusive | Easy |
| D-018 | 2026-12-04 | What the MVP is (review S1) | **Decided** | **The share loop first** (finish → result → share → friend plays → return), with the social core (profiles, invitations, friends) built as the loop's mechanics. Feed, forum, messages = phase 3 | The PRD thesis must hold before a social network has anyone in it | Medium |
| D-017 | 2026-12-03 | Minimum age | **Decided** | **No age limit for now**, until a requirement comes from outside. Supersedes D-013 | Eldar's call; birth date is stored, so a limit can be switched on later without asking anyone again | Easy |
| D-016 | 2026-11-05 | Data hosting region | **Proposed** | EU managed cloud · KG-local · hybrid (PII local) → **EU managed**, pending KG legal review | Managed, low ops; reverse only if KG law requires localization | **Hard** — Supabase region is fixed at project creation |
| D-015b | 2026-11-05 | Sandbox domain name (code-app iframe origin) | **Proposed** | Ideas: `boogoo.app` · `boogoo-sandbox.com` · `bgapps.net` · `boogoo-apps.media` | Must be a separate *registrable* domain (not a subdomain) for cookie/storage isolation | Medium |
| D-015 | 2026-11-05 | Domains | **Decided** | **boogoo.media = primary** (web + brand; Namecheap) + separate sandbox domain (D-015b). boogoo.kg defensive redirect: deferred | Already owned; matches handles IG/TikTok @boogoo.media, TG @boogoomedia; sandbox isolation per D-011 | Medium |
| D-014 | 2026-11-05 | Analytics tool | **Proposed (implicitly decided by D-010)** | **PostHog Cloud EU** · GA4 · Umami/Plausible | Funnels, retention, cohorts free at MVP scale; already in D-010 stack — Eldar to confirm | Medium |
| D-013 | 2026-11-05 | Minimum age | **Superseded by D-017** | **18+** (overrode 16+ recommendation) | Simplest legal posture (adult consent, no minors' data); no re-gate when chat/forum ship; trade-off: smaller launch audience | Medium |
| D-012 | 2026-11-05 | Login methods | **Proposed** | **Anon-first play → Telegram Login + Google OAuth (+ email magic link fallback)** · phone SMS OTP · email only | Zero-friction play; no SMS cost; Telegram dominant in KG | Medium |
| D-011 | 2026-11-05 | App runtime isolation | **Decided** | **Hybrid**: engine/config apps in-process; code apps always in a sandboxed iframe on the separate sandbox domain | Speed for config apps; SDK contract ready for 3rd-party devs | **Hard** (SDK contract) |
| D-010 | 2026-11-05 | Tech stack | **Decided** | **Next.js + Vercel + Supabase + Cloudflare R2 + PostHog (~$50–70/mo)** | Fastest for solo + AI; managed; one codebase | Hard after week 2 |
| D-007 | 2026-11-05 | Age gate at signup; not a kids product | Decided | Age gate before first play/signup | Founder principle; legal exposure | — |
| D-006 | 2026-11-05 | Managed services, one codebase, low fixed cost | Decided | Constraint for all stack choices | Solo founder + AI | — |
| D-005 | 2026-11-05 | Every app on shared template/SDK; hosting layer 3rd-party-ready | Decided | Shared SDK + manifest | Fast app shipping; future platform | — |
| D-004 | 2026-11-05 | MVP core = app runtime/shell + admin dashboard + light accounts & sharing | Decided | Feed, forum, chat, 3rd-party API, multi-role = later phases | Focus on traction thesis | — |
| D-003 | 2026-11-05 | Mobile-web PWA, no native app at MVP | Decided | PWA | Zero install friction; one codebase | Medium |
| D-002 | 2026-11-05 | Goal = traction, not revenue | Decided | KPIs: D1/D7, sessions/user, share rate, K-factor | Prove demand first | — |
| D-001 | 2026-11-05 | Market = Kyrgyzstan only; ky + ru at launch, en later | Decided | KG, ky + ru | Local-language gap; focused launch | — |

Also settled (not numbered): kids interface removed entirely; coming-soon page uses Namecheap DNS → Vercel for now (Cloudflare DNS optional later).

Numbering: next new decision = **D-023**. Other places where the build differs from this log are listed in PLAN.md section 11. Decisions proposed and waiting for Eldar: docs/reviews/REVIEW-2026-12-04.md, section 8 (S1–P1). (D-008/D-009 unused.)

## Knock-on effects of decided items

| From | Effect | Action |
|---|---|---|
| D-022 | Meta must use this exact redirect, and the Worker needs both secrets, before a login returns a token | Register the apex URL in the Unified Login configuration. `npx wrangler secret put` for both names (`DEPLOY.md`). An installed PWA from before this release needs one Reload so the service worker lets this URL through |
| D-013 18+ | Smaller launch pool; KG is young and teens are heavy quiz/viral users | Marketing + app themes aim at 18–35; no school-targeted channels |
| D-013 18+ | Telegram/Google login give no age signal | Gate = self-declared DOB/birth year + ToS checkbox; store `birth_year`, `age_verified_at`; log `age_gate_*` with age bucket only |
| D-010 | D-014 effectively decided (PostHog in stack) | Eldar to confirm |
| D-010 + D-016 | Creating the Supabase project = choosing data region | **Do not create the Supabase project until D-016 / KG data law check is done** |
| D-011 | Sandbox domain needed before first code app | Close D-015b by end of runtime work |
