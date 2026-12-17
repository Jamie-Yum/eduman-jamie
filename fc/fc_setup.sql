-- Funcilitation Card: 함수로만 접근. 진행자 인증은 lp__admin_ok(관리자 비밀번호)

create table if not exists fc_sessions (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  title text not null default '',
  state jsonb not null default '{}',
  custom jsonb not null default '[]',
  created_at timestamptz not null default now()
);
create table if not exists fc_notes (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references fc_sessions(id) on delete cascade,
  round int not null,
  topic text not null default '',
  client text not null,
  name text not null default '',
  body text not null default '',
  created_at timestamptz not null default now(),
  unique (session_id, round, client)
);
alter table fc_sessions enable row level security;
alter table fc_notes enable row level security;
revoke all on fc_sessions, fc_notes from anon, authenticated;

-- 참여자: 지금 카드 (now = 서버 시각, 타이머 보정용)
create or replace function fc_join(p_code text) returns jsonb
language sql security definer set search_path = public as $$
  select jsonb_build_object('title', title, 'state', state, 'now', now()) from fc_sessions where code = p_code;
$$;

-- 참여자: 이번 카드에 대한 한 줄 (라운드당 1개, 다시 쓰면 교체)
create or replace function fc_note(p_code text, p_client text, p_name text, p_round int, p_body text) returns boolean
language plpgsql security definer set search_path = public as $$
declare s fc_sessions;
begin
  select * into s from fc_sessions where code = p_code;
  if s.id is null then raise exception 'not found'; end if;
  if coalesce(length(p_client), 0) not between 8 and 64 then raise exception 'bad client'; end if;
  if (select count(*) from fc_notes where session_id = s.id) > 5000 then raise exception 'full'; end if;
  if coalesce(trim(p_body), '') = '' then
    delete from fc_notes where session_id = s.id and round = p_round and client = p_client; return true;
  end if;
  insert into fc_notes(session_id, round, topic, client, name, body)
  values (s.id, p_round, left(coalesce(s.state->>'topic', ''), 300), p_client, left(coalesce(p_name, ''), 30), left(p_body, 500))
  on conflict (session_id, round, client) do update set body = excluded.body, name = excluded.name;
  return true;
end $$;

create or replace function fc_mine(p_code text, p_client text) returns jsonb
language sql security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('round', n.round, 'topic', n.topic, 'body', n.body) order by n.round desc), '[]')
  from fc_notes n join fc_sessions s on s.id = n.session_id where s.code = p_code and n.client = p_client;
$$;

-- 진행자
create or replace function fc_host(p_admin text, p_op text, p_data jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v_code text; v_id uuid; i int := 0;
begin
  if not lp__admin_ok(p_admin) then raise exception 'not admin'; end if;
  if p_op = 'list' then
    return coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'code', s.code, 'title', s.title, 'created_at', s.created_at,
      'rounds', coalesce((s.state->>'round')::int, 0),
      'people', (select count(distinct client) from fc_notes where session_id = s.id)) order by s.created_at desc)
      from fc_sessions s), '[]');
  elsif p_op = 'create' then
    loop
      v_code := lpad((floor(random() * 10000))::int::text, 4, '0');
      exit when not exists (select 1 from fc_sessions where code = v_code);
      i := i + 1; if i > 50 then raise exception 'no code'; end if;
    end loop;
    insert into fc_sessions(code, title) values (v_code, left(coalesce(p_data->>'title', ''), 100)) returning id into v_id;
    return jsonb_build_object('id', v_id, 'code', v_code);
  elsif p_op = 'get' then
    return (select jsonb_build_object('session', to_jsonb(s), 'now', now(),
      'notes', coalesce((select jsonb_agg(jsonb_build_object('round', n.round, 'topic', n.topic, 'name', n.name, 'body', n.body, 'at', n.created_at, 'likes', (select count(*) from fc_likes l where l.note_id = n.id)) order by n.round desc, n.created_at)
        from fc_notes n where n.session_id = s.id), '[]'))
      from fc_sessions s where s.id = (p_data->>'id')::uuid);
  elsif p_op = 'state' then
    -- timer=true 이면 서버 시각으로 시작 시각 기록
    update fc_sessions set state = (p_data->'state') || case when (p_data->>'timer')::boolean then jsonb_build_object('started_at', now()) else '{}'::jsonb end
    where id = (p_data->>'id')::uuid;
    return 'true';
  elsif p_op = 'custom' then
    update fc_sessions set custom = coalesce(p_data->'custom', '[]') where id = (p_data->>'id')::uuid;
    return 'true';
  elsif p_op = 'delete' then
    delete from fc_sessions where id = (p_data->>'id')::uuid;
    return 'true';
  end if;
  raise exception 'bad op';
end $$;

grant execute on function fc_join(text), fc_note(text,text,text,int,text), fc_mine(text,text), fc_host(text,text,jsonb) to anon, authenticated;
