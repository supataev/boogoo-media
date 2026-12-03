# Kickoff prompt — first Claude Code session

Paste this into Claude Code (Projects → BooGoo Media) after unzipping the bundle into the project folder.

---

Read `CLAUDE.md`, then `docs/STATE.md`, `docs/DECISIONS.md`, `docs/SDK-CONTRACT.md`, and skim `docs/PRD.md`. `site/` is the existing coming-soon page.

Session goals, in order — stop and ask me at each ⛔:

1. **Status check.** Is this folder a git repo / connected to GitHub `boogoo`? Is www.boogoo.media live? Report in a table. If not deployed: give me the shortest path (GitHub → Vercel → Namecheap DNS: A `@` 76.76.21.21, CNAME `www` cname.vercel-dns.com; www primary).
2. **Re-baseline the roadmap.** Original plan assumed build from 9 Nov with Gate 1 on 6 Dec; we're at the start. ⛔ Give me 2–3 options (slide launch vs. cut code apps from launch vs. hybrid) with dates, recommend one.
3. **Scaffold the monorepo** per the layout in `CLAUDE.md`, moving `site/` into `apps/web` without breaking it. pnpm, TS strict, ESLint/Prettier, GitHub Actions CI (typecheck + build). ⛔ Confirm layout before moving files.
4. **Shell foundations:** ky/ru i18n (ky default when phone is ky, remember choice), 18+ age gate (birth year + ToS, age bucket only in events), anon id, `track()` helper stubbed behind an interface (PostHog pending D-014).
5. **Engine v0:** JSON schema for quiz + personality (SDK-CONTRACT §6), renderer, and one sample personality app ported from the teaser in `site/app/copy.ts`. Result screen → share (Web Share → Telegram/WhatsApp/copy fallbacks) with OG image via `@vercel/og`.
6. Write anything that depends on open decisions (D-012 login, D-016 region, D-015b sandbox domain) behind a clear TODO, and **do not create the Supabase project** yet.

Output style: dense, tables > prose, state assumptions, flag risks. Append any new decision to `docs/DECISIONS.md` starting at D-017, and update `docs/STATE.md` at the end of the session.
