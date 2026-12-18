-- 강의 재료 (관리자 전용): 강의 준비 중 얻은 영감·컨셉
create table if not exists lec_materials (
  id uuid primary key default gen_random_uuid(),
  title text not null default '',
  summary text not null default '',
  body text not null default '',
  source text not null default '',
  tags text[] not null default '{}',
  lectures text not null default '',
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table lec_materials enable row level security;
revoke all on lec_materials from anon, authenticated;

create or replace function lm_admin(p_admin text, p_op text, p_data jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = public as $$
declare d jsonb := p_data; v_id uuid;
begin
  if not lp__admin_ok(p_admin) then raise exception 'not admin'; end if;
  if p_op = 'list' then
    return coalesce((select jsonb_agg(to_jsonb(m) order by m.pinned desc, m.updated_at desc) from lec_materials m), '[]');
  elsif p_op = 'save' then
    if coalesce(d->>'id', '') = '' then
      insert into lec_materials default values returning id into v_id;
    else v_id := (d->>'id')::uuid; end if;
    update lec_materials set title = left(coalesce(d->>'title', title), 200), summary = left(coalesce(d->>'summary', summary), 500),
      body = left(coalesce(d->>'body', body), 50000), source = left(coalesce(d->>'source', source), 2000),
      tags = coalesce((select array_agg(left(t, 30)) from jsonb_array_elements_text(d->'tags') t), tags),
      lectures = left(coalesce(d->>'lectures', lectures), 500), pinned = coalesce((d->>'pinned')::boolean, pinned), updated_at = now()
    where id = v_id;
    return to_jsonb(v_id);
  elsif p_op = 'delete' then
    delete from lec_materials where id = (d->>'id')::uuid;
    return 'true';
  end if;
  raise exception 'bad op';
end $$;
revoke all on function lm_admin(text, text, jsonb) from public;
grant execute on function lm_admin(text, text, jsonb) to anon, authenticated;
