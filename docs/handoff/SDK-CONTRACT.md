# BooGoo SDK contract v0 (`@boogoo/sdk`)

Source: PRD v0.1 §App-runtime architecture + D-011 (hybrid). **Hard-to-reverse** — the SDK is the future 3rd-party API. Changes = semver bump + DECISIONS row.

## 1. Two app kinds, one contract

| Kind | `type` | Runs where | Content | Adds in |
|---|---|---|---|---|
| Engine app | `quiz` \| `personality` | In-process, rendered by shell | JSON `content` in `app_versions.content` | < 30 min via admin |
| Code app | `code` | Sandboxed iframe on **sandbox domain** (D-015b, TBD) | Static Vite bundle on R2 CDN, `entry` in manifest | < 10 min after build |

Shell owns: identity, age gate, i18n, sharing, analytics, result card. Apps never touch these directly.

## 2. Isolation rules (code apps)

- `<iframe sandbox="allow-scripts">` — **no** `allow-same-origin`; separate *registrable* domain (not subdomain).
- CSP: no outbound network except BooGoo asset CDN; no 3rd-party trackers/ads.
- Bundle ≤ 3 MB, static only, no server code. Validated at upload (manifest present, SDK version supported).
- No PII collection; external links only via shell confirmation.
- Only original or licensed assets.
- Start from the Vite + TypeScript template (SDK, i18n, perf budget, result hooks pre-wired).

## 3. Transport

`window.postMessage` between iframe and shell, origin-checked both ways. Envelope (proposal — finalize in W2):

```ts
type Msg = { bg: 0; id: string; kind: "req" | "res" | "evt"; method: string; payload?: unknown; error?: { code: string; message: string } };
```

Requests get a `res` with same `id`. Shell rejects unknown methods / undeclared permissions with `error.code = "denied"`.

## 4. SDK v0 surface

| Call | Returns / effect | Why |
|---|---|---|
| `init({ appId, sdkVersion })` | `{ locale, theme, player: { appScopedId, displayName? } }` | Per-app pseudonymous id — apps never see real user ids or PII |
| `track(name, props)` | Shell forwards as `app_*` events with app context | Uniform analytics |
| `progress(step, total)` | Fires `app_progress`, shows shell progress bar | Funnel drop-off per step |
| `save(key, value)` / `load(key)` | Per-user, per-app storage (≤ 16 KB) → `app_storage` | Resume, streaks |
| `submitResult({ resultKey, score?, title, subtitle, cardData })` | Shell shows result screen, renders cards, opens share UI | Consistent, attributable sharing |
| `requestLogin(reason)` | Shell login sheet | Apps can't run own auth |
| `haptic(kind)`, `close()` | UX helpers | — |

Engine apps call the same functions internally, so analytics/sharing are identical for both kinds.

## 5. Manifest `boogoo.json`

| Field | Example | Rule |
|---|---|---|
| `id`, `slug`, `version` | `kok-boru-quiz`, `1.2.0` | Semver; published versions immutable |
| `type` | `quiz` \| `personality` \| `code` | Engine → `content`; code → `entry` |
| `title`, `description`, `shareText` | `{ "ky": …, "ru": … }` | ky + ru required to publish |
| `sdkVersion` | `0.x` | Shell supports current + previous major |
| `permissions` | `["storage", "displayName"]` | Declared, shown in admin, enforced by shell |
| `estMinutes`, `ageRating`, `category` | `2`, `18+`, `culture` | Catalog + gate (min age is 18+ per D-013) |
| `shareCard` | template id + fields | Shell renders OG 1200×630 + story 1080×1920 PNG |

## 6. Engine content (to specify in W3)

Not yet specified in the PRD. Minimum to define: question list (ky/ru text, answers, per-answer scoring/weights), result profiles (`resultKey`, ky/ru title/line, image), scoring rule (`sum` for quiz score, `argmax` profile for personality), validation (missing translation blocks publish). The coming-soon teaser in `site/app/copy.ts` is a 1-question personality example of this shape.

## 7. Open items

| Item | Blocks |
|---|---|
| Sandbox domain name (D-015b) | First code app / prod CSP |
| Envelope + error codes final | SDK v0 publish |
| Engine JSON schema | Quiz/personality engine (W3) |
| Story PNG on iOS Web Share (files partial) | Fallback = download image |
