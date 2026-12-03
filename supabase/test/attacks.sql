-- Run after stubs + schema + seed. Each check prints PASS or FAIL.
\set ON_ERROR_STOP 0
insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'a@test.local', '{"full_name":"Alice"}'),
  ('22222222-2222-2222-2222-222222222222', 'b@test.local', '{}');
select case when count(*) = 2 then 'PASS profiles created by trigger' else 'FAIL profiles' end from public.profiles;

create temp table t(today bigint, today_opt bigint, other_opt bigint, past bigint, past_opt bigint, future bigint);
grant all on t to anon, authenticated;
insert into t select
  (select id from polls where publish_on = private.app_today()),
  (select min(o.id) from poll_options o join polls p on p.id=o.poll_id where p.publish_on = private.app_today()),
  (select min(o.id) from poll_options o join polls p on p.id=o.poll_id where p.publish_on = private.app_today()-1),
  (select id from polls where publish_on = private.app_today()-3),
  (select min(o.id) from poll_options o join polls p on p.id=o.poll_id where p.publish_on = private.app_today()-3),
  (select id from polls where publish_on = private.app_today()+1);

-- anon
set role anon; select set_config('request.jwt.claim.sub', '', false);
select case when count(*) = 5 then 'PASS anon sees 5 published polls, not the future one' else 'FAIL anon polls '||count(*) end from polls;
do $$ begin insert into votes (poll_id, option_id) select today, today_opt from t; raise notice 'FAIL anon voted';
exception when others then raise notice 'PASS anon cannot vote (%)', sqlerrm; end $$;
select case when count(*) = 0 then 'PASS anon gets no results for an open poll' else 'FAIL anon results' end from poll_results((select today from t));
select case when count(*) > 0 then 'PASS anon sees results of a closed poll' else 'FAIL closed results' end from poll_results((select past from t));
reset role;

-- Alice
set role authenticated; select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select case when count(*) = 0 then 'PASS no results before voting' else 'FAIL results before voting' end from poll_results((select today from t));
select case when total is null then 'PASS feed hides total before voting' else 'FAIL feed total' end from poll_feed() where id = (select today from t);
do $$ begin insert into votes (poll_id, option_id) select today, other_opt from t; raise notice 'FAIL option of another poll accepted';
exception when others then raise notice 'PASS option from another poll rejected (%)', sqlerrm; end $$;
do $$ begin insert into votes (poll_id, option_id, user_id) select today, today_opt, '22222222-2222-2222-2222-222222222222' from t; raise notice 'FAIL voted as someone else';
exception when others then raise notice 'PASS cannot vote as someone else (%)', sqlerrm; end $$;
do $$ begin insert into votes (poll_id, option_id) select past, past_opt from t; raise notice 'FAIL voted on a closed poll';
exception when others then raise notice 'PASS closed poll rejects votes (%)', sqlerrm; end $$;
do $$ begin insert into votes (poll_id, option_id) select future, (select id from poll_options where poll_id = t.future limit 1) from t; raise notice 'FAIL voted on a future poll';
exception when others then raise notice 'PASS future poll rejects votes (%)', sqlerrm; end $$;
insert into votes (poll_id, option_id) select today, today_opt from t;
select 'PASS first vote accepted';
do $$ begin insert into votes (poll_id, option_id) select today, today_opt + 1 from t; raise notice 'FAIL second vote accepted';
exception when others then raise notice 'PASS second vote rejected (%)', sqlerrm; end $$;
do $$ begin update votes set option_id = option_id + 1; raise notice 'FAIL update allowed';
exception when others then raise notice 'PASS vote cannot be changed (%)', sqlerrm; end $$;
do $$ begin delete from votes; raise notice 'FAIL delete allowed';
exception when others then raise notice 'PASS vote cannot be deleted (%)', sqlerrm; end $$;
select case when sum(votes) = 1 then 'PASS results visible after voting' else 'FAIL results after voting' end from poll_results((select today from t));
select case when total = 1 and my_option_id is not null then 'PASS feed shows my vote and total' else 'FAIL feed after vote' end from poll_feed() where id = (select today from t);
do $$ begin insert into polls (question, kind, publish_on) values ('{"ru":"x"}', 'yes_no', '2030-01-01'); raise notice 'FAIL non-admin created a poll';
exception when others then raise notice 'PASS non-admin cannot create polls (%)', sqlerrm; end $$;
reset role;

-- Bob cannot see Alice's vote row
set role authenticated; select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
select case when count(*) = 0 then 'PASS others'' votes are invisible' else 'FAIL can read others'' votes' end from votes;
select case when count(*) = 0 then 'PASS Bob sees no results before voting' else 'FAIL Bob results' end from poll_results((select today from t));
reset role;

-- ---------- roles ----------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'owner@test.local'),
  ('00000000-0000-0000-0000-00000000000b', 'admin@test.local');
