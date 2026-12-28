-- Supabase-only migration. Requires existing private RADAR and pg_cron.
create or replace function public.boogoo_situation()
returns jsonb language plpgsql security definer set search_path='' as $$
declare claims jsonb := current_setting('request.jwt.claims',true)::jsonb;
begin
 if auth.uid() is distinct from 'ef208ed4-e419-4f96-8e0c-4c57fed3180a'::uuid
    or not exists (select 1 from jsonb_array_elements(claims->'amr') m
        where m->>'method'='password' and (m->>'timestamp')::bigint > extract(epoch from now())-1800)
    or not exists (select 1 from auth.sessions s where s.id=(claims->>'session_id')::uuid and s.user_id=auth.uid())
 then raise insufficient_privilege; end if;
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
 'news',(select jsonb_agg(x) from (select f.publisher,f.language,a.headline,a.published_at
 from boogoo_radar.articles a join boogoo_radar.feeds f on f.id=a.feed_id
 where a.published_at between now()-interval '7 days' and now() order by a.published_at desc,a.id desc limit 15) x));
end $$;
revoke all on function public.boogoo_situation() from public,anon,authenticated,service_role;
grant execute on function public.boogoo_situation() to authenticated;
