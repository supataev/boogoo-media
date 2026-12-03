# BooGoo widget template

A widget is its own small site: its own repo, its own Cloudflare Worker, its own address (`<id>.boogoo.media`). Push to the repo and it updates for everyone the next time they open it. BooGoo itself doesn't change.

## Start a widget
1. Copy this folder into a new repo, e.g. `supataev/boogoo-widget-<id>`.
2. In `wrangler.jsonc`, replace `my-widget` (the Worker name and the subdomain).
3. Build the widget in `public/`: plain HTML/JS, or point `assets.directory` at your build output (e.g. `./dist`) and add a build command.
4. Cloudflare → Workers & Pages → Create → Import a repository → this repo → Deploy. The subdomain and certificate are created automatically.
5. Show it in BooGoo, with no BooGoo deploy (an admin runs this in the Supabase SQL Editor; later in the admin dashboard):
   ```sql
   insert into public.widgets (id, kind, src, title, subtitle, icon_path, colors, position, min_role)
   values ('my-widget', 'frame', 'https://my-widget.boogoo.media/',
           '{"ru":"Мой виджет","en":"My widget"}', '{"ru":"Коротко","en":"Short line"}',
           'M4 4h16v16H4z',               -- SVG path data, 24x24, one colour
           '{#6c8cff,#f43f6e}', 50,
           'power');                       -- 'power' = beta testers only; change to 'user' to launch
   ```
   To launch: `update public.widgets set min_role = 'user' where id = 'my-widget';` To hide: `set visible = false`.

## Language (required)
BooGoo speaks Kyrgyz, Russian and English, and every widget must follow the language the person chose in BooGoo:
1. **On open:** BooGoo adds `?lang=ky|ru|en` to the widget's address. Read it first (fall back to `ky`).
2. **While open:** send `{ type: 'boogoo:hello', v: 1 }` to `window.parent` (target origin `https://boogoo.media`). BooGoo answers with `{ type: 'boogoo:context', v: 1, lang, theme }` now and again whenever the language changes. Switch texts without reloading.
3. Set `<html lang>` to match, and make sure Kyrgyz letters (ң ө ү) display correctly in your font.
4. Opened directly (not inside BooGoo), use `?lang` or the phone's language.

`public/index.html` shows the minimal code. The full bridge is `src/lib/bridge.ts` in the BooGoo repo (version 1: language and theme only; later versions add permission-checked requests such as "who is playing" or "save my data").

## Rules
- Addresses must be `https://<something>.boogoo.media/` (the database refuses others).
- The widget can't see the BooGoo sign-in (different site, different storage). If it needs the user (scores, saves), ask for the BooGoo bridge (`postMessage`); it is planned, not built yet.
- Keep `frame-ancestors` in `public/_headers`, so only BooGoo can embed the widget.
- Respect the safe areas (see `index.html`). BooGoo's Home button floats top-centre.
