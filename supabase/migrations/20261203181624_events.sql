-- Product analytics (PRD "Analytics events", decision T1 option a: our own table).
-- Pseudonymous: anon_id is a random id per browser; user_id is filled by the server from the
-- sign-in, never by the client. No names, emails, answers or raw birth dates in props.
create table public.events (
  id           bigint generated always as identity primary key,
  at           timestamptz not null default now(),          -- server time (truth for KPIs)
  client_at    timestamptz,                                -- phone time, for ordering within a session
  name         text not null check (name ~ '^[a-z][a-z0-9_]{1,40}$'),
  anon_id      uuid not null,
  session_id   uuid not null,
  user_id      uuid default auth.uid() references auth.users (id) on delete set null,
  locale       text check (locale in ('ky', 'ru', 'en')),
  app_id       text check (app_id ~ '^[a-z0-9][a-z0-9-]{1,39}$'),
  app_version  text check (char_length(app_version) <= 40),
  ref_id       text check (char_length(ref_id) <= 64),
  device_class text check (device_class in ('low', 'mid', 'high')),
  pwa          boolean,
  shell_version text check (char_length(shell_version) <= 60),
  props        jsonb not null default '{}'
               check (jsonb_typeof(props) = 'object' and pg_column_size(props) <= 2048)
);
create index events_name_at_idx on public.events (name, at);
create index events_anon_at_idx on public.events (anon_id, at);
create index events_user_idx on public.events (user_id) where user_id is not null;
alter table public.events enable row level security;

-- Anyone may record events; only these columns, so user_id always comes from auth.uid().
create policy "events: insert own" on public.events
  for insert to anon, authenticated with check (user_id is null or user_id = (select auth.uid()));
-- Only admins read them (admin dashboard, KPI queries).
create policy "events: admins read" on public.events
  for select to authenticated using ((select private.is_admin()));

revoke all on public.events from anon, authenticated;
grant insert (client_at, name, anon_id, session_id, locale, app_id, app_version, ref_id, device_class, pwa, shell_version, props)
  on public.events to anon, authenticated;
grant select on public.events to authenticated;
