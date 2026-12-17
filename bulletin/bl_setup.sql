-- BULLETIN: 섹션형 게시판. 함수로만 접근, 진행자 인증은 lp__admin_ok(관리자 비밀번호)

create table if not exists bl_boards (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  title text not null default '',
  intro text not null default '',
  sections jsonb not null default '[]',
  locked boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists bl_posts (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references bl_boards(id) on delete cascade,
  section text not null default '',
  client text not null,
  name text not null default '',
  title text not null default '',
  body text not null default '',
  link text not null default '',
  image text not null default '',
  color text not null default '',
  pinned boolean not null default false,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
alter table bl_boards add column if not exists image text not null default '';
alter table bl_boards add column if not exists sec_images jsonb not null default '{}';
create index if not exists bl_posts_board on bl_posts(board_id);
create table if not exists bl_likes (
  post_id uuid not null references bl_posts(id) on delete cascade,
  client text not null,
  primary key (post_id, client)
);
create table if not exists bl_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references bl_posts(id) on delete cascade,
  client text not null,
  name text not null default '',
  body text not null,
  created_at timestamptz not null default now()
);
create index if not exists bl_comments_post on bl_comments(post_id);
alter table bl_boards enable row level security;
alter table bl_posts enable row level security;
alter table bl_likes enable row level security;
alter table bl_comments enable row level security;
revoke all on bl_boards, bl_posts, bl_likes, bl_comments from anon, authenticated;

-- 게시물 묶음 (참여자용은 숨김 제외, 작성자 식별값 대신 mine)
create or replace function bl__posts(p_board uuid, p_client text, p_all boolean) returns jsonb
language sql security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', p.id, 'section', p.section, 'name', p.name, 'title', p.title, 'body', p.body, 'link', p.link,
    'image', p.image, 'color', p.color, 'pinned', p.pinned, 'hidden', p.hidden, 'at', p.created_at,
    'mine', p.client = p_client,
    'likes', (select count(*) from bl_likes l where l.post_id = p.id),
    'liked', exists(select 1 from bl_likes l where l.post_id = p.id and l.client = p_client),
    'comments', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'body', c.body, 'at', c.created_at, 'mine', c.client = p_client) order by c.created_at)
      from bl_comments c where c.post_id = p.id), '[]')
  ) order by p.pinned desc, p.created_at), '[]')
  from bl_posts p where p.board_id = p_board and (p_all or not p.hidden);
$$;

create or replace function bl_board(p_code text, p_client text) returns jsonb
language sql security definer set search_path = public as $$
  select jsonb_build_object('title', b.title, 'intro', b.intro, 'image', b.image, 'sec_images', b.sec_images, 'sections', b.sections, 'locked', b.locked,
    'posts', bl__posts(b.id, p_client, false))
  from bl_boards b where b.code = p_code;
$$;

create or replace function bl__board_open(p_code text) returns bl_boards
language plpgsql security definer set search_path = public as $$
declare b bl_boards;
begin
  select * into b from bl_boards where code = p_code;
  if b.id is null then raise exception 'not found'; end if;
  if b.locked then raise exception 'locked'; end if;
  return b;
end $$;

-- 사진 업로드 허용 여부 (저장소 정책에서 사용)
create or replace function bl__can_upload(p_code text) returns boolean
language sql security definer set search_path = public as $$
  select exists(select 1 from bl_boards where code = p_code and not locked);
$$;

