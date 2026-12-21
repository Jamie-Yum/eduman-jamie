-- LIVE: 장표 + 활동을 강의 코드 하나로 진행. 테이블 직접 접근 없음, 함수로만.
-- 진행자 인증은 관리자 비밀번호(lp__admin_ok) 재사용. PDF 파일은 서버에 올리지 않고 진행자 PC(IndexedDB)에만 보관.
begin;

create table if not exists live_decks (
  id uuid primary key default gen_random_uuid(),
  title text not null default '',
  pdf_name text not null default '',
  slides jsonb not null default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists live_sessions (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  deck_id uuid not null references live_decks(id) on delete cascade,
  idx int not null default 0,
  shown_at timestamptz not null default now(),
  on_air boolean not null default true,
  created_at timestamptz not null default now()
);
alter table live_decks enable row level security;
alter table live_sessions enable row level security;
revoke all on live_decks, live_sessions from anon, authenticated;

-- 장표 하나 검사 (pdf·text·act·timer만 허용, act는 사이트 안 참여 주소만)
create or replace function live__slide_ok(s jsonb) returns boolean
language sql immutable as $$
  select jsonb_typeof(s) = 'object' and case s->>'k'
    when 'pdf' then (s->>'p') ~ '^\d{1,4}$'
    when 'text' then length(coalesce(s->>'title', '')) <= 200 and length(coalesce(s->>'body', '')) <= 3000
    when 'act' then coalesce(s->>'url', '') ~ '^(|actively/\?join=\d{4,8}|vt/\?c=\d{4}|fc/\?c=\d{4}|bulletin/\?c=[A-Za-z0-9]{3,10})$'
    when 'timer' then (s->>'min') ~ '^\d{1,3}$'
    else false end
    and length(coalesce(s->>'note', '')) <= 3000 and length(coalesce(s->>'label', '')) <= 100;
$$;

-- 참여자·송출: 코드로 지금 장표만 (덱 전체·메모는 주지 않음)
create or replace function live_state(p_code text) returns jsonb
language sql security definer set search_path = public as $$
  select jsonb_build_object('title', d.title, 'idx', s.idx, 'total', jsonb_array_length(d.slides), 'on', s.on_air,
    'at', s.shown_at, 'now', now(),
    'slide', (select case x->>'k'
       when 'pdf' then jsonb_build_object('k', 'pdf')
       when 'text' then jsonb_build_object('k', 'text', 'title', x->>'title', 'body', x->>'body')
       else x - 'note' end
     from (select d.slides->s.idx as x) q))
  from live_sessions s join live_decks d on d.id = s.deck_id where s.code = p_code;
$$;

-- 진행자
create or replace function live_admin(p_admin text, p_op text, p_data jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v_id uuid; v_code text; i int := 0; e jsonb; n int;
begin
  if not lp__admin_ok(p_admin) then raise exception 'not admin'; end if;
  if p_op = 'list' then
    return coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'title', d.title, 'pdf_name', d.pdf_name,
      'count', jsonb_array_length(d.slides), 'updated_at', d.updated_at,
      'live', (select jsonb_build_object('id', s.id, 'code', s.code) from live_sessions s
               where s.deck_id = d.id and s.on_air order by s.created_at desc limit 1)) order by d.updated_at desc)
      from live_decks d), '[]');
  elsif p_op = 'get' then
    return (select to_jsonb(d) from live_decks d where id = (p_data->>'id')::uuid);
  elsif p_op = 'save' then
    if jsonb_typeof(p_data->'slides') <> 'array' or jsonb_array_length(p_data->'slides') > 500 then raise exception 'bad slides'; end if;
    for e in select * from jsonb_array_elements(p_data->'slides') loop
      if not live__slide_ok(e) then raise exception 'bad slide'; end if;
    end loop;
    if coalesce(p_data->>'id', '') = '' then
      insert into live_decks(title, pdf_name, slides)
      values (left(coalesce(p_data->>'title', ''), 100), left(coalesce(p_data->>'pdf_name', ''), 200), p_data->'slides')
      returning id into v_id;
    else
      v_id := (p_data->>'id')::uuid;
      update live_decks set title = left(coalesce(p_data->>'title', ''), 100), pdf_name = left(coalesce(p_data->>'pdf_name', ''), 200),
        slides = p_data->'slides', updated_at = now() where id = v_id;
    end if;
    return jsonb_build_object('id', v_id);
  elsif p_op = 'delete' then
    delete from live_decks where id = (p_data->>'id')::uuid;
    return 'true';
  elsif p_op = 'start' then
    v_id := (p_data->>'id')::uuid;
    if not exists (select 1 from live_decks where id = v_id) then raise exception 'not found'; end if;
    update live_sessions set on_air = false where deck_id = v_id and on_air;
    loop
      v_code := lpad((floor(random() * 10000))::int::text, 4, '0');
      exit when not exists (select 1 from live_sessions where code = v_code);
      i := i + 1; if i > 50 then raise exception 'no code'; end if;
    end loop;
    insert into live_sessions(code, deck_id) values (v_code, v_id) returning id into v_id;
    return jsonb_build_object('id', v_id, 'code', v_code);
  elsif p_op = 'go' then
    select jsonb_array_length(d.slides) into n from live_sessions s join live_decks d on d.id = s.deck_id where s.id = (p_data->>'sid')::uuid;
    if n is null then raise exception 'not found'; end if;
    update live_sessions set idx = greatest(0, least(n - 1, (p_data->>'idx')::int)), shown_at = now(), on_air = true
      where id = (p_data->>'sid')::uuid;
    return 'true';
  elsif p_op = 'end' then
    update live_sessions set on_air = false where id = (p_data->>'sid')::uuid;
    return 'true';
  end if;
  raise exception 'bad op';
end $$;

-- 오래된 종료 세션 정리 (30일)
delete from live_sessions where not on_air and created_at < now() - interval '30 days';

revoke execute on function live__slide_ok(jsonb) from public, anon, authenticated;
grant execute on function live_state(text), live_admin(text, text, jsonb) to anon, authenticated;
commit;
notify pgrst, 'reload schema';
