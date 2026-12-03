-- Widget registry: which icons the home screen shows, in what order, and to whom.
-- Changes here reach every user at their next app start, with no deploy.
--   kind 'native' = code inside the shell (the row only controls order, visibility and title)
--   kind 'frame'  = a separate site shown full screen, e.g. https://mandelbrot.boogoo.media/
create table public.widgets (
  id         text primary key check (id ~ '^[a-z0-9][a-z0-9-]{1,39}$'),
  kind       text not null check (kind in ('native', 'frame')),
  -- Frame widgets may only come from boogoo.media or one of its subdomains (or a same-site path).
  src        text check (
               (kind = 'native' and src is null) or
               (kind = 'frame' and src ~ '^(/apps/[a-z0-9-]+/|https://([a-z0-9-]+\.)?boogoo\.media/)')),
  title      jsonb not null check (title ? 'ru'),
  subtitle   jsonb,
  icon_path  text check (icon_path ~ '^[MmLlHhVvCcSsQqTtAaZz0-9 ,.\-]+$' and char_length(icon_path) <= 4000),
  colors     text[] not null default '{#6c8cff,#f43f6e}'
             check (array_length(colors, 1) = 2 and colors[1] ~ '^#[0-9a-fA-F]{6}$' and colors[2] ~ '^#[0-9a-fA-F]{6}$'),
  position   int not null default 100,
  visible    boolean not null default true,
  -- Who sees it: 'user' = everyone (also signed-out visitors); 'power'/'admin' = beta testing.
  min_role   public.app_role not null default 'user',
  updated_at timestamptz not null default now()
);
alter table public.widgets enable row level security;

create policy "widgets: read visible" on public.widgets
  for select to anon, authenticated
  using ((visible and (min_role = 'user' or (select private.has_role(min_role)))) or (select private.is_admin()));
create policy "widgets: admin insert" on public.widgets
  for insert to authenticated with check ((select private.is_admin()));
create policy "widgets: admin update" on public.widgets
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "widgets: admin delete" on public.widgets
  for delete to authenticated using ((select private.is_admin()));

revoke all on public.widgets from anon, authenticated;
grant select on public.widgets to anon, authenticated;
grant insert, update, delete on public.widgets to authenticated;  -- RLS: admins only

create or replace function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$ begin new.updated_at := now(); return new; end $$;
create trigger widgets_touch before update on public.widgets
  for each row execute function private.touch_updated_at();

insert into public.widgets (id, kind, src, title, subtitle, icon_path, colors, position) values
  ('qotd', 'native', null,
   '{"ru":"Вопрос дня","en":"Question of the day"}', '{"ru":"Один вопрос каждый день","en":"One question every day"}',
   null, '{#ff8a4c,#f43f6e}', 10),
  ('mandelbrot', 'frame', '/apps/mandelbrot/',
   '{"ru":"Мандельброт","en":"Mandelbrot"}', '{"ru":"Бесконечный фрактал","en":"Infinite fractal"}',
   null, '{#1b1f5e,#e0458b}', 20);
revoke execute on function private.touch_updated_at() from public, anon, authenticated;
