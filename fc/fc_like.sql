-- Funcilitation Card 공감(♥): 같은 카드에 남긴 다른 사람 답에 공감 누르기
create table if not exists fc_likes (
  note_id uuid not null references fc_notes(id) on delete cascade,
  client text not null,
  created_at timestamptz not null default now(),
  primary key (note_id, client)
);
alter table fc_likes enable row level security;
revoke all on fc_likes from anon, authenticated;

-- 참여자: 지금 카드에 남긴 답 목록 (이름 없이)
create or replace function fc_round(p_code text, p_client text) returns jsonb
language sql security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'body', n.body, 'mine', n.client = p_client,
      'likes', (select count(*) from fc_likes l where l.note_id = n.id),
      'liked', exists (select 1 from fc_likes l where l.note_id = n.id and l.client = p_client)) order by n.created_at), '[]')
  from fc_notes n join fc_sessions s on s.id = n.session_id
  where s.code = p_code and n.round = coalesce((s.state->>'round')::int, 0);
$$;

-- 참여자: 공감 누르기/취소 (내 답에는 불가)
create or replace function fc_like(p_code text, p_client text, p_note uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare n fc_notes;
begin
  if coalesce(length(p_client), 0) not between 8 and 64 then raise exception 'bad client'; end if;
  select n2.* into n from fc_notes n2 join fc_sessions s on s.id = n2.session_id where n2.id = p_note and s.code = p_code;
  if n.id is null then raise exception 'not found'; end if;
  if n.client = p_client then return false; end if;
  if exists (select 1 from fc_likes where note_id = p_note and client = p_client) then
    delete from fc_likes where note_id = p_note and client = p_client; return false;
  end if;
  insert into fc_likes(note_id, client) values (p_note, p_client); return true;
end $$;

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

grant execute on function fc_round(text,text), fc_like(text,text,uuid) to anon, authenticated;