insert into user_roles (user_id, role) values ('00000000-0000-0000-0000-00000000000a', 'owner');

set role authenticated; select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select case when my_role() = 'user' then 'PASS new user has role user' else 'FAIL default role' end;
do $$ begin perform set_user_role('22222222-2222-2222-2222-222222222222', 'power'); raise notice 'FAIL user promoted someone';
exception when others then raise notice 'PASS a user cannot change roles (%)', sqlerrm; end $$;
do $$ begin insert into user_roles (user_id, role) values ('11111111-1111-1111-1111-111111111111', 'owner'); raise notice 'FAIL user wrote own role';
exception when others then raise notice 'PASS a user cannot write the roles table (%)', sqlerrm; end $$;
reset role;

-- owner promotes B to admin
set role authenticated; select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
select set_user_role('00000000-0000-0000-0000-00000000000b', 'admin');
select case when (select role from user_roles where user_id = '00000000-0000-0000-0000-00000000000b') = 'admin' then 'PASS owner can make an admin' else 'FAIL owner->admin' end;
do $$ begin perform set_user_role('11111111-1111-1111-1111-111111111111', 'owner'); raise notice 'FAIL owner created a second owner via function';
exception when others then raise notice 'PASS nobody can grant owner in the app (%)', sqlerrm; end $$;
reset role;

-- admin B
set role authenticated; select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
select set_user_role('11111111-1111-1111-1111-111111111111', 'power');
select case when (select role from user_roles where user_id = '11111111-1111-1111-1111-111111111111') = 'power' then 'PASS admin can make a power user' else 'FAIL admin->power' end;
do $$ begin perform set_user_role('22222222-2222-2222-2222-222222222222', 'admin'); raise notice 'FAIL admin made another admin';
exception when others then raise notice 'PASS admin cannot make admins (%)', sqlerrm; end $$;
do $$ begin perform set_user_role('00000000-0000-0000-0000-00000000000a', 'user'); raise notice 'FAIL admin demoted the owner';
exception when others then raise notice 'PASS admin cannot demote the owner (%)', sqlerrm; end $$;
do $$ begin perform set_user_role('00000000-0000-0000-0000-00000000000b', 'owner'); raise notice 'FAIL admin changed own role';
exception when others then raise notice 'PASS cannot change your own role (%)', sqlerrm; end $$;
select case when count(*) >= 2 then 'PASS admin sees role history' else 'FAIL history' end from role_changes;
insert into polls (question, kind, publish_on) values ('{"ru":"Тест"}', 'yes_no', '2030-01-01');
select 'PASS admin can create a poll';
select case when count(*) = 1 then 'PASS admin sees future polls' else 'FAIL admin future' end from polls where publish_on = '2030-01-01';
reset role;

-- power user A still cannot write polls or read the history
set role authenticated; select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
do $$ begin insert into polls (question, kind, publish_on) values ('{"ru":"x"}', 'yes_no', '2031-01-01'); raise notice 'FAIL power user created a poll';
exception when others then raise notice 'PASS power user cannot create polls (%)', sqlerrm; end $$;
select case when count(*) = 0 then 'PASS power user cannot read role history' else 'FAIL power reads history' end from role_changes;
select case when count(*) = 1 then 'PASS power user sees only own role row' else 'FAIL roles visible '||count(*) end from user_roles;
reset role;

-- ---------- widget registry ----------
insert into widgets (id, kind, src, title, min_role, visible) values
  ('beta-game', 'frame', 'https://game.boogoo.media/', '{"ru":"Игра"}', 'power', true),
  ('hidden-one', 'frame', 'https://x.boogoo.media/', '{"ru":"Скрыт"}', 'user', false);
set role anon; select set_config('request.jwt.claim.sub', '', false);
select case when string_agg(id, ',' order by position) = 'qotd,mandelbrot' then 'PASS anon sees only public widgets' else 'FAIL anon widgets: '||string_agg(id, ',') end from widgets;
reset role;
set role authenticated; select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select case when count(*) filter (where id = 'beta-game') = 1 and count(*) filter (where id = 'hidden-one') = 0 then 'PASS power user sees the beta widget, not the hidden one' else 'FAIL power widgets' end from widgets;
do $$ begin update widgets set src = 'https://evil.example/' where id = 'mandelbrot'; if found then raise notice 'FAIL power user edited a widget'; else raise notice 'PASS power user cannot edit widgets'; end if;
exception when others then raise notice 'PASS power user cannot edit widgets (%)', sqlerrm; end $$;
reset role;
set role authenticated; select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
select case when count(*) = 4 then 'PASS admin sees all widgets incl. hidden' else 'FAIL admin widgets '||count(*) end from widgets;
do $$ begin update widgets set src = 'https://evil.example/' where id = 'mandelbrot'; raise notice 'FAIL foreign src accepted';
exception when others then raise notice 'PASS only boogoo.media sources allowed (%)', sqlerrm; end $$;
do $$ begin update widgets set icon_path = 'M0 0"/><script>alert(1)</script>' where id = 'mandelbrot'; raise notice 'FAIL markup in icon accepted';
exception when others then raise notice 'PASS icon must be plain path data (%)', sqlerrm; end $$;
update widgets set position = 25 where id = 'mandelbrot';
select 'PASS admin can reorder widgets';
reset role;

