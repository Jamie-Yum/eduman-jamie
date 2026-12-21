-- LIVE 질문: 참여자는 강의 코드로 질문, 진행자는 목록·답변 표시·화면 띄우기, 송출 창 질문 QR 켜기/끄기
begin;

create table if not exists live_questions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references live_sessions(id) on delete cascade,
  body text not null,
  name text not null default '',
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists live_questions_sid on live_questions(session_id, created_at);
alter table live_questions enable row level security;
revoke all on live_questions from anon, authenticated;
alter table live_sessions add column if not exists ask_qr boolean not null default false;
alter table live_sessions add column if not exists shown_q uuid;

create or replace function live_state(p_code text) returns jsonb
language sql security definer set search_path = public as $$
  select jsonb_build_object('title', d.title, 'idx', s.idx, 'total', jsonb_array_length(d.slides), 'on', s.on_air,
    'at', s.shown_at, 'now', now(), 'ask_qr', s.ask_qr,
    'q', (select jsonb_build_object('id', q.id, 'body', q.body, 'name', q.name) from live_questions q where q.id = s.shown_q),
    'slide', (select case x->>'k'
       when 'pdf' then jsonb_build_object('k', 'pdf')
       when 'text' then jsonb_build_object('k', 'text', 'title', x->>'title', 'body', x->>'body')
       else x - 'note' end
     from (select d.slides->s.idx as x) q))
  from live_sessions s join live_decks d on d.id = s.deck_id where s.code = p_code;
$$;

create or replace function live_ask(p_code text, p_body text, p_name text default '') returns boolean
language plpgsql security definer set search_path = public as $$
declare v_sid uuid; b text := btrim(coalesce(p_body, ''));
begin
  select id into v_sid from live_sessions where code = p_code and on_air;
  if v_sid is null then raise exception 'closed'; end if;
  if length(b) < 1 or length(b) > 300 then raise exception 'bad body'; end if;
  if (select count(*) from live_questions where session_id = v_sid) >= 300 then raise exception 'full'; end if;
  insert into live_questions(session_id, body, name) values (v_sid, b, left(btrim(coalesce(p_name, '')), 20));
  return true;
end $$;

create or replace function live_qa_admin(p_admin text, p_op text, p_data jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v_sid uuid := nullif(p_data->>'sid', '')::uuid;
begin
  if not lp__admin_ok(p_admin) then raise exception 'not admin'; end if;
  if p_op = 'list' then
    return jsonb_build_object(
      'items', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'body', body, 'name', name, 'done', done, 'at', created_at) order by created_at)
        from live_questions where session_id = v_sid), '[]'),
      'ask_qr', (select ask_qr from live_sessions where id = v_sid),
      'shown_q', (select shown_q from live_sessions where id = v_sid));
  elsif p_op = 'done' then
    update live_questions set done = coalesce((p_data->>'done')::boolean, true) where id = (p_data->>'id')::uuid;
    return 'true';
  elsif p_op = 'show' then
    update live_sessions set shown_q = nullif(p_data->>'id', '')::uuid where id = v_sid;
    return 'true';
  elsif p_op = 'qr' then
    update live_sessions set ask_qr = coalesce((p_data->>'on')::boolean, false) where id = v_sid;
    return 'true';
  elsif p_op = 'delete' then
    update live_sessions set shown_q = null where shown_q = (p_data->>'id')::uuid;
    delete from live_questions where id = (p_data->>'id')::uuid;
    return 'true';
  end if;
  raise exception 'bad op';
end $$;

grant execute on function live_state(text), live_ask(text, text, text), live_qa_admin(text, text, jsonb) to anon, authenticated;
commit;
notify pgrst, 'reload schema';
