-- sendBeacon endpoint for analytics when a page is closing. Browsers only deliver "simple" requests
-- then (no custom headers, text/plain body), so the events arrive as text and the key travels in the URL.
-- Runs with the caller's rights (anon): the same column grants, RLS and checks as normal inserts;
-- user_id is never taken from the payload, so beacon events are always anonymous.
create or replace function public.track_beacon(text) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  arr jsonb;
  r jsonb;
begin
  if length($1) > 64000 then raise exception 'payload too large'; end if;
  arr := $1::jsonb;
  if jsonb_typeof(arr) <> 'array' or jsonb_array_length(arr) > 50 then raise exception 'bad payload'; end if;
  for r in select value from jsonb_array_elements(arr) loop
    insert into public.events (client_at, name, anon_id, session_id, locale, app_id, app_version, ref_id, device_class, pwa, shell_version, props)
    values ((r ->> 'client_at')::timestamptz, r ->> 'name', (r ->> 'anon_id')::uuid, (r ->> 'session_id')::uuid, r ->> 'locale',
            r ->> 'app_id', r ->> 'app_version', r ->> 'ref_id', r ->> 'device_class', (r ->> 'pwa')::boolean, r ->> 'shell_version',
            coalesce(r -> 'props', '{}'));
  end loop;
end $$;
revoke execute on function public.track_beacon(text) from public;
grant execute on function public.track_beacon(text) to anon, authenticated;
