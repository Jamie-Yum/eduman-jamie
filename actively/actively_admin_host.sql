-- ACTIVELY: 다른 PC에서 만든 활동도 관리자 비밀번호로 고칠 수 있게 (2026-12-22)
-- actv_host_op의 진행자 키 확인에서, 키가 달라도 관리자 비밀번호가 맞으면 통과. 여러 번 실행해도 안전
do $$ declare d text; begin
  select pg_get_functiondef('actv_host_op(text,text,text,text,jsonb,jsonb,jsonb,text)'::regprocedure) into d;
  if position('v_key <> p_key and not' in d) = 0 then
    d := replace(d, 'elsif v_key <> p_key then', 'elsif v_key <> p_key and not coalesce(actv_check_pin(p_pin), false) then');
    execute d;
  end if;
end $$;

select position('v_key <> p_key and not' in pg_get_functiondef('actv_host_op(text,text,text,text,jsonb,jsonb,jsonb,text)'::regprocedure)) > 0 as admin_ok;
