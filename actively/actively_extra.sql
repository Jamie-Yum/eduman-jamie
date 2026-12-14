-- ACTIVELY 응답 마감 (2026-12-14): 활동별 마감 상태
alter table actv_sessions add column if not exists closed jsonb not null default '{}'::jsonb;
