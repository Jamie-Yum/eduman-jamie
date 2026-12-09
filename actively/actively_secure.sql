-- ACTIVELY 보안·권한 정비 (2026-12)
-- 참여자: 읽기 + 응답 추가 + 전용 함수(투표·단어·추천·닉네임)
-- 진행자: actv_host_op 함수로만 쓰기, 진행자 키는 서버에서 확인
-- 관리자 PIN: 값은 밖으로 나오지 않고 함수로만 확인

begin;

-- 1) 진행자 키 보관 (외부 접근 불가)
create table if not exists actv_hosts (room_code text primary key, host_key text not null, created_at timestamptz default now());
alter table actv_hosts enable row level security;
revoke all on actv_hosts from anon, authenticated;
insert into actv_hosts(room_code, host_key)
  select room_code, host_key from actv_sessions where coalesce(host_key,'') <> ''
  on conflict do nothing;
update actv_sessions set host_key = '' where coalesce(host_key,'') <> '';
alter table actv_sessions add column if not exists rev int not null default 0;

-- 2) 퀴즈 답: 참여자 × 문제마다 한 행
delete from actv_quiz_answers where q_idx is null;
do $$ declare c text; begin
  select conname into c from pg_constraint where conrelid = 'actv_quiz_answers'::regclass and contype = 'p';
  if c is not null then execute format('alter table actv_quiz_answers drop constraint %I', c); end if;
end $$;
alter table actv_quiz_answers add primary key (room_code, client_id, q_idx);

-- 3) 정책 전부 정리 후 다시 만들기
do $$ declare r record; begin
  for r in select tablename, policyname from pg_policies where schemaname = 'public' and tablename like 'actv\_%' loop
    execute format('drop policy %I on %I', r.policyname, r.tablename);
  end loop;
end $$;

do $$ declare t text; begin
  foreach t in array array['actv_sessions','actv_nicknames','actv_polls','actv_wordcloud','actv_qa','actv_quiz','actv_quiz_answers','actv_rating_items','actv_rating_votes','actv_slider_items','actv_slider_votes','actv_postits'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy actv_read on %I for select to anon, authenticated using (true)', t);
  end loop;
  foreach t in array array['actv_qa','actv_postits','actv_quiz_answers','actv_rating_votes','actv_slider_votes'] loop
    execute format('create policy actv_answer on %I for insert to anon, authenticated with check (exists (select 1 from actv_sessions s where s.room_code = %I.room_code and s.active is not false))', t, t);
  end loop;
end $$;
alter table actv_admin_config enable row level security;  -- 정책 없음: 함수로만 접근

-- 4) 진행자 쓰기 함수
create or replace function actv_host_op(
  p_room text, p_key text, p_op text, p_table text,
  p_rows jsonb default null, p_match jsonb default '{}', p_patch jsonb default null, p_pin text default null
) returns void language plpgsql security definer set search_path = public as $$
declare
  v_key text; v_pk text; v_cols text; v_set text; v_cond text := ''; v_row jsonb; v_k text;
begin
  if p_table not in ('actv_sessions','actv_nicknames','actv_polls','actv_wordcloud','actv_qa','actv_quiz','actv_quiz_answers','actv_rating_items','actv_rating_votes','actv_slider_items','actv_slider_votes','actv_postits') then
    raise exception 'table not allowed';
  end if;
  if coalesce(p_key,'') = '' or coalesce(p_room,'') = '' or length(p_room) > 20 then raise exception 'bad request'; end if;

  select host_key into v_key from actv_hosts where room_code = p_room;
  if v_key is null then
    -- 새 방은 세션을 만들 때만, 관리자 PIN 확인 후 등록
    if not (p_op = 'upsert' and p_table = 'actv_sessions') then raise exception 'room not found'; end if;
    if exists (select 1 from actv_sessions where room_code = p_room) then raise exception 'room taken'; end if;
    if actv_pin_status() and not actv_check_pin(p_pin) then raise exception 'pin required' using errcode = '42501'; end if;
    insert into actv_hosts(room_code, host_key) values (p_room, p_key);
  elsif v_key <> p_key then
    raise exception 'not host' using errcode = '42501';
  end if;

  -- 조건: 항상 이 방 + 지정한 컬럼
  for v_k in select jsonb_object_keys(coalesce(p_match, '{}')) loop
    v_cond := v_cond || format(' and t.%1$I = m.%1$I', v_k);
  end loop;

  if p_op = 'upsert' then
    select string_agg(quote_ident(a.attname), ',') into v_pk
      from pg_index i join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any(i.indkey)
      where i.indrelid = p_table::regclass and i.indisprimary;
    for v_row in select * from jsonb_array_elements(coalesce(p_rows, '[]')) loop
      v_row := v_row || jsonb_build_object('room_code', p_room);
      select string_agg(quote_ident(k), ','), string_agg(case when quote_ident(k) <> all(string_to_array(v_pk, ',')) then format('%1$I = excluded.%1$I', k) end, ',')
        into v_cols, v_set
        from jsonb_object_keys(v_row) k
        where exists (select 1 from pg_attribute where attrelid = p_table::regclass and attname = k and attnum > 0 and not attisdropped);
      execute format('insert into %I (%s) select %s from jsonb_populate_record(null::%I, $1) on conflict (%s) do %s',
        p_table, v_cols, v_cols, p_table, v_pk, case when v_set is null then 'nothing' else 'update set ' || v_set end) using v_row;
    end loop;
  elsif p_op = 'update' then
    select string_agg(format('%1$I = p.%1$I', k), ',') into v_set
      from jsonb_object_keys(coalesce(p_patch, '{}')) k
      where k <> 'room_code' and exists (select 1 from pg_attribute where attrelid = p_table::regclass and attname = k and attnum > 0 and not attisdropped);
    if v_set is null then return; end if;
    execute format('update %I t set %s from jsonb_populate_record(null::%I, $2) p, jsonb_populate_record(null::%I, $3) m where t.room_code = $1%s',
      p_table, v_set, p_table, p_table, v_cond) using p_room, p_patch, coalesce(p_match, '{}');
  elsif p_op = 'delete' then
    execute format('delete from %I t using jsonb_populate_record(null::%I, $2) m where t.room_code = $1%s', p_table, p_table, v_cond)
      using p_room, coalesce(p_match, '{}');
    -- 삭제는 실시간 알림이 없으므로 rev로 새로고침 신호
    update actv_sessions set rev = rev + 1 where room_code = p_room;
  else
    raise exception 'bad op';
  end if;
