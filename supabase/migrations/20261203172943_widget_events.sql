-- Which events each widget may send and receive over the BooGoo bus (docs/widget-contract.md).
-- Set by admins; the shell enforces it. Names: <widget-id>.<what-happened>, optional trailing ".*" wildcard for consumes.
alter table public.widgets
  add column events jsonb not null default '{"emits": [], "consumes": []}'
  check (
    jsonb_typeof(events -> 'emits') = 'array' and jsonb_typeof(events -> 'consumes') = 'array'
    and not jsonb_path_exists(events, '$.emits[*] ? (!(@ like_regex "^[a-z0-9-]+\\.[a-z0-9.-]+$"))')
    and not jsonb_path_exists(events, '$.consumes[*] ? (!(@ like_regex "^[a-z0-9-]+\\.([a-z0-9.-]+|\\*)$"))')
  );
update public.widgets set events = '{"emits": ["qotd.voted"], "consumes": []}' where id = 'qotd';
