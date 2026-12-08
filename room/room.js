(() => {
  const { rpc, esc, link, date, admin, toast } = LP;
  const $ = id => document.getElementById(id);
  const token = new URLSearchParams(location.search).get('p') || '';
  const PK = 'lp_pass_' + token;
  let pass = sessionStorage.getItem(PK) || '';
  let name = localStorage.getItem('lp_name') || '';
  let D = null, role = '', tab = location.hash.slice(1) || 'overview', dirtySum = false;

  const TABS = [['overview', '요청 정리'], ['curriculum', '커리큘럼'], ['decision', '결정 기록'], ['todo', '할 일'], ['file', '자료'], ['result', '사후 기록'], ['talk', '자유 대화']];
  const SUM = [['goal', '교육 목적 (왜 이 교육이 필요한가)', 1], ['change', '교육 후 기대하는 변화', 1], ['target', '대상·인원'], ['when', '일정·시간'], ['place', '장소·환경 (온/오프라인, 장비)'], ['contact', '담당자 연락 창구'], ['context', '조직 상황·배경', 1], ['limits', '유의사항·제약 (피할 주제, 예산 등)', 1]];

  // ---------- 입장 ----------
  function showGate(msg) {
    $('app').hidden = true; $('gate').hidden = false;
    $('gName').value = name; $('gErr').textContent = msg || '';
    if (!token) { $('gateTitle').textContent = '링크를 확인해 주세요'; $('gErr').textContent = '프로젝트 링크 전체를 그대로 열어 주세요.'; }
    setTimeout(() => (name ? $('gPass') : $('gName')).focus(), 50);
  }
  $('gGo').onclick = async () => {
    name = $('gName').value.trim(); pass = $('gPass').value.trim();
    if (!name) { $('gErr').textContent = '이름을 입력해 주세요'; return; }
    localStorage.setItem('lp_name', name);
    $('gGo').disabled = true;
    try { await load(); sessionStorage.setItem(PK, pass); }
    catch (e) { $('gErr').textContent = e.message; }
    $('gGo').disabled = false;
  };
  $('gPass').onkeydown = e => { if (e.key === 'Enter') $('gGo').click(); };
  $('bOut').onclick = () => { sessionStorage.removeItem(PK); pass = ''; if (role === 'instructor') location.href = 'admin.html'; else showGate(); };
  $('bReload').onclick = () => load().then(() => toast('새로고침했습니다')).catch(e => toast(e.message, 1));

  // ---------- 읽기 ----------
  async function load() {
    D = await rpc('lp_room', { p_token: token, p_pass: pass || null, p_admin: admin.get() || null });
    role = D.role;
    if (role === 'instructor' && !name) name = '강사';
    $('gate').hidden = true; $('app').hidden = false;
    render();
  }
  async function write(op, data, ok) {
    try {
      const r = await rpc('lp_room_write', { p_token: token, p_pass: pass || null, p_admin: admin.get() || null, p_op: op, p_data: data });
      await load(); if (ok) toast(ok); return r;
    } catch (e) { toast(e.message, 1); throw e; }
  }

  // ---------- 그리기 ----------
  const items = k => D.items.filter(i => i.kind === k);
  const cmts = id => D.comments.filter(c => (c.item_id || null) === id);
  const whoTag = (r, a) => `<span class="who ${r}">${r === 'instructor' ? '강사' : '담당자'}</span> ${esc(a)}`;
  const canEdit = it => role === 'instructor' || it.role === 'client';

  function render() {
    const p = D.project;
    document.title = (p.title || '강의 협업 공간') + ' · 강의 협업 공간';
    $('roleTag').textContent = role === 'instructor' ? '강사로 보는 중' : `${name} 님 (담당자)`;
    $('pTitle').textContent = p.title || '(제목 없음)';
    $('pClient').textContent = p.client || '고객사 미정';
    $('pStatus').textContent = p.status;
    $('pUpdated').textContent = '최근 변경 ' + date(p.updated_at);
    const lp = $('pLecture'); lp.hidden = !p.lecture_path; if (p.lecture_path) lp.href = '../' + p.lecture_path.replace(/^\/+/, '');
    document.querySelectorAll('.only-ins').forEach(e => e.hidden = role !== 'instructor');

    const count = { curriculum: items('curriculum').length, decision: items('decision').length, todo: items('todo').filter(t => !t.done).length, file: items('file').length, result: items('result').length, talk: cmts(null).length };
    $('tabs').innerHTML = TABS.map(([k, t]) => `<button data-k="${k}" class="${k === tab ? 'on' : ''}">${t}${count[k] ? `<span class="n">${count[k]}</span>` : ''}</button>`).join('');
    document.querySelectorAll('section[data-tab]').forEach(s => s.classList.toggle('on', s.dataset.tab === tab));

    if (!dirtySum) renderSummary();
    $('eTitle').value = p.title; $('eClient').value = p.client; $('eStatus').value = p.status; $('eLecture').value = p.lecture_path;

    renderCards('curriculum', '아직 올라온 커리큘럼이 없습니다');
    renderCards('decision', '아직 확정된 내용이 없습니다');
    renderCards('file', '공유된 자료가 없습니다');
    renderCards('result', '교육 후 결과를 여기에 기록합니다');
    renderTodos();
    $('talk').innerHTML = thread(null, true);
  }

  function renderSummary() {
    const s = D.project.summary || {};
    $('summary').innerHTML = SUM.map(([k, t, wide]) => `<label class="${wide ? 'wide' : ''}">${t}${wide ? `<textarea data-s="${k}" rows="3">${esc(s[k])}</textarea>` : `<input data-s="${k}" value="${esc(s[k])}">`}</label>`).join('');
    $('sumState').textContent = s._by ? `마지막 저장: ${s._by} · ${date(s._at)}` : '';
  }
  $('summary').oninput = () => { dirtySum = true; $('sumState').textContent = '저장하지 않은 변경이 있습니다'; };
  $('bSaveSum').onclick = async () => {
    const s = {}; document.querySelectorAll('[data-s]').forEach(e => s[e.dataset.s] = e.value.trim());
    s._by = (role === 'instructor' ? '강사 ' : '담당자 ') + name; s._at = new Date().toISOString();
    dirtySum = false; await write('update_project', { summary: s }, '저장했습니다').catch(() => dirtySum = true);
  };
  $('bSaveProj').onclick = () => write('update_project', { title: $('eTitle').value.trim(), client: $('eClient').value.trim(), status: $('eStatus').value, lecture_path: $('eLecture').value.trim() }, '저장했습니다');

  function renderCards(kind, empty) {
    let list = items(kind);
    if (kind === 'curriculum') list = list.slice().sort((a, b) => b.version - a.version);
    else list = list.slice().sort((a, b) => b.created_at.localeCompare(a.created_at));
    const latest = kind === 'curriculum' && list[0] ? list[0].id : null;
    $('list-' + kind).innerHTML = list.length ? list.map(it => `
      <div class="card ${it.role}" data-id="${it.id}">
        <div class="hd">
          <div>
            <h3>${kind === 'curriculum' ? `<span class="ver ${it.id === latest ? '' : 'old'}">v${it.version}${it.id === latest ? ' 최신' : ''}</span>` : ''}${esc(it.title) || '(제목 없음)'}</h3>
            <div class="by">${whoTag(it.role, it.author)} · ${date(it.created_at)}${it.updated_at !== it.created_at ? ' (수정됨)' : ''}</div>
          </div>
          ${canEdit(it) ? `<div class="acts"><button class="btn sm" data-edit="${it.id}">수정</button><button class="btn sm del" data-del="${it.id}">삭제</button></div>` : ''}
        </div>
        ${it.url ? `<div class="body">🔗 <a href="${esc(/^https?:\/\//.test(it.url) ? it.url : 'https://' + it.url)}" target="_blank" rel="noopener">${esc(it.url)}</a></div>` : ''}
        ${it.body ? `<div class="body">${link(it.body)}</div>` : ''}
        ${thread(it.id)}
      </div>`).join('') : `<div class="empty">${empty}</div>`;
  }

  function thread(itemId, big) {
    const cs = cmts(itemId);
    return `<div class="${big ? '' : 'thread'}">
      ${cs.map(c => `<div class="cmt"><div class="t">${whoTag(c.role, c.author)} ${link(c.body)}</div><span class="d">${date(c.created_at)}</span>${role === 'instructor' || c.role === 'client' ? `<button class="btn sm del" data-dc="${c.id}">✕</button>` : ''}</div>`).join('')}
      ${big && !cs.length ? '<div class="empty">아직 대화가 없습니다</div>' : ''}
      <div class="cbox"><textarea placeholder="${itemId ? '이 항목에 의견 남기기' : '메시지 남기기'}" data-cbox="${itemId || ''}" rows="${big ? 3 : 1}"></textarea><button class="btn" data-csend="${itemId || ''}">남기기</button></div>
    </div>`;
  }

  function renderTodos() {
    const list = items('todo').slice().sort((a, b) => (a.done - b.done) || String(a.due || '9').localeCompare(String(b.due || '9')));
    const today = new Date().toISOString().slice(0, 10);
    $('list-todo').innerHTML = list.length ? list.map(t => `
      <div class="todo ${t.done ? 'done' : ''}">
        <input type="checkbox" data-chk="${t.id}" ${t.done ? 'checked' : ''}>
        <span class="t">${esc(t.title)} <span class="by">${whoTag(t.role, t.author)}</span></span>
        ${t.due ? `<span class="due ${!t.done && t.due < today ? 'late' : ''}">~${t.due.slice(5).replace('-', '/')}</span>` : ''}
        ${canEdit(t) ? `<button class="btn sm del" data-del="${t.id}">✕</button>` : ''}
      </div>`).join('') : '<div class="empty">할 일을 추가해 주세요</div>';
  }

  // ---------- 이벤트 ----------
  $('tabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; tab = b.dataset.k; history.replaceState(null, '', '#' + tab); render(); };
  document.addEventListener('click', async e => {
    const t = e.target;
    if (t.dataset.csend !== undefined) {
      const box = t.parentElement.querySelector('textarea'); const body = box.value.trim(); if (!body) return;
      t.disabled = true; await write('add_comment', { item_id: t.dataset.csend || null, body, author: name }).catch(() => {}); t.disabled = false;
    } else if (t.dataset.dc) {
      if (confirm('이 의견을 지울까요?')) write('delete_comment', { id: t.dataset.dc }, '지웠습니다');
    } else if (t.dataset.del) {
      if (confirm('이 항목과 달린 의견을 모두 지울까요?')) write('delete_item', { id: t.dataset.del }, '지웠습니다');
    } else if (t.dataset.edit) {
      const it = D.items.find(i => i.id === t.dataset.edit); const card = t.closest('.card');
      if (card.querySelector('.edit-area')) return;
      const ed = document.createElement('div'); ed.className = 'edit-area';
      ed.innerHTML = `<input value="${esc(it.title)}" data-f="title">${it.kind === 'file' || it.kind === 'result' ? `<input value="${esc(it.url)}" data-f="url" placeholder="링크">` : ''}<textarea rows="8" data-f="body">${esc(it.body)}</textarea><div class="row"><button class="btn pri" data-save>저장</button><button class="btn" data-cancel>취소</button></div>`;
      card.querySelector('.hd').after(ed);
      ed.querySelector('[data-cancel]').onclick = () => ed.remove();
      ed.querySelector('[data-save]').onclick = () => { const d = { id: it.id }; ed.querySelectorAll('[data-f]').forEach(x => d[x.dataset.f] = x.value); write('update_item', d, '수정했습니다'); };
    }
  });
  document.addEventListener('change', e => { if (e.target.dataset.chk) write('update_item', { id: e.target.dataset.chk, done: e.target.checked }); });
  document.addEventListener('keydown', e => { if (e.target.dataset.cbox !== undefined && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) e.target.parentElement.querySelector('button').click(); });

  const add = async (kind, f, clear) => {
    const d = { kind, author: name, ...f };
    if (!(d.title || '').trim() && !(d.url || '').trim()) { toast('제목을 입력해 주세요', 1); return; }
    await write('add_item', d, '추가했습니다'); clear.forEach(id => $(id).value = '');
  };
  $('cCopy').onclick = () => { const l = items('curriculum').sort((a, b) => b.version - a.version)[0]; if (!l) return toast('이전 버전이 없습니다', 1); $('cBody').value = l.body; $('cTitle').focus(); };
  $('cAdd').onclick = () => add('curriculum', { title: $('cTitle').value.trim(), body: $('cBody').value }, ['cTitle', 'cBody']);
  $('dAdd').onclick = () => add('decision', { title: $('dTitle').value.trim(), body: $('dBody').value }, ['dTitle', 'dBody']);
  $('tAdd').onclick = () => add('todo', { title: $('tTitle').value.trim(), due: $('tDue').value }, ['tTitle', 'tDue']);
  $('tTitle').onkeydown = e => { if (e.key === 'Enter') $('tAdd').click(); };
  $('fAdd').onclick = () => add('file', { title: $('fTitle').value.trim() || $('fUrl').value.trim(), url: $('fUrl').value.trim(), body: $('fBody').value }, ['fTitle', 'fUrl', 'fBody']);
  $('rAdd').onclick = () => add('result', { title: $('rTitle').value.trim(), body: $('rBody').value, url: $('rUrl').value.trim() }, ['rTitle', 'rBody', 'rUrl']);

  // 다른 사람이 쓴 내용 자동 반영 (입력 중이면 건너뜀)
  setInterval(() => {
    if (document.hidden || $('app').hidden) return;
    const a = document.activeElement;
    if (a && (a.tagName === 'TEXTAREA' || a.tagName === 'INPUT') && a.value) return;
    if (document.querySelector('.edit-area')) return;
    load().catch(() => {});
  }, 20000);

  // 시작
  if (!token) showGate();
  else if (pass || admin.get()) load().catch(e => { sessionStorage.removeItem(PK); pass = ''; showGate(admin.get() ? '' : e.message); });
  else showGate();
})();
