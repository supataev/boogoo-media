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

## Rules
- Addresses must be `https://<something>.boogoo.media/` (the database refuses others).
- The widget can't see the BooGoo sign-in (different site, different storage). If it needs the user (scores, saves), ask for the BooGoo bridge (`postMessage`); it is planned, not built yet.
- Keep `frame-ancestors` in `public/_headers`, so only BooGoo can embed the widget.
- Respect the safe areas (see `index.html`). BooGoo's Home button floats top-centre.
