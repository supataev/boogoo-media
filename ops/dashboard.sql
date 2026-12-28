create table if not exists boogoo_radar.brand_snapshot(
 id int primary key check(id=1),payload jsonb not null, captured timestamptz not null default now()
);
alter table boogoo_radar.brand_snapshot enable row level security;
revoke all on boogoo_radar.brand_snapshot from public,anon,authenticated,service_role;
create table if not exists boogoo_radar.channel_report(
 channel text check(channel in ('threads','instagram')), ending date, followers int, views int, interactions int, reach int, posts int,
 origin text not null default 'manual', updated_at timestamptz not null default now(),
 primary key(channel,ending),check(least(followers,views,interactions,reach,posts)>=0)
);
alter table boogoo_radar.channel_report enable row level security;
revoke all on boogoo_radar.channel_report from public,anon,authenticated,service_role;
create or replace function boogoo_radar.require_owner()
returns void language plpgsql security invoker set search_path='' as $$
declare claims jsonb := current_setting('request.jwt.claims',true)::jsonb;
begin
 if auth.uid() is distinct from 'ef208ed4-e419-4f96-8e0c-4c57fed3180a'::uuid
    or not exists (select 1 from jsonb_array_elements(claims->'amr') m
        where m->>'method'='password' and (m->>'timestamp')::bigint > extract(epoch from now())-1800)
    or not exists (select 1 from auth.sessions s where s.id=(claims->>'session_id')::uuid and s.user_id=auth.uid())
 then raise insufficient_privilege; end if;
end $$;
revoke all on function boogoo_radar.require_owner() from public,anon,authenticated,service_role;
create or replace function public.boogoo_record_channel(network text,period_end date,audience int,impressions int,actions int)
returns void language plpgsql security definer set search_path='' as $$
begin
 perform boogoo_radar.require_owner();
 if network not in ('threads','instagram') or period_end is null or period_end>= (now() at time zone 'UTC')::date or period_end<date '2026-01-01'
 or coalesce(audience,impressions,actions) is null then raise exception 'Invalid period or values'; end if;
 insert into boogoo_radar.channel_report(channel,ending,followers,views,interactions) values(network,period_end,audience,impressions,actions)
 on conflict(channel,ending) do update set followers=excluded.followers, views=excluded.views,interactions=excluded.interactions,updated_at=now()
 where boogoo_radar.channel_report.origin='manual';
 if not found then raise exception 'Protected import'; end if;
end $$;
revoke all on function public.boogoo_record_channel(text,date,int,int,int) from public,anon,authenticated,service_role;
grant execute on function public.boogoo_record_channel(text,date,int,int,int) to authenticated;
-- Supabase-only migration. Requires existing private RADAR and pg_cron.
create or replace function public.boogoo_situation()
returns jsonb language plpgsql security definer set search_path='' as $$
begin
 perform boogoo_radar.require_owner();
 return jsonb_build_object(
 'at',now(),'total',(select count(*) from boogoo_radar.articles),
 'feeds',(select jsonb_agg(jsonb_build_object('name',f.publisher,'lang',f.language,
 'active',coalesce(j.active,false),'last',p.polled_at,'status',p.status,
 'latest',a.latest,'day',a.day,'week',a.week) order by f.id)
 from boogoo_radar.feeds f
 left join cron.job j on j.jobname='boogoo-rss-'||split_part(f.url,'/',3)
 left join lateral (select polled_at,status from boogoo_radar.polls where feed_id=f.id order by polled_at desc limit 1) p on true
 left join lateral (select max(published_at) latest,count(*) filter(where published_at>now()-interval '24 hours') as day,
 count(*) filter(where published_at>now()-interval '7 days') as week from boogoo_radar.articles where feed_id=f.id and published_at<=now()) a on true),
 'brand',(select payload from boogoo_radar.brand_snapshot where id=1),
 'reports',(select jsonb_agg(c order by ending desc) from boogoo_radar.channel_report c),
 'news',(select jsonb_agg(x order by published_at desc) from (select f.publisher,f.language,left(a.headline,350) headline,a.published_at,a.url
 from boogoo_radar.articles a join boogoo_radar.feeds f on f.id=a.feed_id
 where a.published_at between now()-interval '7 days' and now() order by a.published_at desc,a.id desc limit 800) x));
end $$;
revoke all on function public.boogoo_situation() from public,anon,authenticated,service_role;
grant execute on function public.boogoo_situation() to authenticated;