-- ---------- widget events ----------
set role authenticated; select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
select case when (select events from widgets where id = 'qotd') = '{"emits": ["qotd.voted"], "consumes": []}'::jsonb then 'PASS qotd may emit qotd.voted' else 'FAIL qotd events' end;
do $$ begin update widgets set events = '{"emits": ["Bad Name"], "consumes": []}' where id = 'mandelbrot'; raise notice 'FAIL bad event name accepted';
exception when others then raise notice 'PASS event names are validated (%)', sqlerrm; end $$;
update widgets set events = '{"emits": ["mandelbrot.place-saved"], "consumes": ["qotd.*"]}' where id = 'mandelbrot';
select 'PASS admin can grant events incl. wildcard';
reset role;
set role authenticated; select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
do $$ begin update widgets set events = '{"emits": ["qotd.voted"], "consumes": ["qotd.*"]}' where id = 'mandelbrot'; if found then raise notice 'FAIL power user changed events'; else raise notice 'PASS power user cannot change events'; end if;
exception when others then raise notice 'PASS power user cannot change events (%)', sqlerrm; end $$;
reset role;

-- ---------- analytics events ----------
set role anon; select set_config('request.jwt.claim.sub', '', false);
insert into events (name, anon_id, session_id, locale, props) values ('session_started', gen_random_uuid(), gen_random_uuid(), 'ky', '{"source":"direct"}');
select 'PASS anon can record an event';
select case when count(*) = 0 then 'PASS anon cannot read events' else 'FAIL anon reads events' end from events;
do $$ begin insert into events (name, anon_id, session_id, user_id) values ('x_y', gen_random_uuid(), gen_random_uuid(), '11111111-1111-1111-1111-111111111111'); raise notice 'FAIL event attributed to someone else';
exception when others then raise notice 'PASS cannot attribute an event to another user (%)', sqlerrm; end $$;
do $$ begin insert into events (name, anon_id, session_id, props) values ('big', gen_random_uuid(), gen_random_uuid(), jsonb_build_object('x', repeat('a', 5000))); raise notice 'FAIL oversized props accepted';
exception when others then raise notice 'PASS props are size-limited (%)', sqlerrm; end $$;
do $$ begin insert into events (name, anon_id, session_id) values ('Bad Name', gen_random_uuid(), gen_random_uuid()); raise notice 'FAIL bad event name accepted';
exception when others then raise notice 'PASS event names are validated (%)', sqlerrm; end $$;
reset role;
set role authenticated; select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
insert into events (name, anon_id, session_id) values ('app_completed', gen_random_uuid(), gen_random_uuid());
select case when (select user_id from events where name = 'app_completed' order by id desc limit 1) is null
  then 'PASS signed-in user can record (user_id filled by the server, hidden from them)' else 'FAIL user sees events' end;
select case when count(*) = 0 then 'PASS non-admin cannot read events' else 'FAIL non-admin reads events' end from events;
reset role;
select case when (select user_id from events where name = 'app_completed' order by id desc limit 1) = '11111111-1111-1111-1111-111111111111'
  then 'PASS server filled user_id from the sign-in' else 'FAIL user_id not filled' end;
set role authenticated; select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
select case when count(*) >= 2 then 'PASS admin can read events' else 'FAIL admin read' end from events;
reset role;

-- ---------- analytics beacon ----------
set role anon; select set_config('request.jwt.claim.sub', '', false);
select track_beacon(json_build_array(json_build_object('name', 'app_viewed', 'anon_id', gen_random_uuid(), 'session_id', gen_random_uuid(), 'app_id', 'qotd', 'user_id', '11111111-1111-1111-1111-111111111111'))::text);
reset role;
select case when (select user_id from events where name = 'app_viewed' order by id desc limit 1) is null
  then 'PASS beacon records anonymously and ignores user_id in the payload' else 'FAIL beacon set user_id' end;
set role anon;
do $$ begin perform track_beacon(repeat('x', 70000)); raise notice 'FAIL oversized beacon accepted';
exception when others then raise notice 'PASS beacon size is limited (%)', sqlerrm; end $$;
do $$ begin perform track_beacon(json_build_array(json_build_object('name', 'Bad Name', 'anon_id', gen_random_uuid(), 'session_id', gen_random_uuid()))::text); raise notice 'FAIL beacon bypassed checks';
exception when others then raise notice 'PASS beacon rows get the same checks (%)', sqlerrm; end $$;
reset role;
