// 관리자 비밀번호 창 (Visual Talk·FC·ACTIVELY와 같은 비밀번호). LP(room/lp.js) 필요
// AdminGate.require(check) : check(pw)가 성공할 때까지 창을 띄우고 결과를 돌려줌
window.AdminGate = (() => {
  const css = `.ag-bg{position:fixed;inset:0;background:rgba(15,22,40,.55);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;z-index:999;padding:20px}
.ag-box{background:#fff;border-radius:16px;padding:26px 24px;width:100%;max-width:340px;box-shadow:0 20px 60px rgba(0,0,0,.25);font-family:Pretendard,"Malgun Gothic",system-ui,sans-serif;color:#1d1d1f}
.ag-box h3{margin:0 0 4px;font-size:19px}.ag-box p{margin:0 0 16px;color:#5f6368;font-size:13px}
.ag-box input{width:100%;box-sizing:border-box;padding:11px 13px;border:1.5px solid #e4e2dc;border-radius:10px;font:inherit;font-size:15px;outline:none}
.ag-box input:focus{border-color:#1b2a4a}.ag-err{color:#d33;font-size:12.5px;min-height:18px;margin:6px 0}
.ag-row{display:flex;gap:8px}.ag-row button{flex:1;padding:11px;border-radius:10px;border:1px solid #e4e2dc;background:#f7f6f3;font:inherit;font-weight:700;cursor:pointer}
.ag-row .ok{background:#1b2a4a;border-color:#1b2a4a;color:#fff}`;
  function open(check, opt = {}) {
    return new Promise(resolve => {
      if (!document.getElementById('agCss')) { const s = document.createElement('style'); s.id = 'agCss'; s.textContent = css; document.head.appendChild(s); }
      const bg = document.createElement('div'); bg.className = 'ag-bg';
      bg.innerHTML = `<div class="ag-box"><h3>관리자 확인</h3><p>${opt.msg || '관리자 비밀번호를 입력해 주세요'}</p>
        <input type="password" autocomplete="current-password" placeholder="관리자 비밀번호"><div class="ag-err"></div>
        <div class="ag-row">${opt.cancel === false ? '' : '<button class="no">취소</button>'}<button class="ok">확인</button></div></div>`;
      document.body.appendChild(bg);
      const inp = bg.querySelector('input'), err = bg.querySelector('.ag-err'), ok = bg.querySelector('.ok');
      inp.focus();
      const go = async () => {
        if (!inp.value) return err.textContent = '비밀번호를 입력해 주세요';
        ok.disabled = true; err.textContent = '확인 중...';
        try { const r = await check(inp.value); LP.admin.set(inp.value); bg.remove(); resolve(r); }
        catch (e) { err.textContent = e.message || '비밀번호가 맞지 않습니다'; ok.disabled = false; inp.select(); }
      };
      ok.onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') go(); };
      const no = bg.querySelector('.no'); if (no) no.onclick = () => { bg.remove(); resolve(null); };
    });
  }
  async function require(check, opt) {
    const saved = LP.admin.get();
    if (saved) { try { return await check(saved); } catch (e) { LP.admin.set(''); } }
    return open(check, opt);
  }
  return { require, open };
})();
