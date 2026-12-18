-- 강의안(비공개) + 니즈 설문. 테이블 직접 접근 없음, 함수로만. 관리자 = lp__admin_ok
begin;

-- 강의안
create table if not exists lec_plans (
  id text primary key check (id ~ '^[a-z0-9-]{2,60}$'),
  title text not null default '', summary text default '', category text default '',
  audience text default '', duration text default '', status text not null default 'dev' check (status in ('dev','live','done')),
  tags text[] not null default '{}', runs int not null default 0, featured boolean not null default false,
  html text not null default '', updated date not null default current_date, created_at timestamptz default now()
);
alter table lec_plans enable row level security;
revoke all on lec_plans from anon, authenticated;

create or replace function lec__meta(l lec_plans) returns jsonb language sql immutable as $$
  select jsonb_build_object('id', l.id, 'title', l.title, 'summary', l.summary, 'category', l.category, 'audience', l.audience,
    'duration', l.duration, 'status', l.status, 'tags', to_jsonb(l.tags), 'runs', l.runs, 'featured', l.featured, 'updated', l.updated);
$$;

-- 공개: 운영 중·종료 강의의 소개만 (본문 없음)
create or replace function lec_public_list() returns jsonb language sql security definer set search_path = public as $$
  select coalesce(jsonb_agg(lec__meta(l) order by l.updated desc), '[]') from lec_plans l where l.status in ('live','done');
$$;

create or replace function lec_admin_list(p_admin text) returns jsonb language plpgsql security definer set search_path = public, extensions as $$
begin
  if not lp__admin_ok(p_admin) then raise exception 'not admin' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(lec__meta(l) order by l.updated desc), '[]') from lec_plans l);
end $$;

create or replace function lec_get(p_admin text, p_id text) returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare r lec_plans;
begin
  if not lp__admin_ok(p_admin) then raise exception 'not admin' using errcode = '42501'; end if;
  select * into r from lec_plans where id = p_id;
  if not found then raise exception 'not found'; end if;
  return lec__meta(r) || jsonb_build_object('html', r.html);
end $$;

-- 본문만 저장 (강의안 화면의 '저장')
create or replace function lec_save(p_admin text, p_id text, p_html text) returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
  if not lp__admin_ok(p_admin) then raise exception 'not admin' using errcode = '42501'; end if;
  update lec_plans set html = p_html, updated = current_date where id = p_id;
  if not found then raise exception 'not found'; end if;
  return true;
end $$;

-- 소개 정보(+본문) 추가·수정. p_html이 null이면 본문은 그대로
create or replace function lec_upsert(p_admin text, p_meta jsonb, p_html text default null) returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
  if not lp__admin_ok(p_admin) then raise exception 'not admin' using errcode = '42501'; end if;
  insert into lec_plans (id, title, summary, category, audience, duration, status, tags, runs, featured, html, updated)
  values (p_meta->>'id', coalesce(p_meta->>'title',''), coalesce(p_meta->>'summary',''), coalesce(p_meta->>'category',''),
    coalesce(p_meta->>'audience',''), coalesce(p_meta->>'duration',''), coalesce(p_meta->>'status','dev'),
    coalesce(array(select jsonb_array_elements_text(p_meta->'tags')), '{}'), coalesce((p_meta->>'runs')::int, 0),
    coalesce((p_meta->>'featured')::boolean, false), coalesce(p_html, ''), coalesce((p_meta->>'updated')::date, current_date))
  on conflict (id) do update set title = excluded.title, summary = excluded.summary, category = excluded.category,
    audience = excluded.audience, duration = excluded.duration, status = excluded.status, tags = excluded.tags,
    runs = excluded.runs, featured = excluded.featured, updated = excluded.updated,
    html = case when p_html is null then lec_plans.html else excluded.html end;
  return true;
end $$;

create or replace function lec_delete(p_admin text, p_id text) returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
  if not lp__admin_ok(p_admin) then raise exception 'not admin' using errcode = '42501'; end if;
  delete from lec_plans where id = p_id; return found;
end $$;

