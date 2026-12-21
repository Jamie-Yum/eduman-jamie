-- 강의비 장부 (관리자 전용): 관리자 페이지 lectures/fees.html 에서 쓰는 강의 정산 기록. 관리자 = lp__admin_ok
-- Supabase SQL Editor 에서 한 번 실행. 다시 실행해도 안전(멱등).
begin;
create table if not exists lec_fees (
  id uuid primary key default gen_random_uuid(),
  d text not null default '',            -- 시작일 YYYY-MM-DD (월만 알면 YYYY-MM)
  d_end text not null default '',        -- 종료일(여러 날일 때)
  date_text text not null default '',    -- 장부에 적힌 원문 날짜
  year int not null default 0,
  title text not null default '',        -- 요약
  org text not null default '',          -- 조직(고객사)
  agency text not null default '',       -- 에이전시
  contact text not null default '',      -- 담당자
  tel text not null default '',
  audience text not null default '',
  place text not null default '',
  content text not null default '',      -- 컨텐츠
  role text not null default '강사',     -- 강사/메인강사/보조강사/FT/코치/팀리더/디자이너/심사위원/PM/MC/운영
  main text not null default '',         -- 메인강사
  time_text text not null default '',    -- 10:00~17:00
  hours numeric,                         -- 부여 시간
  hours_actual numeric,                  -- 실제 시간
  pay_date text not null default '',     -- 정산일
  paid boolean not null default false,
  amount bigint,                         -- 정산 금액(원)
  per_run bigint,                        -- 1회당
  note text not null default '',         -- 비고
  status text not null default 'done' check (status in ('done','planned','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table lec_fees add column if not exists dates text not null default '';  -- 띄엄띄엄 진행일 목록 YYYY-MM-DD,YYYY-MM-DD
alter table lec_fees add column if not exists kind text not null default 'lecture';  -- lecture 강의 / side 부수익
alter table lec_fees add column if not exists cat text not null default '';  -- 부수익 분류 (사회·MC, 소개·연결, 지원금, 세금·환급 등)
create index if not exists lec_fees_year_idx on lec_fees (year, d);
alter table lec_fees enable row level security;
revoke all on lec_fees from anon, authenticated;

create or replace function fee_admin(p_admin text, p_op text, p_data jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare j jsonb := p_data; v_id uuid; x jsonb; n int := 0;
begin
  if not lp__admin_ok(p_admin) then raise exception 'not admin' using errcode = '42501'; end if;
  if p_op = 'list' then
    return coalesce((select jsonb_agg(to_jsonb(f) order by f.d desc, f.created_at desc) from lec_fees f
      where coalesce((j->>'year')::int, 0) = 0 or f.year = (j->>'year')::int), '[]');
  elsif p_op = 'years' then
    return coalesce((select jsonb_agg(jsonb_build_object('year', y.year, 'n', y.cnt, 'sum', y.s, 'paid', y.p) order by y.year desc)
      from (select year, count(*) cnt, coalesce(sum(amount) filter (where status <> 'cancelled'), 0) s,
                   coalesce(sum(amount) filter (where paid and status <> 'cancelled'), 0) p from lec_fees group by year) y), '[]');
  elsif p_op = 'save' then
    if coalesce(j->>'id', '') = '' then insert into lec_fees default values returning id into v_id; else v_id := (j->>'id')::uuid; end if;
    update lec_fees set
      d = left(coalesce(j->>'d', lec_fees.d), 10), d_end = left(coalesce(j->>'d_end', d_end), 10), date_text = left(coalesce(j->>'date_text', date_text), 60), dates = left(coalesce(j->>'dates', dates), 400),
      kind = case when j->>'kind' in ('lecture','side') then j->>'kind' else kind end, cat = left(coalesce(j->>'cat', cat), 40),
      year = coalesce((j->>'year')::int, nullif(left(coalesce(j->>'d', lec_fees.d), 4), '')::int, year),
      title = left(coalesce(j->>'title', title), 200), org = left(coalesce(j->>'org', org), 120), agency = left(coalesce(j->>'agency', agency), 120),
      contact = left(coalesce(j->>'contact', contact), 120), tel = left(coalesce(j->>'tel', tel), 40), audience = left(coalesce(j->>'audience', audience), 200),
      place = left(coalesce(j->>'place', place), 200), content = left(coalesce(j->>'content', content), 200), role = left(coalesce(j->>'role', role), 40),
      main = left(coalesce(j->>'main', main), 80), time_text = left(coalesce(j->>'time_text', time_text), 80),
      hours = case when j ? 'hours' then nullif(j->>'hours', '')::numeric else hours end,
      hours_actual = case when j ? 'hours_actual' then nullif(j->>'hours_actual', '')::numeric else hours_actual end,
      pay_date = left(coalesce(j->>'pay_date', pay_date), 20), paid = coalesce((j->>'paid')::boolean, paid),
      amount = case when j ? 'amount' then nullif(j->>'amount', '')::bigint else amount end,
      per_run = case when j ? 'per_run' then nullif(j->>'per_run', '')::bigint else per_run end,
      note = left(coalesce(j->>'note', note), 400), status = coalesce(j->>'status', status), updated_at = now()
      where id = v_id;
    return to_jsonb(v_id);
  elsif p_op = 'import' then
    -- d = {rows:[...]} : 장부 일괄 등록 (같은 d+title+org 가 이미 있으면 건너뜀)
    for x in select * from jsonb_array_elements(coalesce(j->'rows', '[]')) loop
      if not exists (select 1 from lec_fees f where f.d = coalesce(x->>'d','') and f.title = coalesce(x->>'title','') and f.org = coalesce(x->>'org','')) then
        insert into lec_fees (d, d_end, date_text, dates, kind, cat, year, title, org, agency, contact, tel, audience, place, content, role, main, time_text, hours, hours_actual, pay_date, paid, amount, per_run, note, status)
        values (left(coalesce(x->>'d',''),10), left(coalesce(x->>'d_end',''),10), left(coalesce(x->>'date_text',''),60), left(coalesce(x->>'dates',''),400),
          case when x->>'kind' = 'side' then 'side' else 'lecture' end, left(coalesce(x->>'cat',''),40),
          coalesce((x->>'year')::int, nullif(left(coalesce(x->>'d',''),4),'')::int, 0),
          left(coalesce(x->>'title',''),200), left(coalesce(x->>'org',''),120), left(coalesce(x->>'agency',''),120), left(coalesce(x->>'contact',''),120), left(coalesce(x->>'tel',''),40),
          left(coalesce(x->>'audience',''),200), left(coalesce(x->>'place',''),200), left(coalesce(x->>'content',''),200), left(coalesce(x->>'role','강사'),40), left(coalesce(x->>'main',''),80),
          left(coalesce(x->>'time_text',''),80), nullif(x->>'hours','')::numeric, nullif(x->>'hours_actual','')::numeric, left(coalesce(x->>'pay_date',''),20),
          coalesce((x->>'paid')::boolean, false), nullif(x->>'amount','')::bigint, nullif(x->>'per_run','')::bigint, left(coalesce(x->>'note',''),400),
          case when coalesce(x->>'status','done') in ('done','planned','cancelled') then x->>'status' else 'done' end);
        n := n + 1;
      end if;
    end loop;
    return to_jsonb(n);
  elsif p_op = 'delete' then
    delete from lec_fees where id = (j->>'id')::uuid; return 'true';
  end if;
  raise exception 'bad op';
end $$;
revoke all on function fee_admin(text, text, jsonb) from public;
grant execute on function fee_admin(text, text, jsonb) to anon, authenticated;
commit;
select 'ok' as setup;
