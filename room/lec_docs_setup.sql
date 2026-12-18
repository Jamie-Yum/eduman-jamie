-- 강의 제안서·문서 (관리자 전용): 제안서 생성기(lectures/maker.html)에서 저장하는 문서. 관리자 = lp__admin_ok
begin;
create table if not exists lec_docs (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'proposal' check (kind in ('proposal','lecture','etc')),
  title text not null default '',
  client text not null default '',
  spec jsonb not null default '{}',
  html text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table lec_docs enable row level security;
revoke all on lec_docs from anon, authenticated;

create or replace function ldoc_admin(p_admin text, p_op text, p_data jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare d jsonb := p_data; v_id uuid; r lec_docs;
begin
  if not lp__admin_ok(p_admin) then raise exception 'not admin' using errcode = '42501'; end if;
  if p_op = 'list' then
    return coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'kind', x.kind, 'title', x.title, 'client', x.client, 'updated_at', x.updated_at, 'created_at', x.created_at) order by x.updated_at desc)
      from lec_docs x where coalesce(d->>'kind','') = '' or x.kind = d->>'kind'), '[]');
  elsif p_op = 'get' then
    select * into r from lec_docs where id = (d->>'id')::uuid;
    if not found then raise exception 'not found'; end if;
    return to_jsonb(r);
  elsif p_op = 'save' then
    if coalesce(d->>'id', '') = '' then insert into lec_docs default values returning id into v_id; else v_id := (d->>'id')::uuid; end if;
    update lec_docs set kind = coalesce(d->>'kind', kind), title = left(coalesce(d->>'title', title), 200), client = left(coalesce(d->>'client', client), 200),
      spec = coalesce(d->'spec', spec), html = coalesce(d->>'html', html), updated_at = now() where id = v_id;
    return to_jsonb(v_id);
  elsif p_op = 'delete' then
    delete from lec_docs where id = (d->>'id')::uuid; return 'true';
  end if;
  raise exception 'bad op';
end $$;
revoke all on function ldoc_admin(text, text, jsonb) from public;
grant execute on function ldoc_admin(text, text, jsonb) to anon, authenticated;
commit;
select 'ok' as setup;
