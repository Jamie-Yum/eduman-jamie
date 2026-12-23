-- 라이브 덱 저장: 내가 본 뒤로 다른 곳에서 바뀌었으면 쓰지 않고 알려 준다 (기존 함수는 그대로 둠)
begin;

create or replace function live_save(p_admin text, p_id uuid, p_base timestamptz, p_title text default null, p_pdf text default null, p_slides jsonb default null, p_opts jsonb default null) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v timestamptz; e jsonb;
begin
  if not lp__admin_ok(p_admin) then raise exception 'not admin'; end if;
  if p_slides is not null then
    if jsonb_typeof(p_slides) <> 'array' or jsonb_array_length(p_slides) > 500 then raise exception 'bad slides'; end if;
    for e in select * from jsonb_array_elements(p_slides) loop
      if not live__slide_ok(e) then raise exception 'bad slide'; end if;
    end loop;
  end if;
  if p_opts is not null and (jsonb_typeof(p_opts) <> 'object' or length(p_opts::text) > 2000) then raise exception 'bad opts'; end if;
  select updated_at into v from live_decks where id = p_id for update;
  if not found then raise exception 'deck gone'; end if;
  if p_base is null or v <> p_base then return jsonb_build_object('conflict', true, 'v', v); end if;
  update live_decks set title = coalesce(left(p_title, 100), title), pdf_name = coalesce(left(p_pdf, 200), pdf_name),
    slides = coalesce(p_slides, slides), opts = coalesce(p_opts, opts), updated_at = clock_timestamp()
    where id = p_id returning updated_at into v;
  return jsonb_build_object('v', v);
end $$;

-- 바뀐 때만 확인 (내용은 받지 않음)
create or replace function live_ver(p_admin text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not lp__admin_ok(p_admin) then raise exception 'not admin'; end if;
  return (select to_jsonb(updated_at) from live_decks where id = p_id);
end $$;

revoke all on function live_save(text, uuid, timestamptz, text, text, jsonb, jsonb), live_ver(text, uuid) from public;
grant execute on function live_save(text, uuid, timestamptz, text, text, jsonb, jsonb), live_ver(text, uuid) to anon, authenticated;
commit;
notify pgrst, 'reload schema';
