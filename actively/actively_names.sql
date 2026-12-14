-- ACTIVELY 응답자 이름 기록 (투표·워드클라우드·만족도·슬라이더)
create table if not exists actv_names (
  id bigserial primary key,
  room_code text not null,
  kind text not null check (kind in ('poll','wc','rating','slider')),
  item text not null default '',
  nickname text not null check (length(nickname) between 1 and 30),
  val text check (length(val) <= 60),
  ts timestamptz default now()
);
create index if not exists actv_names_room on actv_names(room_code, kind);
alter table actv_names enable row level security;
drop policy if exists actv_read on actv_names;
drop policy if exists actv_answer on actv_names;
create policy actv_read on actv_names for select to anon, authenticated using (true);
create policy actv_answer on actv_names for insert to anon, authenticated
  with check (exists (select 1 from actv_sessions s where s.room_code = actv_names.room_code and s.active is not false));
grant select, insert on actv_names to anon, authenticated;
grant usage on sequence actv_names_id_seq to anon, authenticated;

-- 진행자 함수가 actv_names도 지울 수 있게
do $$ declare d text; begin
  select pg_get_functiondef('actv_host_op(text,text,text,text,jsonb,jsonb,jsonb,text)'::regprocedure) into d;
  if position('actv_names' in d) = 0 then
    d := replace(d, '''actv_postits'') then', '''actv_postits'',''actv_names'') then');
    execute d;
  end if;
end $$;

select position('actv_names' in pg_get_functiondef('actv_host_op(text,text,text,text,jsonb,jsonb,jsonb,text)'::regprocedure)) > 0 as host_ok;
