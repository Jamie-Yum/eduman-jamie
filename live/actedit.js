/* 활동 장표 편집기: 종류 고르기 + 질문·선택지를 쓰면 저장할 때 도구에 활동을 만들고(또는 고치고) 링크를 자동으로 연결한다.
   AE.mount(box, slide, onChange) → { commit() } : commit이 true를 돌려주면 slide에 url·act가 채워져 있다 */
const AE = (() => {
  // 게시판 틀(영웅의 여정·사계절·4MAT)은 구역이 정해진 BULLETIN이다. 종류는 bulletin으로 저장하고 구역 이름으로 알아본다
  const TPL = PIC.T;
  const K = {
    poll: ['투표', '하나 고르기'], wordcloud: ['워드클라우드', '단어 모으기'], postit: ['포스트잇', '짧은 의견'],
    vt: ['사진 고르기', 'VISUAL TALK'], bulletin: ['게시판', 'BULLETIN'], fc: ['FC 카드', '카드 대화'], maze: ['MAZE', '침묵의 길 찾기'], link: ['링크로 연결', '이미 만든 활동'],
  };
  const ACTV = ['poll', 'wordcloud', 'postit'];
  const ETC = { quiz: '퀴즈', quiz_edit: '퀴즈', rating: '만족도', slider: '슬라이더', qa: 'Q&A' };
  const esc = LP.esc, blank = () => ({ q: '', opts: ['', ''], open: true, max: 1, intro: '', secs: ['자유롭게'], n: 0 });

  // ---------- 도구와 주고받기 ----------
  const host = (fn, op, d = {}) => LP.rpc(fn, { p_admin: LP.admin.get(), p_op: op, p_data: d });
  const read = async (t, room, sel) => {
    const r = await fetch(`${LP.cfg.url.replace(/rpc\/$/, '')}${t}?room_code=eq.${encodeURIComponent(room)}&select=${sel}`, { headers: { apikey: LP.cfg.key, Authorization: 'Bearer ' + LP.cfg.key } });
    if (!r.ok) throw new Error('활동을 불러오지 못했습니다'); return (await r.json())[0];
  };
  // ACTIVELY 화면과 같은 진행자 키를 쓴다 (이 브라우저에서는 ACTIVELY에서도 이어서 진행 가능)
  const hostKey = () => { let k = localStorage.getItem('actively_hostKey'); if (!k) { k = Date.now().toString(36) + Math.random().toString(36).slice(2, 8); localStorage.setItem('actively_hostKey', k); } return k; };
  const actv = (room, op, table, a = {}) => LP.rpc('actv_host_op', { p_room: room, p_key: hostKey(), p_op: op, p_table: table, p_rows: a.rows || null, p_match: a.match || {}, p_patch: a.patch || null, p_pin: LP.admin.get() })
    .catch(e => { throw new Error(/not host/.test(e.message) ? '다른 PC에서 만든 ACTIVELY 활동이라 여기서는 고칠 수 없습니다' : e.message); });
  const parse = url => { const m = String(url || '').match(/^(actively|vt|fc|bulletin)\/\?(?:join|c)=([A-Za-z0-9]+)/); return m ? { tool: m[1], code: m[2] } : null; };

  // 연결된 활동 읽기 → { kind, id, data }
  async function load(url) {
    const p = parse(url); if (!p) return null;
    const d = blank();
    if (p.tool === 'actively') {
      const s = await read('actv_sessions', p.code, 'title,active_activity,postit_q'); if (!s) return { kind: 'link', why: 'ACTIVELY에서 이 활동을 찾지 못했습니다' };
      const kind = s.active_activity;
      if (!ACTV.includes(kind)) return { kind: 'link', why: `${ETC[kind] || '이 활동'}은(는) ACTIVELY에서 고쳐 주세요` };
      if (kind === 'poll') { const v = await read('actv_polls', p.code, 'question,options,votes,live') || {}; d.q = v.question || ''; d.opts = v.options || []; d.open = !!v.live; d.n = Object.values(v.votes || {}).reduce((a, b) => a + (+b || 0), 0); }
      else d.q = (kind === 'postit' ? s.postit_q : s.title) || '';
      return { kind, id: p.code, data: d };
    }
    const fn = { vt: 'vt_host', fc: 'fc_host', bulletin: 'bl_host' }[p.tool], x = (await host(fn, 'list')).find(r => r.code === p.code);
    if (!x) return { kind: 'link', why: `${K[p.tool][0]}에서 이 활동을 찾지 못했습니다` };
    if (p.tool === 'vt') { d.q = x.question || ''; d.max = x.max_picks || 1; d.open = !!x.open; d.n = x.people || 0; }
    else if (p.tool === 'fc') d.q = x.title || '';
    else { const { board: b } = await host(fn, 'get', { id: x.id }); d.q = b.title || ''; d.intro = b.intro || ''; d.secs = b.sections && b.sections.length ? b.sections : ['자유롭게']; d.open = !b.locked; d.n = x.posts || 0; }
    return { kind: p.tool, id: x.id, data: d };
  }

  async function create(kind, d, title) {
    if (ACTV.includes(kind)) {
      const row = { ctx: 'edu', title: kind === 'wordcloud' ? d.q : '', active: true, active_activity: kind, participants: 0, responses: 0, postit_q: kind === 'postit' ? d.q : null };
      let room;
      for (let i = 0; ; i++) {
        room = String(Math.floor(100000 + Math.random() * 900000));
        try { await actv(room, 'upsert', 'actv_sessions', { rows: [row] }); break; } catch (e) { if (i > 4 || !/room taken|다른 PC/.test(e.message)) throw e; }
      }
      if (kind === 'poll') await actv(room, 'upsert', 'actv_polls', { rows: [{ live: d.open, question: d.q, options: d.opts, votes: {} }] });
      try { const L = JSON.parse(localStorage.getItem('actively_sessions') || '[]'); L.push({ code: room, ctx: 'edu', title, time: new Date().toLocaleString('ko-KR') }); localStorage.setItem('actively_sessions', JSON.stringify(L.slice(-20))); } catch (e) {}
      return { id: room, url: 'actively/?join=' + room };
    }
    if (kind === 'vt') { const r = await host('vt_host', 'create', { title, question: d.q, max_picks: d.max }); if (!d.open) await host('vt_host', 'update', { id: r.id, open: false }); return { id: r.id, url: 'vt/?c=' + r.code }; }
    if (kind === 'fc') { const r = await host('fc_host', 'create', { title: d.q }); return { id: r.id, url: 'fc/?c=' + r.code }; }
    const r = await host('bl_host', 'create', { title: d.q, sections: d.secs });
    if (d.intro || !d.open) await host('bl_host', 'update', { id: r.id, intro: d.intro, locked: !d.open });
    return { id: r.id, url: 'bulletin/?c=' + r.code };
  }

  // 복제한 장표용: 같은 질문으로 빈 활동을 새로 만들어 연결한다. 못 만들면 연결을 비우고 false
  async function clone(s) {
    if (!s.url) return true;
    const url = s.url; s.url = '';
    try { const x = await load(url); if (!x || !x.data) return false;
      const r = await create(x.kind, { ...x.data, open: true, n: 0 }, s.label || x.data.q); s.url = r.url; s.act = x.kind; return true; } catch (e) { return false; }
  }

  // 바뀐 것만 보낸다. 그만두면 false
  async function update(kind, id, o, d) {
    if (kind === 'poll') {
      const renew = d.q !== o.q || JSON.stringify(d.opts) !== JSON.stringify(o.opts);
      if (renew) {
        const now = await read('actv_polls', id, 'votes'), n = Object.values((now && now.votes) || {}).reduce((a, b) => a + (+b || 0), 0);
        if (n && !confirm(`이미 ${n}표가 들어왔습니다. 질문이나 선택지를 바꾸면 받은 표를 모두 지우고 새로 받습니다. 바꿀까요?`)) return false;
        await actv(id, 'upsert', 'actv_polls', { rows: [{ live: d.open, question: d.q, options: d.opts, votes: {} }] });
        if (n) await actv(id, 'delete', 'actv_names', { match: { kind: 'poll' } }).catch(() => {});
      } else await actv(id, 'update', 'actv_polls', { patch: { live: d.open } });
    } else if (kind === 'wordcloud') await actv(id, 'update', 'actv_sessions', { patch: { title: d.q } });
    else if (kind === 'postit') await actv(id, 'update', 'actv_sessions', { patch: { postit_q: d.q } });
    else if (kind === 'vt') await host('vt_host', 'update', { id, question: d.q, max_picks: d.max, open: d.open });
    else if (kind === 'bulletin') {
      await host('bl_host', 'update', { id, title: d.q, intro: d.intro, sections: d.secs, locked: !d.open });
      // 구역 수가 같으면 이름만 바꾼 것으로 보고 글도 옮긴다
      if (d.secs.length === o.secs.length) for (let i = 0; i < d.secs.length; i++) if (d.secs[i] !== o.secs[i] && !d.secs.includes(o.secs[i]) && !o.secs.includes(d.secs[i])) await host('bl_host', 'update', { id, rename: { from: o.secs[i], to: d.secs[i] } });
    }
    return true;
  }

  // ---------- 화면 ----------
  function mount(box, s, onChange) {
    let kind = '', org = null, why = '', busy = !!s.url, same = true, d = blank();
    const $ = q => box.querySelector(q), tpl = () => kind === 'bulletin' ? PIC.of(d.secs) : '';
    if (LV.game(s)) kind = 'maze';
    const toolUrl = () => { const p = parse(s.url); if (!p) return ''; if (p.tool === 'actively') return SITE.tools + 'actively/'; return `${SITE.tools}${p.tool}/host.html${org && org.id ? `?${p.tool === 'bulletin' ? 'b' : 's'}=${org.id}` : ''}`; };
    const Q = { poll: '질문', wordcloud: '질문', postit: '질문', vt: '질문', bulletin: '게시판 제목', fc: '카드 활동 제목' };

    function draw() {
      const made = kind && kind !== 'link' && kind !== 'maze';
      box.innerHTML = `<div class="ae-ks">${Object.entries(K).flatMap(([k, v]) => k === 'link' ? [...Object.entries(TPL).map(([t, x]) => ['', [x.n, x.d], t]), [k, v]] : [[k, v]]).map(([k, [n, t], tp]) => `<button type="button" data-k="${k}" ${tp ? `data-tp="${tp}"` : ''} class="${(tp ? tp === tpl() : k === kind && !(k === 'bulletin' && tpl())) ? 'on' : ''}" ${busy ? 'disabled' : ''}><b>${n}</b><small>${t}</small></button>`).join('')}</div>`
        + (busy ? '<p class="ae-m">연결된 활동을 불러오는 중…</p>' : !kind ? '<p class="ae-m">활동 종류를 골라 주세요. 저장하면 활동이 만들어지고 이 장표에 바로 연결됩니다.</p>' : '')
        + `<label>${made ? `${Q[kind]} (화면 제목)` : '활동 이름 (화면 제목)'}<input data-f="label" maxlength="100" value="${esc(s.label || '')}" placeholder="예) 오늘 내 기분은?"></label>`
        + (made && !busy && kind !== 'fc' ? `<label class="ck"><input type="checkbox" data-same ${same ? '' : 'checked'}>휴대폰에는 다른 문구로 보이기</label>${same ? '' : `<label>휴대폰에 보이는 ${Q[kind]}<input data-q maxlength="${kind === 'fc' || kind === 'bulletin' ? 100 : 200}" value="${esc(d.q)}"></label>`}` : '')
        + (busy ? '' : kind === 'poll' ? `<div class="ae-o"><span>선택지</span>${d.opts.map((o, i) => `<div><input data-o="${i}" maxlength="80" value="${esc(o)}" placeholder="선택지 ${i + 1}"><button type="button" data-x="${i}" title="지우기" ${d.opts.length < 3 ? 'disabled' : ''}>✕</button></div>`).join('')}${d.opts.length < 10 ? '<button type="button" class="btn sm" data-add>+ 선택지 추가</button>' : ''}</div>`
          : kind === 'vt' ? `<label>고를 사진 수<select data-max>${[1, 2, 3].map(n => `<option ${n === d.max ? 'selected' : ''} value="${n}">${n}장</option>`).join('')}</select></label>`
          : kind === 'bulletin' ? `<label>안내 글<textarea data-intro rows="2" maxlength="1000">${esc(d.intro)}</textarea></label><label>구역 (한 줄에 하나)<textarea data-secs rows="${Math.max(3, d.secs.length)}">${esc(d.secs.join('\n'))}</textarea></label>` : '')
        + (!busy && ['poll', 'vt', 'bulletin'].includes(kind) ? `<label class="ck"><input type="checkbox" data-open ${d.open ? 'checked' : ''}>참여 받기 <small>(끄면 휴대폰에서 응답할 수 없음)</small></label>` : '')
        + (kind === 'link' ? `${why ? `<p class="ae-m">${esc(why)}</p>` : ''}<label>참여 링크<input data-u value="${esc(s.url || '')}" placeholder="도구에서 만든 참여 링크 붙여넣기"></label>` : '')
        + (kind === 'maze' ? '<p class="ae-m">휴대폰 없이 하는 게임입니다. 길은 <a href="../maze/" target="_blank">사회자 화면</a>에서 미리 그려 두고, 강의 중에는 이 장표에서 \'사회자 화면 열기\'를 누르세요. 큰 화면에는 길이 보이지 않는 격자가 나옵니다.</p>' : tpl() ? '<p class="ae-m">참여자는 한 창에서 칸마다 적고, 큰 화면에는 그림 위에 모입니다. 구역 이름에서 앞말(\'·\' 앞)을 바꾸면 보통 게시판으로 나옵니다.</p>' : '')
        + (kind === 'wordcloud' ? '<p class="ae-m">질문은 휴대폰 위쪽에 나오고, 그 아래에 단어를 적습니다.</p>' : kind === 'fc' ? '<p class="ae-m">카드 뽑기와 라운드 진행은 FC 카드 화면에서 합니다.</p>' : '')
        + `<label>설명 (화면 제목 아래)<input data-f="desc" maxlength="200" value="${esc(s.desc || '')}"></label>`
        + (!busy && org && org.id && org.kind === kind ? `<p class="ae-m">연결됨${d.n ? ` · 지금까지 ${d.n}${kind === 'poll' ? '표' : kind === 'vt' ? '명' : '개 글'}` : ''} · <a href="${esc(toolUrl())}" target="_blank">도구 화면 열기</a></p>`
          : !busy && org && org.id && kind ? `<p class="ae-m">저장하면 새 ${K[kind][0]} 활동으로 바뀝니다. 전에 연결한 ${K[org.kind][0]}와(과) 응답은 도구에 그대로 남습니다.</p>` : '');
    }
    box.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.tp || b.dataset.k === 'bulletin' && tpl()) {   // 게시판 틀 바꾸기
        const x = TPL[b.dataset.tp], was = TPL[tpl()]; if (x && x === was) return;
        if (org && org.kind === 'bulletin' && org.data.n && !confirm(`이미 글이 ${org.data.n}개 있습니다. 틀을 바꾸면 그 글은 새 그림에 나오지 않습니다. 바꿀까요?`)) return;
        if (kind !== 'bulletin') { d = org && org.kind === 'bulletin' ? JSON.parse(JSON.stringify(org.data)) : blank(); same = true; } kind = 'bulletin'; why = '';
        d.secs = x ? [...x.secs] : ['자유롭게']; if (x && (!d.intro || Object.values(TPL).some(t => t.intro === d.intro))) d.intro = x.intro; else if (!x && was && d.intro === was.intro) d.intro = '';
        if (x && (!(s.label || '').trim() || Object.values(TPL).some(t => t.title === s.label))) { s.label = x.title; onChange(); } return draw(); }
      if (b.dataset.k) { if (b.dataset.k === kind) return; const keep = d; kind = b.dataset.k; why = '';
        if (org && org.kind === kind && org.data) { d = JSON.parse(JSON.stringify(org.data)); same = kind === 'fc' || d.q === (s.label || '') || !d.q; }
        else { d = blank(); same = kind === 'fc' || same || !keep.q; if (!same) d.q = keep.q; }
        draw(); }
      else if (b.dataset.x) { d.opts.splice(+b.dataset.x, 1); draw(); }
      else if ('add' in b.dataset) { d.opts.push(''); draw(); $(`[data-o="${d.opts.length - 1}"]`).focus(); }
    };
    box.oninput = e => {
      const t = e.target, D = t.dataset;
      if (D.f) { s[D.f] = t.value; onChange(); }
      else if ('q' in D) d.q = t.value;
      else if (D.o) d.opts[+D.o] = t.value;
      else if ('max' in D) d.max = +t.value;
      else if ('intro' in D) d.intro = t.value;
      else if ('secs' in D) d.secs = t.value.split('\n');
      else if ('open' in D) d.open = t.checked;
      else if ('same' in D) { same = !t.checked; if (!same && !d.q) d.q = s.label || ''; draw(); }
      else if ('u' in D) { s.url = LV.actUrl(t.value); onChange(); }
    };
    box.onkeydown = e => { if (e.key !== 'Enter' || e.isComposing || !e.target.dataset.o) return; e.preventDefault();
      const i = +e.target.dataset.o; if (i < d.opts.length - 1) $(`[data-o="${i + 1}"]`).focus(); else { const a = $('[data-add]'); if (a) a.click(); } };

    draw();
    if (busy) load(s.url).then(r => {
      busy = false; org = r; kind = r ? r.kind : 'link'; why = (r && r.why) || '';
      if (r && r.data) { d = JSON.parse(JSON.stringify(r.data)); same = kind === 'fc' || !d.q || d.q === (s.label || ''); if (!d.opts.length) d.opts = ['', '']; }
      if (box.isConnected) draw();
    }).catch(e => { busy = false; kind = 'link'; why = '활동 내용을 불러오지 못했습니다: ' + e.message; if (box.isConnected) draw(); });

    async function commit() {
      const bad = m => { LP.toast(m, 1); return false; };
      if (busy) return bad('활동을 불러오는 중입니다. 잠시 뒤 다시 눌러 주세요');
      if (!kind) return true;
      if (kind === 'link') { const u = $('[data-u]').value.trim(); if (u && !LV.actUrl(u)) return bad('참여 링크를 확인해 주세요'); s.url = LV.actUrl(u); delete s.act; return true; }
      const title = (s.label || '').trim(), n = { ...d, q: (same ? title : d.q).trim(), opts: d.opts.map(x => x.trim()).filter(Boolean), secs: [...new Set(d.secs.map(x => x.trim()).filter(Boolean))] };
      if (!title) return bad('화면 제목을 적어 주세요');
      if (kind === 'maze') { s.url = ''; s.act = 'maze'; org = null; return true; }
      if (!n.q) return bad('휴대폰에 보이는 문구를 적어 주세요');
      if (kind === 'poll' && n.opts.length < 2) return bad('선택지를 두 개 이상 적어 주세요');
      if (kind === 'poll' && new Set(n.opts).size < n.opts.length) return bad('같은 선택지가 두 번 들어 있습니다');
      if (!n.secs.length) n.secs = ['자유롭게'];
      try {
        if (org && org.kind === kind && org.id) {
          const pick = x => JSON.stringify([x.q, x.opts, x.open, x.max, x.intro, x.secs]);
          if (kind !== 'fc' && pick(n) !== pick(org.data) && !await update(kind, org.id, org.data, n)) return false;
        } else {
          const r = await create(kind, n, title); s.url = r.url; org = { kind, id: r.id, data: n };
        }
      } catch (e) { return bad('활동을 저장하지 못했습니다: ' + e.message); }
      org.data = JSON.parse(JSON.stringify(n)); s.act = kind; return true;
    }
    return { commit };
  }
  return { mount, clone, name: s => s.act === 'maze' && s.url ? LV.actName(s.url) : K[s.act] && s.act !== 'link' ? K[s.act][0] : LV.actName(s.url) };
})();
