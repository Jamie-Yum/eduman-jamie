-- LIVE 머리글·바닥글: 강의별 설정(opts) 저장, 공유 보기에도 포함
begin;

alter table live_decks add column if not exists opts jsonb not null default '{}';

create or replace function live_opts(p_admin text, p_id uuid, p_opts jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not lp__admin_ok(p_admin) then raise exception 'not admin'; end if;
  if jsonb_typeof(p_opts) <> 'object' or length(p_opts::text) > 2000 then raise exception 'bad opts'; end if;
  update live_decks set opts = p_opts where id = p_id;
  return p_opts;
end $$;

create or replace function live_share(p_token text) returns jsonb
language sql security definer set search_path = public as $$
  select jsonb_build_object('title', d.title, 'opts', d.opts, 'slides', coalesce((
    select jsonb_agg((s - 'note' - 'url') order by o) from jsonb_array_elements(d.slides) with ordinality t(s, o)
    where s->>'k' <> 'pdf'), '[]'))
  from live_decks d where length(coalesce(p_token, '')) >= 16 and d.share_token = p_token;
$$;

revoke all on function live_opts(text, uuid, jsonb) from public;
grant execute on function live_opts(text, uuid, jsonb) to anon, authenticated;
grant execute on function live_share(text) to anon, authenticated;

commit;
