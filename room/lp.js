// 강의 협업 공간 공통: DB 함수 호출 (테이블 직접 접근 없음)
const LP = (() => {
  const URL_ = 'https://dvlrzbckneucpvlacdll.supabase.co/rest/v1/rpc/';
  const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR2bHJ6YmNrbmV1Y3B2bGFjZGxsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ5ODE0OTUsImV4cCI6MjA5MDU1NzQ5NX0.ofzGfyjndiT-FAIcG9TCFtUSXsagTBYOnhsP91vx0sE';
  const MSG = { 'wrong password': '비밀번호가 맞지 않습니다', 'not found': '프로젝트를 찾을 수 없습니다. 링크를 확인해 주세요', 'not admin': '관리자 비밀번호가 맞지 않습니다', 'not allowed': '강사만 할 수 있는 작업입니다' };
  async function rpc(fn, args) {
    let r;
    try {
      r = await fetch(URL_ + fn, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}) });
    } catch (e) { throw new Error('인터넷 연결을 확인해 주세요'); }
    const t = await r.text();
    let d = null; try { d = t ? JSON.parse(t) : null; } catch (e) {}
    if (!r.ok) { const m = (d && d.message) || t; throw new Error(MSG[m] || m || ('오류 ' + r.status)); }
    return d;
  }
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const link = s => esc(s).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  const date = s => { if (!s) return ''; const d = new Date(s); return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const admin = { get: () => localStorage.getItem('lp_admin') || sessionStorage.getItem('lp_admin') || '', set: v => { sessionStorage.removeItem('lp_admin'); v ? localStorage.setItem('lp_admin', v) : localStorage.removeItem('lp_admin'); } };
  function toast(msg, bad) {
    let t = document.getElementById('lpToast');
    if (!t) { t = document.createElement('div'); t.id = 'lpToast'; document.body.appendChild(t); }
    t.textContent = msg; t.className = bad ? 'bad show' : 'show';
    clearTimeout(t._h); t._h = setTimeout(() => t.className = '', bad ? 4000 : 1800);
  }
  return { rpc, esc, link, date, admin, toast, cfg: { url: URL_, key: KEY } };
})();
