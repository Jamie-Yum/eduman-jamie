-- Visual Talk: 사진 고르고 대화하기. 테이블 직접 접근 없음, 함수로만.
-- 진행자 인증은 강의 협업 공간 관리자 비밀번호(lp__admin_ok) 재사용

create table if not exists vt_sessions (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  title text not null default '',
  question text not null default '',
  max_picks int not null default 1,
  open boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists vt_picks (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references vt_sessions(id) on delete cascade,
  client text not null,
  name text not null default '',
  photo text not null,
  reason text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists vt_picks_session on vt_picks(session_id);
alter table vt_sessions enable row level security;
alter table vt_picks enable row level security;
revoke all on vt_sessions, vt_picks from anon, authenticated;

-- 참여자: 코드로 세션 정보
create or replace function vt_join(p_code text) returns jsonb
language sql security definer set search_path = public as $$
  select jsonb_build_object('title', title, 'question', question, 'max_picks', max_picks, 'open', open)
  from vt_sessions where code = p_code;
$$;

-- 참여자: 내 선택 저장 (기존 선택을 통째로 교체)
create or replace function vt_pick(p_code text, p_client text, p_name text, p_picks jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
declare s vt_sessions; e jsonb; n int := 0;
begin
  select * into s from vt_sessions where code = p_code;
  if s.id is null then raise exception 'not found'; end if;
  if not s.open then raise exception 'closed'; end if;
  if coalesce(length(p_client), 0) not between 8 and 64 then raise exception 'bad client'; end if;
  if jsonb_typeof(p_picks) <> 'array' or jsonb_array_length(p_picks) > s.max_picks then raise exception 'too many'; end if;
  if (select count(*) from vt_picks where session_id = s.id) > 3000 then raise exception 'full'; end if;
  delete from vt_picks where session_id = s.id and client = p_client;
  for e in select * from jsonb_array_elements(p_picks) loop
    if (e->>'photo') !~ '^\d{2,3}$' then raise exception 'bad photo'; end if;
    insert into vt_picks(session_id, client, name, photo, reason)
    values (s.id, p_client, left(coalesce(p_name, ''), 30), e->>'photo', left(coalesce(e->>'reason', ''), 500));
    n := n + 1;
  end loop;
  return n > 0;
end $$;

-- 참여자: 내가 저장한 선택
create or replace function vt_mine(p_code text, p_client text) returns jsonb
language sql security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('photo', p.photo, 'reason', p.reason, 'name', p.name) order by p.created_at), '[]')
  from vt_picks p join vt_sessions s on s.id = p.session_id
  where s.code = p_code and p.client = p_client;
$$;

-- 진행자
create or replace function vt_host(p_admin text, p_op text, p_data jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v_code text; v_id uuid; i int := 0;
begin
  if not lp__admin_ok(p_admin) then raise exception 'not admin'; end if;
  if p_op = 'list' then
    return coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'code', s.code, 'title', s.title, 'question', s.question,
      'max_picks', s.max_picks, 'open', s.open, 'created_at', s.created_at,
      'people', (select count(distinct client) from vt_picks where session_id = s.id)) order by s.created_at desc)
      from vt_sessions s), '[]');
  elsif p_op = 'create' then
    loop
      v_code := lpad((floor(random() * 10000))::int::text, 4, '0');
      exit when not exists (select 1 from vt_sessions where code = v_code);
      i := i + 1; if i > 50 then raise exception 'no code'; end if;
    end loop;
    insert into vt_sessions(code, title, question, max_picks)
    values (v_code, left(coalesce(p_data->>'title', ''), 100), left(coalesce(p_data->>'question', ''), 300),
            greatest(1, least(3, coalesce((p_data->>'max_picks')::int, 1))))
    returning id into v_id;
    return jsonb_build_object('id', v_id, 'code', v_code);
  elsif p_op = 'update' then
    update vt_sessions set
      title = coalesce(left(p_data->>'title', 100), title),
      question = coalesce(left(p_data->>'question', 300), question),
      max_picks = coalesce(greatest(1, least(3, (p_data->>'max_picks')::int)), max_picks),
      open = coalesce((p_data->>'open')::boolean, open)
    where id = (p_data->>'id')::uuid;
    return 'true';
  elsif p_op = 'delete' then
    delete from vt_sessions where id = (p_data->>'id')::uuid;
    return 'true';
  elsif p_op = 'board' then
    return (select jsonb_build_object('session', to_jsonb(s),
      'picks', coalesce((select jsonb_agg(jsonb_build_object('client', p.client, 'name', p.name, 'photo', p.photo, 'reason', p.reason, 'at', p.created_at) order by p.created_at)
        from vt_picks p where p.session_id = s.id), '[]'))
      from vt_sessions s where s.id = (p_data->>'id')::uuid);
  end if;
  raise exception 'bad op';
end $$;

grant execute on function vt_join(text), vt_pick(text,text,text,jsonb), vt_mine(text,text), vt_host(text,text,jsonb) to anon, authenticated;
