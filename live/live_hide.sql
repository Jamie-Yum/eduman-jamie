-- 공유 링크: 숨긴 장표는 서버에서부터 빼고 준다 (live_hf.sql의 live_share를 바꿈)
create or replace function live_share(p_token text) returns jsonb
language sql security definer set search_path = public as $$
  select jsonb_build_object('title', d.title, 'opts', d.opts, 'slides', coalesce((
    select jsonb_agg((s - 'note' - 'url') order by o) from jsonb_array_elements(d.slides) with ordinality t(s, o)
    where s->>'k' <> 'pdf' and coalesce(s->>'hide', '') <> 'true'), '[]'))
  from live_decks d where length(coalesce(p_token, '')) >= 16 and d.share_token = p_token;
$$;
