-- 강의 문의 메일 알림 (2026-12-14)
-- 문의가 저장되면 DB가 직접 Apps Script 웹 앱으로 알림 요청 (주소·비밀값은 DB 안에만, 공개 HTML엔 없음)
create extension if not exists pg_net;
create table if not exists lp_notify (id int primary key default 1 check (id = 1), url text, secret text);
alter table lp_notify enable row level security;
revoke all on lp_notify from anon, authenticated;

create or replace function lp__notify_inquiry() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
declare c lp_notify;
begin
  select * into c from lp_notify where id = 1;
  if c.url is null or c.url = '' then return new; end if;
  perform net.http_post(
    url := c.url,
    body := jsonb_build_object('secret', c.secret, 'name', new.name, 'org', new.org, 'contact', new.contact, 'topic', new.topic, 'message', new.message),
    headers := '{"Content-Type":"application/json"}'::jsonb);
  return new;
exception when others then return new;
end $$;
revoke all on function lp__notify_inquiry() from public, anon, authenticated;

drop trigger if exists lp_inquiry_notify on lp_inquiries;
create trigger lp_inquiry_notify after insert on lp_inquiries for each row execute function lp__notify_inquiry();

-- 비밀값·주소는 SQL 편집기에서 따로 넣음 (저장소에 올리지 않음)
-- insert into lp_notify(id, secret, url) values (1, '...', 'https://script.google.com/macros/s/.../exec')
--   on conflict (id) do update set secret = excluded.secret, url = excluded.url;