-- 글 쓰기·고치기 (p_data.id 가 있으면 내 글 수정)
create or replace function bl_post(p_code text, p_client text, p_data jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare b bl_boards; v_id uuid; v_img text := coalesce(p_data->>'image', '');
begin
  b := bl__board_open(p_code);
  if coalesce(length(p_client), 0) not between 8 and 64 then raise exception 'bad client'; end if;
  if v_img <> '' and v_img !~ ('^b/' || p_code || '/[a-z0-9-]+\.(webp|jpg)$') then raise exception 'bad image'; end if;
  if coalesce(trim(p_data->>'title'), '') = '' and coalesce(trim(p_data->>'body'), '') = '' and coalesce(p_data->>'link', '') = '' and v_img = '' then
    raise exception 'empty';
  end if;
  if p_data->>'id' is not null then
    update bl_posts set section = left(coalesce(p_data->>'section', ''), 60), name = left(coalesce(p_data->>'name', ''), 30),
      title = left(coalesce(p_data->>'title', ''), 120), body = left(coalesce(p_data->>'body', ''), 2000),
      link = left(coalesce(p_data->>'link', ''), 500), image = v_img, color = left(coalesce(p_data->>'color', ''), 20)
    where id = (p_data->>'id')::uuid and board_id = b.id and client = p_client returning id into v_id;
    if v_id is null then raise exception 'not allowed'; end if;
    return v_id;
  end if;
  if (select count(*) from bl_posts where board_id = b.id) >= 1000 then raise exception 'full'; end if;
  if (select count(*) from bl_posts where board_id = b.id and client = p_client and created_at > now() - interval '1 minute') >= 10 then raise exception 'too fast'; end if;
  insert into bl_posts(board_id, section, client, name, title, body, link, image, color)
  values (b.id, left(coalesce(p_data->>'section', ''), 60), p_client, left(coalesce(p_data->>'name', ''), 30),
    left(coalesce(p_data->>'title', ''), 120), left(coalesce(p_data->>'body', ''), 2000),
    left(coalesce(p_data->>'link', ''), 500), v_img, left(coalesce(p_data->>'color', ''), 20))
  returning id into v_id;
  return v_id;
end $$;

create or replace function bl_unpost(p_code text, p_client text, p_id uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  delete from bl_posts p using bl_boards b where p.id = p_id and p.board_id = b.id and b.code = p_code and p.client = p_client;
  return found;
end $$;

create or replace function bl_like(p_code text, p_client text, p_post uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare b bl_boards;
begin
  select * into b from bl_boards where code = p_code;
  if not exists(select 1 from bl_posts where id = p_post and board_id = b.id and not hidden) then raise exception 'not found'; end if;
  if coalesce(length(p_client), 0) not between 8 and 64 then raise exception 'bad client'; end if;
  delete from bl_likes where post_id = p_post and client = p_client;
  if found then return false; end if;
  insert into bl_likes values (p_post, p_client);
  return true;
end $$;

-- 댓글: 본문이 비어 있으면 p_id 댓글(내 것) 삭제
create or replace function bl_comment(p_code text, p_client text, p_post uuid, p_name text, p_body text, p_id uuid default null) returns boolean
language plpgsql security definer set search_path = public as $$
declare b bl_boards;
begin
  if p_id is not null then
    delete from bl_comments c using bl_posts p, bl_boards bb where c.id = p_id and c.post_id = p.id and p.board_id = bb.id and bb.code = p_code and c.client = p_client;
    return found;
  end if;
  b := bl__board_open(p_code);
  if coalesce(length(p_client), 0) not between 8 and 64 then raise exception 'bad client'; end if;
  if coalesce(trim(p_body), '') = '' then raise exception 'empty'; end if;
  if not exists(select 1 from bl_posts where id = p_post and board_id = b.id and not hidden) then raise exception 'not found'; end if;
  if (select count(*) from bl_comments where post_id = p_post) >= 200 then raise exception 'full'; end if;
  insert into bl_comments(post_id, client, name, body) values (p_post, p_client, left(coalesce(p_name, ''), 30), left(p_body, 500));
  return true;
end $$;

-- 진행자
create or replace function bl_host(p_admin text, p_op text, p_data jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_code text; v_id uuid; i int := 0; d jsonb := p_data;
begin
  if not lp__admin_ok(p_admin) then raise exception 'not admin'; end if;
  if p_op = 'list' then
    return coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'code', b.code, 'title', b.title, 'created_at', b.created_at, 'locked', b.locked,
      'posts', (select count(*) from bl_posts where board_id = b.id),
      'people', (select count(distinct client) from bl_posts where board_id = b.id)) order by b.created_at desc)
      from bl_boards b), '[]');
  elsif p_op = 'create' then
    loop
      v_code := lpad((floor(random() * 10000))::int::text, 4, '0');
      exit when not exists (select 1 from bl_boards where code = v_code);
      i := i + 1; if i > 50 then raise exception 'no code'; end if;
    end loop;
    insert into bl_boards(code, title, sections) values (v_code, left(coalesce(d->>'title', ''), 100),
      coalesce(d->'sections', '["자유롭게"]'::jsonb)) returning id into v_id;
    return jsonb_build_object('id', v_id, 'code', v_code);
  elsif p_op = 'get' then
    return (select jsonb_build_object('board', to_jsonb(b), 'posts', bl__posts(b.id, coalesce(d->>'client', ''), true)) from bl_boards b where b.id = (d->>'id')::uuid);
  elsif p_op = 'update' then
    update bl_boards set title = left(coalesce(d->>'title', title), 100), intro = left(coalesce(d->>'intro', intro), 1000),
      image = case when d ? 'image' and (d->>'image' = '' or d->>'image' ~ ('^b/' || code || '/[a-z0-9-]+\.(webp|jpg)$')) then d->>'image' else image end,
      sections = coalesce(d->'sections', sections), locked = coalesce((d->>'locked')::boolean, locked)
    where id = (d->>'id')::uuid;
    if d ? 'rename' then
      update bl_posts set section = d->'rename'->>'to' where board_id = (d->>'id')::uuid and section = d->'rename'->>'from';
      update bl_boards set sec_images = (sec_images - (d->'rename'->>'from')) || jsonb_build_object(d->'rename'->>'to', sec_images->(d->'rename'->>'from'))
      where id = (d->>'id')::uuid and sec_images ? (d->'rename'->>'from');
    end if;
    if d ? 'sec_image' then
      update bl_boards set sec_images = case when coalesce(d->'sec_image'->>'image', '') = '' then sec_images - (d->'sec_image'->>'sec')
        else sec_images || jsonb_build_object(left(d->'sec_image'->>'sec', 60), d->'sec_image'->>'image') end
      where id = (d->>'id')::uuid and (coalesce(d->'sec_image'->>'image', '') = '' or d->'sec_image'->>'image' ~ ('^b/' || code || '/[a-z0-9-]+\.(webp|jpg)$'));
    end if;
    return 'true';
  elsif p_op = 'post' then
    update bl_posts set pinned = coalesce((d->>'pinned')::boolean, pinned), hidden = coalesce((d->>'hidden')::boolean, hidden),
      section = coalesce(d->>'section', section)
    where id = (d->>'post')::uuid;
    return 'true';
  elsif p_op = 'unpost' then
    delete from bl_posts where id = (d->>'post')::uuid;
    return 'true';
  elsif p_op = 'uncomment' then
    delete from bl_comments where id = (d->>'comment')::uuid;
    return 'true';
  elsif p_op = 'delete' then
    delete from bl_boards where id = (d->>'id')::uuid;
    return 'true';
  end if;
  raise exception 'bad op';
end $$;

revoke execute on function bl__posts(uuid,text,boolean), bl__board_open(text) from public, anon, authenticated;
grant execute on function bl_board(text,text), bl_post(text,text,jsonb), bl_unpost(text,text,uuid), bl_like(text,text,uuid),
  bl_comment(text,text,uuid,text,text,uuid), bl_host(text,text,jsonb), bl__can_upload(text) to anon, authenticated;

-- 사진 저장소: 공개 읽기, 업로드는 열린 보드 경로에 압축 이미지(400KB 이하)만
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bulletin', 'bulletin', true, 409600, array['image/webp', 'image/jpeg'])
on conflict (id) do update set public = true, file_size_limit = 409600, allowed_mime_types = array['image/webp', 'image/jpeg'];
drop policy if exists "bulletin upload" on storage.objects;
create policy "bulletin upload" on storage.objects for insert to anon, authenticated
with check (bucket_id = 'bulletin' and name ~ '^b/[0-9]{4}/[a-z0-9-]+\.(webp|jpg)$' and public.bl__can_upload(split_part(name, '/', 2)));
