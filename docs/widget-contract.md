# BooGoo widget contract (bridge v2)

How every widget, existing or future, built in-house or by someone else, tells BooGoo about its changes, follows the shell, and works with other widgets. The shell owns this contract; widget sessions follow it. Version 2 includes everything in v1.

## 1. The widget announces itself: `boogoo-widget.json`
Every widget site publishes this file at its root (e.g. `https://mandelbrot.boogoo.media/boogoo-widget.json`) and updates it **on every release**. Built-in widgets keep the same fields in their `manifest.ts`.

```json
{
  "id": "mandelbrot",
  "version": "2.0.0",
  "bridge": 2,
  "langs": ["ky", "ru", "en"],
  "emits": ["mandelbrot.place-saved"],
  "consumes": ["qotd.voted"],
  "changes": [
    { "version": "2.0.0", "date": "2026-12-03",
      "notes": { "ky": "Кыргызча, орусча жана англисче", "ru": "Кыргызский, русский и английский", "en": "Kyrgyz, Russian and English" } }
  ]
}
```
- Serve it with `Access-Control-Allow-Origin: https://boogoo.media` (see the template's `_headers`).
- `changes`: newest first, at most 10. The notes are short and written for users.
- `emits` and `consumes` are the events the widget *wants*. What it may actually do is decided by the admin-approved `events` column of its row in the `widgets` table (see section 4).

What the shell does with it: when the version differs from the one a person last saw, the widget's tile gets a "new" mark and Home shows a "What's new" card with the notes in that person's language. Opening the widget or dismissing the card marks it seen. The release check (DEPLOY.md) runs for every new version.

## 2. Messages (frame widgets, via `postMessage`)
Always to `window.parent` with target origin `https://boogoo.media`; only accept messages whose `e.origin === 'https://boogoo.media'`. Every message is `{ type, v: 2, id?, ... }`. With an `id`, the shell answers `{ type: 'boogoo:ack', v: 2, re: id, ok, error? }`.

| Widget → shell | Meaning |
|---|---|
| `boogoo:hello` `{ version? }` | Ready. The shell answers with `boogoo:context` (and records the runtime version) |
| `boogoo:emit` `{ event, data }` | Publish an event (see section 3) |
| `boogoo:subscribe` `{ events: [...] }` | Receive these events while open (only approved ones are delivered) |
| `boogoo:open` `{ widget, path?, params? }` | Open another widget (BooGoo navigates; params arrive in its URL as `?p.<key>=`) |
| `boogoo:notify` `{ badge?: number, text?: {ky,ru,en} }` | Put a badge on this widget's tile; the text shows as a toast when the person is elsewhere in BooGoo |
| `boogoo:track` `{ name, props? }` | Analytics, so every widget is measured like the shell. Only `app_progress`, `app_completed`, `app_abandoned`, `result_viewed`, `share_clicked`, `share_completed`, `error`; the shell stamps `app_id` and version. No personal data in `props` (max 20 keys, strings ≤ 200 chars) |

| Shell → widget | Meaning |
|---|---|
| `boogoo:context` `{ lang, theme, widget }` | On hello, and on every change (language) |
| `boogoo:event` `{ event, data, from }` | A subscribed event happened; `from` is set by the shell, never by the sender |
| `boogoo:ack` `{ re, ok, error? }` | Result of a request that carried an `id` |

Built-in widgets use the same operations in code: `import { bus } from 'src/lib/bus'` → `bus.emit`, `bus.on`, `bus.open`, `bus.notify`.

## 3. Events
- Name: `<widget-id>.<what-happened>` in lowercase, e.g. `qotd.voted`. A widget may only emit events that start with its own id; the shell enforces this.
- `data`: plain JSON, at most 8 KB. **No personal data** (no names, emails or answers): send ids and counts, and let the receiver ask BooGoo for more when that API exists.
- Delivery today: to every open subscriber (built-in widgets, Home cards, the shell, and the frame widget that is open). Later: events are also stored in the person's activity log, so widgets that weren't open can catch up, achievements can be computed, and friends' feeds can show them, all subject to the person's privacy settings.

Current events:
| Event | Emitted by | Data |
|---|---|---|
| `qotd.voted` | Question of the day | `{ pollId }` |

## 4. Permissions (`widgets.events` column)
`{ "emits": ["qotd.voted"], "consumes": ["mandelbrot.place-saved"] }`, set by an admin per widget. The shell drops emits that aren't listed (and replies `ok: false`), and only delivers consumed events. `open` and `notify` are allowed for every widget in the registry. Wildcards: `"consumes": ["qotd.*"]`.

## 5. Language and safety (from v1)
- Language: `?lang=ky|ru|en` on open, plus `boogoo:context` on changes.
- Widgets never get the sign-in session. A widget that needs the user (scores, saved data) waits for bridge v3: permission-checked requests the person approves.
- Only `https://<id>.boogoo.media/` addresses are accepted (database check). Each widget keeps `frame-ancestors 'self' https://boogoo.media`.

## 6. Versioning
The bridge version only goes up. The shell keeps answering older versions: a v1 widget keeps working, it just can't use events. Widgets state `"bridge": 2` in their manifest.
