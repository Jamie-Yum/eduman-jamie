-- 강의 협업 공간 (lp_) — 강사·담당자 프로젝트 방, 강의 문의
-- 테이블은 밖에서 직접 읽고 쓸 수 없음. 모든 접근은 아래 함수로만 (링크 토큰 + 비밀번호, 또는 관리자 비밀번호)

begin;

create table if not exists lp_admin (id int primary key default 1 check (id = 1), pass_hash text not null);
create table if not exists lp_projects (
  id uuid primary key default gen_random_uuid(),
  token text unique not null,
  pass_hash text not null,
  title text not null default '',
  client text not null default '',
  status text not null default '협의 중',
  lecture_path text not null default '',
  summary jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists lp_items (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references lp_projects(id) on delete cascade,
  kind text not null check (kind in ('curriculum','decision','todo','file','result','note')),
  title text not null default '',
  body text not null default '',
  url text not null default '',
  version int,
  done boolean not null default false,
  due date,
  author text not null default '',
  role text not null check (role in ('instructor','client')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists lp_items_project on lp_items(project_id);
create table if not exists lp_comments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references lp_projects(id) on delete cascade,
  item_id uuid references lp_items(id) on delete cascade,
  author text not null default '',
  role text not null check (role in ('instructor','client')),
  body text not null,
  created_at timestamptz not null default now()
);
create index if not exists lp_comments_project on lp_comments(project_id);
create table if not exists lp_inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null, org text not null default '', contact text not null, topic text not null default '', message text not null,
  handled boolean not null default false,
  created_at timestamptz not null default now()
);

do $$ declare t text; begin
  foreach t in array array['lp_admin','lp_projects','lp_items','lp_comments','lp_inquiries'] loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from anon, authenticated', t);
  end loop;
end $$;

-- 내부: 관리자 확인
create or replace function lp__admin_ok(p_admin text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare h text;
begin
  if coalesce(p_admin, '') = '' then return false; end if;
  select pass_hash into h from lp_admin where id = 1;
  if h is not null and h = crypt(p_admin, h) then return true; end if;
  perform pg_sleep(0.4);
  return false;
end $$;

-- 내부: 방 열기 권한 → (프로젝트 id, 역할)
create or replace function lp__auth(p_token text, p_pass text, p_admin text, out pid uuid, out prole text)
language plpgsql security definer set search_path = public, extensions as $$
declare h text;
begin
  select id, pass_hash into pid, h from lp_projects where token = p_token;
  if pid is null then perform pg_sleep(0.4); raise exception 'not found' using errcode = '42501'; end if;
  if lp__admin_ok(p_admin) then prole := 'instructor'; return; end if;
  if coalesce(p_pass, '') <> '' and h = crypt(p_pass, h) then prole := 'client'; return; end if;
  perform pg_sleep(0.4);
  raise exception 'wrong password' using errcode = '42501';
end $$;

-- 관리자 비밀번호: 처음 한 번만 설정, 이후엔 기존 비밀번호로 변경
create or replace function lp_admin_setup(p_old text, p_new text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
begin
  if length(coalesce(p_new, '')) < 8 then return false; end if;
  if exists (select 1 from lp_admin) then
    if not lp__admin_ok(p_old) then return false; end if;
    update lp_admin set pass_hash = crypt(p_new, gen_salt('bf')) where id = 1;
  else
    insert into lp_admin(id, pass_hash) values (1, crypt(p_new, gen_salt('bf')));
  end if;
  return true;
end $$;
create or replace function lp_admin_exists() returns boolean language sql security definer set search_path = public as $$
  select exists (select 1 from lp_admin);
$$;

-- 방 읽기
create or replace function lp_room(p_token text, p_pass text default null, p_admin text default null) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare a record;
begin
  select * into a from lp__auth(p_token, p_pass, p_admin);
  return jsonb_build_object(
    'role', a.prole,
    'project', (select to_jsonb(p) - 'pass_hash' - 'id' from lp_projects p where p.id = a.pid),
    'items', coalesce((select jsonb_agg(to_jsonb(i) - 'project_id' order by i.kind, i.version nulls last, i.created_at) from lp_items i where i.project_id = a.pid), '[]'),
    'comments', coalesce((select jsonb_agg(to_jsonb(c) - 'project_id' order by c.created_at) from lp_comments c where c.project_id = a.pid), '[]')
  );
end $$;

-- 방 쓰기
create or replace function lp_room_write(p_token text, p_pass text, p_admin text, p_op text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare a record; v_id uuid; v_kind text; v_role text; it lp_items;
begin
  select * into a from lp__auth(p_token, p_pass, p_admin);
  v_role := a.prole;

  if p_op = 'add_item' then
    v_kind := p_data->>'kind';
    if v_role = 'client' and v_kind not in ('note','file','todo') then raise exception 'not allowed' using errcode = '42501'; end if;
    insert into lp_items(project_id, kind, title, body, url, version, due, author, role)
      values (a.pid, v_kind, left(coalesce(p_data->>'title',''), 200), left(coalesce(p_data->>'body',''), 20000), left(coalesce(p_data->>'url',''), 1000),
              case when v_kind = 'curriculum' then coalesce((select max(version) from lp_items where project_id = a.pid and kind = 'curriculum'), 0) + 1 end,
              nullif(p_data->>'due','')::date, left(coalesce(p_data->>'author',''), 40), v_role)
      returning id into v_id;

  elsif p_op = 'update_item' then
    select * into it from lp_items where id = (p_data->>'id')::uuid and project_id = a.pid;
    if it.id is null then raise exception 'not found'; end if;
    if v_role = 'client' then
      -- 담당자: 할 일 완료 체크, 자기가 쓴 항목 수정
      if it.kind = 'todo' and p_data ? 'done' and (select count(*) from jsonb_object_keys(p_data)) = 2 then
        update lp_items set done = (p_data->>'done')::boolean, updated_at = now() where id = it.id;
        v_id := it.id;
      elsif it.role = 'client' then
        null;
      else
        raise exception 'not allowed' using errcode = '42501';
      end if;
    end if;
    if v_id is null then
      update lp_items set
        title = case when p_data ? 'title' then left(p_data->>'title', 200) else title end,
        body = case when p_data ? 'body' then left(p_data->>'body', 20000) else body end,
        url = case when p_data ? 'url' then left(p_data->>'url', 1000) else url end,
        done = case when p_data ? 'done' then (p_data->>'done')::boolean else done end,
        due = case when p_data ? 'due' then nullif(p_data->>'due','')::date else due end,
        kind = case when v_role = 'instructor' and p_data ? 'kind' then p_data->>'kind' else kind end,
        updated_at = now()
      where id = it.id;
      v_id := it.id;
    end if;

  elsif p_op = 'delete_item' then
    delete from lp_items where id = (p_data->>'id')::uuid and project_id = a.pid and (v_role = 'instructor' or role = 'client');

  elsif p_op = 'add_comment' then
    if length(trim(coalesce(p_data->>'body',''))) = 0 then raise exception 'empty'; end if;
    insert into lp_comments(project_id, item_id, author, role, body)
      values (a.pid, nullif(p_data->>'item_id','')::uuid, left(coalesce(p_data->>'author',''), 40), v_role, left(p_data->>'body', 5000))
      returning id into v_id;

  elsif p_op = 'delete_comment' then
    delete from lp_comments where id = (p_data->>'id')::uuid and project_id = a.pid and (v_role = 'instructor' or role = 'client');

  elsif p_op = 'update_project' then
    if v_role = 'client' then
      -- 담당자는 요청 정리(summary)만 수정
      if (select count(*) from jsonb_object_keys(p_data)) <> 1 or not p_data ? 'summary' then raise exception 'not allowed' using errcode = '42501'; end if;
    end if;
    update lp_projects set
      title = case when p_data ? 'title' then left(p_data->>'title', 200) else title end,
      client = case when p_data ? 'client' then left(p_data->>'client', 100) else client end,
      status = case when p_data ? 'status' then left(p_data->>'status', 30) else status end,
      lecture_path = case when p_data ? 'lecture_path' then left(p_data->>'lecture_path', 300) else lecture_path end,
      summary = case when p_data ? 'summary' and jsonb_typeof(p_data->'summary') = 'object' then p_data->'summary' else summary end
    where id = a.pid;
  else
    raise exception 'bad op';
  end if;

  update lp_projects set updated_at = now() where id = a.pid;
  return jsonb_build_object('id', v_id);
end $$;

-- 관리자: 목록·생성·비밀번호 재설정·삭제·문의 처리
create or replace function lp_admin(p_admin text, p_op text, p_data jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v_token text; v_pass text;
begin
  if not lp__admin_ok(p_admin) then raise exception 'not admin' using errcode = '42501'; end if;
  if p_op = 'list' then
    return jsonb_build_object(
      'projects', coalesce((select jsonb_agg(jsonb_build_object('token', p.token, 'title', p.title, 'client', p.client, 'status', p.status,
          'updated_at', p.updated_at, 'created_at', p.created_at,
          'items', (select count(*) from lp_items i where i.project_id = p.id),
          'comments', (select count(*) from lp_comments c where c.project_id = p.id)) order by p.updated_at desc) from lp_projects p), '[]'),
      'inquiries', coalesce((select jsonb_agg(to_jsonb(q) order by q.created_at desc) from lp_inquiries q), '[]'));
  elsif p_op = 'create' then
    v_token := encode(gen_random_bytes(12), 'hex');
    v_pass := coalesce(nullif(p_data->>'pass',''), upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 6)));
    insert into lp_projects(token, pass_hash, title, client, summary)
      values (v_token, crypt(v_pass, gen_salt('bf')), left(coalesce(p_data->>'title',''), 200), left(coalesce(p_data->>'client',''), 100), '{}');
    return jsonb_build_object('token', v_token, 'pass', v_pass);
  elsif p_op = 'reset_pass' then
    v_pass := coalesce(nullif(p_data->>'pass',''), upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 6)));
    update lp_projects set pass_hash = crypt(v_pass, gen_salt('bf')) where token = p_data->>'token';
    return jsonb_build_object('pass', v_pass);
  elsif p_op = 'delete' then
    delete from lp_projects where token = p_data->>'token';
  elsif p_op = 'inquiry_handled' then
    update lp_inquiries set handled = coalesce((p_data->>'handled')::boolean, true) where id = (p_data->>'id')::uuid;
  elsif p_op = 'inquiry_delete' then
    delete from lp_inquiries where id = (p_data->>'id')::uuid;
  else
    raise exception 'bad op';
  end if;
  return '{}';
end $$;

-- 강의 문의 (누구나)
create or replace function lp_inquire(p_name text, p_org text, p_contact text, p_topic text, p_message text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if length(trim(coalesce(p_name,''))) = 0 or length(trim(coalesce(p_contact,''))) = 0 or length(trim(coalesce(p_message,''))) = 0 then return false; end if;
  if (select count(*) from lp_inquiries where created_at > now() - interval '10 minutes') >= 20 then return false; end if;
  insert into lp_inquiries(name, org, contact, topic, message)
    values (left(p_name, 40), left(coalesce(p_org,''), 80), left(p_contact, 100), left(coalesce(p_topic,''), 80), left(p_message, 3000));
  return true;
end $$;

revoke execute on function lp__admin_ok(text), lp__auth(text,text,text) from public, anon, authenticated;
grant execute on function lp_admin_setup(text,text), lp_admin_exists(), lp_room(text,text,text), lp_room_write(text,text,text,text,jsonb),
  lp_admin(text,text,jsonb), lp_inquire(text,text,text,text,text) to anon, authenticated;

commit;
