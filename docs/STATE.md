# State of BooGoo · 4 Dec 2026

Rewritten at the end of each working session. History lives in git and `docs/reviews/`.

## Live
| Thing | Where | Version |
|---|---|---|
| Shell (PWA) | https://boogoo.media · Cloudflare Worker `boogoo` · auto-deploy from `main` | shell v2 + brand v2 + widget bus (bridge v2) + analytics (4 Dec) |
| CI | GitHub Actions on every push: type check, build, 57 database rule checks | green |
| Analytics | `events` table (D-020), `track()` helper with the PRD's names; page-close events via `track_beacon` (anonymous) | live; no KPI queries or admin view yet |
| Database | Supabase `boogoo` (Frankfurt, free plan, FABAO org) | profiles, roles, polls, votes, widgets, events; migrations in `supabase/migrations/` match live |
| Sign-in | Google only | Email codes off (no SMTP); Apple and Telegram not set up |
| Widgets | Question of the day 1.1.0 (built in) · Mandelbrot 1.0.0 at mandelbrot.boogoo.media | Mandelbrot 2.0.0 (languages, brand, bridge 2) waits for Eldar's approval in its own session |
| Languages | ky, ru, en | Kyrgyz is machine-drafted, unreviewed |

## Known problems
| Problem | Severity |
|---|---|
| Daily question stuck on 30 Nov; questions can only be added with SQL | High (content) |
| No privacy policy, terms, or KG data-law check (D-016), while Google names and emails are stored | High (legal) |
| Free Supabase plan (D-021): no backups until Pro; a daily GitHub job (`keepalive.yml`) keeps it from pausing | Medium now, High once people are invited |
| Errors are recorded as `error` events, but nobody looks at them yet (no alerting) | Medium |
| No app unit tests and no staging; Cloudflare branch previews fail (build log needed) | Medium |
| Small defects | See review, section 9 |

## Waiting for Eldar
S1 and S2 are decided (D-018 loop first, D-019 open play). Still open: S3, L1, V1, T1, T2, C1, P1 in `docs/reviews/REVIEW-2026-12-04.md`, section 8. Also: approve the Mandelbrot events (`place-discovered`, `depth-milestone`) and its v2 release (needs a KV namespace in Cloudflare).

## Next three (per D-018)
1. Rest of the safety net: privacy and terms drafts (L1), staging, unit tests for bus and i18n. Done: events + track(), CI, migrations folder, no sample people.
2. The loop: quiz/personality engine, result page with share card and attribution.
3. Admin: schedule questions and quizzes, KPIs, roles, widget list.
