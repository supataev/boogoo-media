-- boogoo.media: core schema (profiles, ranked roles) + Question of the day.
-- Live migration 20261128233627. It replaced the first two live migrations (20261128233442 core_roles_qotd,
-- 20261128233457 seed_sample_polls), which had the same tables without the private helper schema.
-- Every database change is a new file in this folder, applied in order; never edit an applied file.
-- Every rule that matters is enforced here, not in the app.

create extension if not exists pgcrypto with schema extensions;

-- Helpers used inside RLS policies live in `private`, which the Supabase API does not expose,
-- so they can't be called as /rpc endpoints. The API roles may still execute them (policies need that).
create schema if not exists private;
grant usage on schema private to anon, authenticated;

-- "Today" is the date in Bishkek. One place to change it.
create or replace function private.app_today() returns date
language sql stable set search_path = '' as $$ select (now() at time zone 'Asia/Bishkek')::date $$;

------------------------------------------------------------------ profiles
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 60),
  avatar_url   text,
  created_at   timestamptz not null default now()
);
alter table public.profiles enable row level security;

create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profiles: update own" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Create a profile when someone signs up (Google gives name + picture).
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name',
                  split_part(new.email, '@', 1)), 60),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

------------------------------------------------------------------ roles
-- Ranked roles: the enum order IS the rank, so `role >= 'admin'` means admin or owner.
--   user  : everyone who signs up (no row needed)
--   power : trusted members (extra features later, e.g. propose polls, moderate the forum)
--   admin : runs the site (admin dashboard, polls, can promote users to power)
--   owner : Eldar; can grant and remove admins. Set only in the SQL Editor (see the bottom of this file).
create type public.app_role as enum ('user', 'power', 'admin', 'owner');

create table public.user_roles (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  role       public.app_role not null,
  granted_by uuid references auth.users (id) on delete set null,
  granted_at timestamptz not null default now()
);
create index user_roles_granted_by_idx on public.user_roles (granted_by);
alter table public.user_roles enable row level security;

-- Every change of role, for the admin dashboard's history. Written only by set_user_role().
create table public.role_changes (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  old_role   public.app_role not null,
  new_role   public.app_role not null,
  changed_by uuid references auth.users (id) on delete set null,
  changed_at timestamptz not null default now()
);
create index role_changes_user_idx on public.role_changes (user_id);
create index role_changes_changed_by_idx on public.role_changes (changed_by);
alter table public.role_changes enable row level security;

create or replace function public.my_role() returns public.app_role
language sql stable security definer set search_path = '' as $$
  select coalesce((select role from public.user_roles where user_id = auth.uid()), 'user'::public.app_role)
$$;
create or replace function private.has_role(min_role public.app_role) returns boolean
language sql stable security definer set search_path = '' as $$ select public.my_role() >= min_role $$;
create or replace function private.is_admin() returns boolean
language sql stable set search_path = '' as $$ select private.has_role('admin') $$;
revoke execute on function public.my_role() from public, anon;
grant  execute on function public.my_role() to authenticated;

-- You can read your own role; admins and the owner can read everyone's (for the dashboard).
create policy "roles: read own or staff" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()) or (select private.has_role('admin')));
create policy "role history: staff" on public.role_changes
  for select to authenticated using ((select private.has_role('admin')));
-- No insert/update/delete policies: roles change only through set_user_role().

-- Change someone's role. Rules:
--  * only admins and the owner may call it;
--  * you can only touch users ranked below you, and only give roles below your own
--    (admin: user <-> power; owner: user <-> power <-> admin);
--  * nobody can make an owner or change their own role here.
create or replace function public.set_user_role(target uuid, new_role public.app_role)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me public.app_role := public.my_role();
  cur public.app_role := coalesce((select role from public.user_roles where user_id = target), 'user');
begin
  if auth.uid() is null or me < 'admin' then raise exception 'not allowed' using errcode = '42501'; end if;
  if target = auth.uid() then raise exception 'cannot change your own role' using errcode = '42501'; end if;
  if cur >= me or new_role >= me then raise exception 'not allowed for this role' using errcode = '42501'; end if;
  if not exists (select 1 from auth.users where id = target) then raise exception 'no such user'; end if;
  if cur = new_role then return; end if;

  if new_role = 'user' then delete from public.user_roles where user_id = target;
  else
    insert into public.user_roles (user_id, role, granted_by) values (target, new_role, auth.uid())
    on conflict (user_id) do update set role = excluded.role, granted_by = excluded.granted_by, granted_at = now();
  end if;
  insert into public.role_changes (user_id, old_role, new_role, changed_by) values (target, cur, new_role, auth.uid());
end $$;
revoke execute on function public.set_user_role(uuid, public.app_role) from public, anon;
grant  execute on function public.set_user_role(uuid, public.app_role) to authenticated;

------------------------------------------------------------------ polls
create table public.polls (
  id         bigint generated always as identity primary key,
  question   jsonb not null check (question ? 'ru'),            -- {"ru": "...", "en": "..."}
  kind       text  not null check (kind in ('yes_no', 'choice', 'scale')),
  publish_on date  not null unique,
  closes_at  timestamptz,                                        -- null = closes when the next poll starts
  created_at timestamptz not null default now()
);

create table public.poll_options (
  id       bigint generated always as identity primary key,
  poll_id  bigint not null references public.polls (id) on delete cascade,
  label    jsonb  not null check (label ? 'ru'),
  position int    not null,
  unique (poll_id, position),
  unique (poll_id, id)                                           -- target of the votes FK below
);

