-- LIVE 장표 외부 공유: 강의별 공유 토큰. 보기 함수는 메모·참여 링크를 빼고 돌려준다.
begin;

alter table live_decks add column if not exists share_token text unique;

create or replace function live_share(p_token text) returns jsonb
language sql security definer set search_path = public as $$
  select jsonb_build_object('title', d.title, 'slides', coalesce((
    select jsonb_agg((s - 'note' - 'url') order by o) from jsonb_array_elements(d.slides) with ordinality t(s, o)
    where s->>'k' <> 'pdf'), '[]'))
  from live_decks d where length(coalesce(p_token, '')) >= 16 and d.share_token = p_token;
$$;

create or replace function live_share_admin(p_admin text, p_id uuid, p_on boolean) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare v text;
begin
  if not lp__admin_ok(p_admin) then raise exception 'not admin'; end if;
  if p_on is null then
    select share_token into v from live_decks where id = p_id;
  elsif p_on then
    select share_token into v from live_decks where id = p_id;
    if v is null then
      v := replace(replace(rtrim(encode(gen_random_bytes(15), 'base64'), '='), '+', '-'), '/', '_');
      update live_decks set share_token = v where id = p_id;
    end if;
  else
    update live_decks set share_token = null where id = p_id;
  end if;
  return v;
end $$;

revoke all on function live_share(text) from public;
revoke all on function live_share_admin(text, uuid, boolean) from public;
grant execute on function live_share(text) to anon, authenticated;
grant execute on function live_share_admin(text, uuid, boolean) to anon, authenticated;

commit;