-- 니즈 설문
create table if not exists sv_surveys (
  id uuid primary key default gen_random_uuid(),
  code text unique not null default substr(md5(random()::text || clock_timestamp()::text), 1, 10),
  title text not null default '', intro text not null default '', questions jsonb not null default '[]',
  open boolean not null default true, created_at timestamptz default now(), updated_at timestamptz default now()
);
create table if not exists sv_responses (
  id bigserial primary key, survey_id uuid not null references sv_surveys(id) on delete cascade,
  answers jsonb not null, created_at timestamptz default now()
);
create index if not exists sv_responses_survey on sv_responses(survey_id);
alter table sv_surveys enable row level security;
alter table sv_responses enable row level security;
revoke all on sv_surveys, sv_responses from anon, authenticated;

create or replace function sv_get(p_code text) returns jsonb language sql security definer set search_path = public as $$
  select jsonb_build_object('title', title, 'intro', intro, 'questions', questions, 'open', open) from sv_surveys where code = p_code;
$$;

create or replace function sv_submit(p_code text, p_answers jsonb) returns boolean language plpgsql security definer set search_path = public as $$
declare s sv_surveys;
begin
  select * into s from sv_surveys where code = p_code;
  if not found then raise exception 'not found'; end if;
  if not s.open then raise exception 'closed'; end if;
  if jsonb_typeof(p_answers) <> 'object' or length(p_answers::text) > 20000 then raise exception 'bad request'; end if;
  insert into sv_responses (survey_id, answers) values (s.id, p_answers);
  return true;
end $$;

create or replace function sv_admin_list(p_admin text) returns jsonb language plpgsql security definer set search_path = public, extensions as $$
begin
  if not lp__admin_ok(p_admin) then raise exception 'not admin' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'code', s.code, 'title', s.title, 'intro', s.intro, 'questions', s.questions,
    'open', s.open, 'updated_at', s.updated_at, 'responses', (select count(*) from sv_responses r where r.survey_id = s.id)) order by s.created_at desc), '[]') from sv_surveys s);
end $$;

create or replace function sv_admin_save(p_admin text, p_id uuid, p_title text, p_intro text, p_questions jsonb, p_open boolean) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare r sv_surveys;
begin
  if not lp__admin_ok(p_admin) then raise exception 'not admin' using errcode = '42501'; end if;
  if p_id is null then
    insert into sv_surveys (title, intro, questions, open) values (coalesce(p_title,''), coalesce(p_intro,''), coalesce(p_questions,'[]'), coalesce(p_open,true)) returning * into r;
  else
    update sv_surveys set title = coalesce(p_title,''), intro = coalesce(p_intro,''), questions = coalesce(p_questions,'[]'), open = coalesce(p_open,true), updated_at = now()
      where id = p_id returning * into r;
    if not found then raise exception 'not found'; end if;
  end if;
  return jsonb_build_object('id', r.id, 'code', r.code);
end $$;

create or replace function sv_admin_delete(p_admin text, p_id uuid) returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
  if not lp__admin_ok(p_admin) then raise exception 'not admin' using errcode = '42501'; end if;
  delete from sv_surveys where id = p_id; return found;
end $$;

create or replace function sv_admin_results(p_admin text, p_id uuid) returns jsonb language plpgsql security definer set search_path = public, extensions as $$
begin
  if not lp__admin_ok(p_admin) then raise exception 'not admin' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'a', answers, 't', created_at) order by id), '[]') from sv_responses where survey_id = p_id);
end $$;

create or replace function sv_admin_resp_delete(p_admin text, p_id uuid, p_ids bigint[] default null) returns integer language plpgsql security definer set search_path = public, extensions as $$
declare n integer;
begin
  if not lp__admin_ok(p_admin) then raise exception 'not admin' using errcode = '42501'; end if;
  delete from sv_responses where survey_id = p_id and (p_ids is null or id = any(p_ids));
  get diagnostics n = row_count; return n;
end $$;
grant execute on function sv_admin_resp_delete(text,uuid,bigint[]) to anon, authenticated;

revoke execute on function lec__meta(lec_plans) from public, anon, authenticated;
grant execute on function lec_public_list(), lec_admin_list(text), lec_get(text,text), lec_save(text,text,text), lec_upsert(text,jsonb,text), lec_delete(text,text),
  sv_get(text), sv_submit(text,jsonb), sv_admin_list(text), sv_admin_save(text,uuid,text,text,jsonb,boolean), sv_admin_delete(text,uuid), sv_admin_results(text,uuid)
  to anon, authenticated;

commit;
select 'ok' as setup;