create table public.votes (
  poll_id    bigint not null references public.polls (id) on delete cascade,
  user_id    uuid   not null default auth.uid() references auth.users (id) on delete cascade,
  option_id  bigint not null,
  created_at timestamptz not null default now(),
  primary key (poll_id, user_id),                                -- ONE vote per user per poll
  foreign key (poll_id, option_id) references public.poll_options (poll_id, id)  -- option must belong to the poll
);
create index votes_user_idx on public.votes (user_id);
create index votes_poll_option_idx on public.votes (poll_id, option_id);

alter table public.polls        enable row level security;
alter table public.poll_options enable row level security;
alter table public.votes        enable row level security;

-- When does a poll stop accepting votes? Its closes_at, or else the start of the next poll's day.
create or replace function private.poll_closes_at(p public.polls) returns timestamptz
language sql stable security definer set search_path = '' as $$
  select coalesce(
    p.closes_at,
    (select (min(n.publish_on)::timestamp) at time zone 'Asia/Bishkek'
       from public.polls n where n.publish_on > p.publish_on)
  )
$$;

create or replace function private.poll_is_open(pid bigint) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.polls p
     where p.id = pid
       and p.publish_on <= private.app_today()
       and (private.poll_closes_at(p) is null or now() < private.poll_closes_at(p))
  )
$$;

-- Polls: everyone sees published ones; future ones stay hidden. Admins see and write all.
create policy "polls: read published" on public.polls
  for select to anon, authenticated using (publish_on <= (select private.app_today()) or (select private.is_admin()));
create policy "polls: admin insert" on public.polls
  for insert to authenticated with check ((select private.is_admin()));
create policy "polls: admin update" on public.polls
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "polls: admin delete" on public.polls
  for delete to authenticated using ((select private.is_admin()));

create policy "options: read published" on public.poll_options
  for select to anon, authenticated using (
    exists (select 1 from public.polls p where p.id = poll_id
             and (p.publish_on <= (select private.app_today()) or (select private.is_admin()))));
create policy "options: admin insert" on public.poll_options
  for insert to authenticated with check ((select private.is_admin()));
create policy "options: admin update" on public.poll_options
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "options: admin delete" on public.poll_options
  for delete to authenticated using ((select private.is_admin()));

-- Votes: insert your own, only while the poll is open. Read only your own. No update, no delete.
create policy "votes: insert own while open" on public.votes
  for insert to authenticated
  with check (user_id = (select auth.uid()) and private.poll_is_open(poll_id));
create policy "votes: read own" on public.votes
  for select to authenticated using (user_id = (select auth.uid()));

revoke execute on all functions in schema private from public;
grant  execute on all functions in schema private to anon, authenticated;

------------------------------------------------------------------ table grants
-- Supabase grants every new public table to anon/authenticated by default. Start from nothing
-- and grant only what the app uses; RLS then decides which rows.
revoke all on public.profiles, public.user_roles, public.role_changes,
              public.polls, public.poll_options, public.votes from anon, authenticated;
grant  select, update (display_name, avatar_url) on public.profiles to authenticated;
grant  select on public.user_roles, public.role_changes to authenticated;
grant  select on public.polls, public.poll_options to anon, authenticated;
grant  insert, update, delete on public.polls, public.poll_options to authenticated;  -- RLS: admins only
grant  select on public.votes to authenticated;
-- Only these columns may be sent; user_id defaults to auth.uid() and created_at to the server's time.
grant  insert (poll_id, option_id) on public.votes to authenticated;

------------------------------------------------------------------ results
-- Counts per option. Returned only to someone who voted on the poll, or after it closed.
-- Anyone else gets zero rows (the app shows "answer to see results").
create or replace function public.poll_results(pid bigint)
returns table (option_id bigint, votes bigint)
language sql stable security definer set search_path = '' as $$
  select o.id, count(v.user_id)
    from public.poll_options o
    left join public.votes v on v.option_id = o.id and v.poll_id = o.poll_id
   where o.poll_id = pid
     and exists (select 1 from public.polls p where p.id = pid and p.publish_on <= private.app_today())
     and (
       exists (select 1 from public.votes mine where mine.poll_id = pid and mine.user_id = auth.uid())
       or not private.poll_is_open(pid)
       or private.is_admin()
     )
   group by o.id, o.position
   order by o.position
$$;

-- List for the app: published polls, newest first, with my vote and whether it's open.
create or replace function public.poll_feed(lim int default 30, before date default null)
returns table (id bigint, question jsonb, kind text, publish_on date,
               is_open boolean, my_option_id bigint, total bigint)
language sql stable security definer set search_path = '' as $$
  select p.id, p.question, p.kind, p.publish_on,
         private.poll_is_open(p.id),
         (select v.option_id from public.votes v where v.poll_id = p.id and v.user_id = auth.uid()),
         -- the total is part of the result, so it is hidden under the same rule
         case when exists (select 1 from public.votes m where m.poll_id = p.id and m.user_id = auth.uid())
                   or not private.poll_is_open(p.id)
              then (select count(*) from public.votes v where v.poll_id = p.id) end
    from public.polls p
   where p.publish_on <= private.app_today()
     and (before is null or p.publish_on < before)
   order by p.publish_on desc
   limit least(greatest(lim, 1), 100)
$$;

revoke execute on function public.poll_results(bigint), public.poll_feed(int, date) from public;
grant  execute on function public.poll_results(bigint), public.poll_feed(int, date) to anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

------------------------------------------------------------------ owner (run once, by hand)
-- After Eldar signs in for the first time, make him the owner in the SQL Editor:
--   insert into public.user_roles (user_id, role)
--   select id, 'owner' from auth.users where email = '<eldar's sign-in email>'
--   on conflict (user_id) do update set role = 'owner';