end $$;

-- 5) 관리자 PIN
create or replace function actv_pin_status() returns boolean language sql security definer set search_path = public as $$
  select exists (select 1 from actv_admin_config where key = 'adminPin' and coalesce(to_jsonb(value) #>> '{}', '') <> '');
$$;
create or replace function actv_check_pin(p_pin text) returns boolean language plpgsql security definer set search_path = public as $$
declare ok boolean;
begin
  select coalesce(to_jsonb(value) #>> '{}', '') = coalesce(p_pin, '') and coalesce(p_pin, '') <> '' into ok
    from actv_admin_config where key = 'adminPin';
  if not coalesce(ok, false) then perform pg_sleep(0.3); end if;
  return coalesce(ok, false);
end $$;
create or replace function actv_set_pin(p_old text, p_new text) returns boolean language plpgsql security definer set search_path = public as $$
declare t text;
begin
  if p_new !~ '^\d{4,}$' then return false; end if;
  if actv_pin_status() and not actv_check_pin(p_old) then return false; end if;
  select data_type into t from information_schema.columns where table_name = 'actv_admin_config' and column_name = 'value';
  delete from actv_admin_config where key = 'adminPin';
  if t in ('jsonb','json') then
    execute 'insert into actv_admin_config(key, value) values ($1, to_jsonb($2::text))' using 'adminPin', p_new;
  else
    execute 'insert into actv_admin_config(key, value) values ($1, $2)' using 'adminPin', p_new;
  end if;
  return true;
end $$;

-- 6) 참여자 함수
alter function actv_incr_participants(text) security definer set search_path = public;
alter function actv_incr_responses(text) security definer set search_path = public;
alter function actv_incr_poll_vote(text, integer) security definer set search_path = public;
alter function actv_incr_wordcloud(text, text) security definer set search_path = public;

create or replace function actv_incr_qa_vote(p_room text, p_id text, p_delta int) returns void language sql security definer set search_path = public as $$
  update actv_qa set votes = greatest(0, coalesce(votes, 0) + sign(p_delta)::int) where room_code = p_room and id::text = p_id;
$$;
create or replace function actv_set_nickname(p_room text, p_pid text, p_nick text) returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from actv_sessions where room_code = p_room and active is not false) then raise exception 'room not found'; end if;
  delete from actv_nicknames where room_code = p_room and participant_id = p_pid;
  insert into actv_nicknames(room_code, participant_id, nickname) values (p_room, left(p_pid, 40), left(coalesce(p_nick, ''), 30));
end $$;

grant execute on function actv_host_op(text,text,text,text,jsonb,jsonb,jsonb,text), actv_pin_status(), actv_check_pin(text), actv_set_pin(text,text),
  actv_incr_qa_vote(text,text,int), actv_set_nickname(text,text,text),
  actv_incr_participants(text), actv_incr_responses(text), actv_incr_poll_vote(text,integer), actv_incr_wordcloud(text,text)
  to anon, authenticated;

commit;

-- 7) 진행자 인증을 강의 도구 공통 관리자 비밀번호(lp__admin_ok)로 통일 — PIN은 더 쓰지 않음
create or replace function actv_pin_status() returns boolean language sql security definer set search_path = public as $$ select true; $$;
create or replace function actv_check_pin(p_pin text) returns boolean language sql security definer set search_path = public, extensions as $$ select lp__admin_ok(p_pin); $$;
create or replace function actv_set_pin(p_old text, p_new text) returns boolean language sql security definer set search_path = public as $$ select false; $$;
