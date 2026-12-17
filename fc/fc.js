// Funcilitation Card 공통: 카드 그리기 · 타이머
const FCU = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtSec = s => s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s}초`;
  const label = s => s % 60 === 0 ? `${s / 60}분` : s > 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s}초`;
  let offset = 0; // 서버 시각 - 내 시각
  const sync = serverNow => { if (serverNow) offset = new Date(serverNow) - Date.now(); };
  // 남은 초 (타이머 시작 전이면 null)
  const left = st => st && st.started_at ? Math.max(0, Math.ceil(st.secs - (Date.now() + offset - new Date(st.started_at)) / 1000)) : null;
  function card(st, host) {
    if (!st || !st.topic) return `<div class="fcard"><div class="empty">${host ? '[뽑기]를 누르면 카드가 나옵니다' : '진행자가 카드를 뽑으면 여기에 나타납니다'}</div></div>`;
    const l = left(st), re = k => host ? ` <button class="re" data-re="${k}" title="이것만 다시 뽑기">↻</button>` : '';
    return `<div class="fcard" style="--c:${esc(st.color || '#1b2a4a')}"><div class="band"><span class="cat"><i></i>${esc(st.cat)}</span><span class="rd">${st.round}번째 카드</span>${re('topic')}</div>
      <div class="topic">${esc(st.topic)}</div>
      <div class="meta"><div class="time ${l === 0 ? 'end' : ''}"><small>⏱ 시간${re('secs')}</small><b>${l === null ? label(st.secs) : l === 0 ? '시간 끝' : fmtSec(l)}</b></div>
      <div><small>👤 먼저 말할 사람${re('first')}</small><b>${esc(st.first)}</b></div>
      <div><small>🔁 말하는 순서${re('order')}</small><b>${esc(st.order)}</b></div></div></div>`;
  }
  function beep() { try { const a = new AudioContext(); [0, .25, .5].forEach(t => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; o.connect(g); g.connect(a.destination); g.gain.setValueAtTime(.2, a.currentTime + t); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + t + .2); o.start(a.currentTime + t); o.stop(a.currentTime + t + .2); }); } catch (e) {} }
  // 응답형 카드: 주제 문구로 종류를 정함 (위에서부터 먼저 맞는 것)
  const WEATHER = ['☀️ 맑음', '🌤️ 구름 조금', '☁️ 흐림', '🌫️ 안개', '🌧️ 비', '⛈️ 천둥번개', '🌈 무지개'];
  const KINDS = {
    kpt: { test: /계속할 것.*그만둘 것/, cols: ['✅ 계속할 것', '⛔ 그만둘 것', '🌱 새로 시작할 것'] },
    energy: { test: /채워질 때.*빠질 때/, cols: ['⚡ 채워질 때', '🪫 빠질 때'] },
    take: { test: /가져가는 것.*두고 가는 것/, cols: ['🎒 가져가는 것', '🗑️ 두고 가는 것'] },
    weather2: { test: /날씨.*바라는 날씨/, opts: WEATHER, two: ['지금 우리 팀 날씨', '바라는 날씨'] },
    score: { test: /1\s*~\s*10\s*점/, opts: Array.from({ length: 10 }, (_, i) => `${i + 1}점`), ask: '점수를 골라 주세요' },
    pct: { test: /%/, opts: Array.from({ length: 11 }, (_, i) => `${i * 10}%`), ask: '배터리 잔량을 골라 주세요', scale: ['0% 방전 🪫', '완충 🔋 100%'] },
    weather: { test: /날씨/, opts: WEATHER, ask: '지금 날씨를 골라 주세요' },
    timeuse: { test: /시간을 많이 쓰는 곳/, opts: ['🗓️ 회의', '📄 문서·보고', '💬 소통·메일', '🛠️ 실무', '🔍 자료 찾기', '🧩 기타'], ask: '가장 많이 쓰는 곳을 골라 주세요' },
    like: { test: /없어져도 되는 것|바라는 작은 변화/ },
    word: { test: /한 단어/ }
  };
  const hue = n => Math.round(4 + (n - 1) * 13);
  const kind = t => Object.keys(KINDS).find(k => KINDS[k].test.test(t || '')) || null;
  const emo = o => o.split(' ')[0];
  // 저장 형식 — 선택: '7점 · 한 줄' / 두 번 선택: '☁️ 흐림 → ☀️ 맑음 · 한 줄' / 여러 칸: '✅ 계속할 것: …' 줄마다
  function parse(b, k) {
    b = b || ''; const D = KINDS[k] || {}, r = { picks: [], text: b, cols: [] };
    if (D.cols) {
      r.text = ''; r.cols = D.cols.map(() => '');
      b.split('\n').forEach(l => { const i = D.cols.findIndex(c => l.startsWith(c + ': ')); if (i >= 0) r.cols[i] = l.slice(D.cols[i].length + 2); else if (l.trim()) r.cols[0] += (r.cols[0] ? ' ' : '') + l; });
    } else if (D.two) {
      const [h, ...rest] = b.split(' · '), ps = h.split(' → ');
      if (ps.length === 2 && ps.every(x => D.opts.includes(x))) { r.picks = ps; r.text = rest.join(' · '); }
    } else if (D.opts) {
      const o = D.opts.find(o => b === o || b.startsWith(o + ' · '));
      if (o) { r.picks = [o]; r.text = b.slice(o.length + 3); }
    }
    r.pick = r.picks[0] || null; return r;
  }
  function compose(k, v) {
    const D = KINDS[k] || {}, t = (v.text || '').trim();
    if (D.cols) return D.cols.map((c, i) => (v.cols[i] || '').trim() ? `${c}: ${v.cols[i].trim().replace(/\s*\n\s*/g, ' ')}` : '').filter(Boolean).join('\n');
    const head = D.two ? (v.picks[0] && v.picks[1] ? `${v.picks[0]} → ${v.picks[1]}` : '') : D.opts ? (v.picks[0] || '') : '';
    return head ? head + (t ? ' · ' + t : '') : t;
  }
  const bars = (labels, cnt, cls = '') => { const max = Math.max(1, ...cnt); return `<div class="bars ${cls}" style="grid-template-columns:repeat(${labels.length},1fr)">${cnt.map((c, i) => `<div><em>${c || ''}</em><i style="height:calc((100% - 46px) * ${(c / max).toFixed(3)})"></i><span>${labels[i]}</span></div>`).join('')}</div>`; };
  const best = (opts, cnt) => { const top = Math.max(...cnt); return top ? opts.filter((o, i) => cnt[i] === top).map(emo).join(' ') : '-'; };
  const PAL = ['#1b2a4a', '#4f78b0', '#4f9478', '#c0675f', '#8370b0', '#cc8650', '#bf6b8f'];
  function board(notes, k) {
    const K = KINDS[k]; if (!K) return '';
    if (k === 'word') {
      const m = {}; notes.forEach(n => { const w = (n.body || '').trim().split(/\n/)[0].slice(0, 20); if (w) m[w] = (m[w] || 0) + 1; });
      const ws = Object.entries(m).sort((a, b) => b[1] - a[1]), max = ws.length ? ws[0][1] : 1;
      return `<div class="board cloud">${ws.length ? ws.map(([w, c], i) => `<span style="font-size:${18 + 26 * c / max}px;color:${PAL[i % 7]}">${esc(w)}${c > 1 ? `<sup>${c}</sup>` : ''}</span>`).join('') : '<p class="sub">한 단어가 모이면 여기에 크게 보입니다</p>'}</div>`;
    }
    if (K.cols) {
      const cols = K.cols.map(() => []); notes.forEach(n => parse(n.body, k).cols.forEach((t, i) => t && cols[i].push(t)));
      return `<div class="board split" style="grid-template-columns:repeat(${K.cols.length},1fr)">${K.cols.map((c, i) => `<div><h5>${esc(c)} <small>${cols[i].length}</small></h5>${cols[i].map(t => `<p>${esc(t)}</p>`).join('') || '<p class="none">아직 없음</p>'}</div>`).join('')}</div>`;
    }
    if (k === 'like') {
      const ls = notes.filter(n => (n.body || '').trim()).sort((a, b) => (b.likes || 0) - (a.likes || 0)), max = Math.max(1, ...ls.map(n => n.likes || 0));
      return `<div class="board likes">${ls.map(n => `<div class="lk"><b>♥ ${n.likes || 0}</b><span>${esc(n.body)}<i style="width:${(n.likes || 0) / max * 100}%"></i></span></div>`).join('') || '<p class="sub">답이 모이면 공감 많은 순으로 보입니다</p>'}</div>`;
    }
    if (K.two) {
      const ps = notes.map(n => parse(n.body, k).picks).filter(p => p.length === 2), c0 = K.opts.map(o => ps.filter(p => p[0] === o).length), c1 = K.opts.map(o => ps.filter(p => p[1] === o).length);
      return `<div class="board"><div class="avg"><small>지금 → 바라는</small><b class="emo">${best(K.opts, c0)}<span class="arr">→</span>${best(K.opts, c1)}</b><span>${ps.length}명 응답</span></div><div class="w2"><small>지금</small>${bars(K.opts.map(emo), c0, 'emo short')}<small>바라는 날씨</small>${bars(K.opts.map(emo), c1, 'emo short')}</div></div>`;
    }
    const picks = notes.map(n => parse(n.body, k).pick).filter(Boolean), cnt = K.opts.map(o => picks.filter(p => p === o).length);
    if (k === 'weather') return `<div class="board"><div class="avg"><small>가장 많은 날씨</small><b class="emo">${best(K.opts, cnt)}</b><span>${picks.length}명 응답</span></div>${bars(K.opts.map(emo), cnt, 'emo')}</div>`;
    if (k === 'timeuse') return `<div class="board"><div class="avg"><small>가장 많은 곳</small><b class="emo">${best(K.opts, cnt)}</b><span>${picks.length}명 응답</span></div>${bars(K.opts.map(o => `${emo(o)}<small>${o.slice(o.indexOf(' ') + 1)}</small>`), cnt, 'emo')}</div>`;
    const nums = picks.map(p => parseInt(p)), avg = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : null;
    if (k === 'pct') {
      const v = avg === null ? 0 : Math.round(avg), col = v >= 60 ? '#2e9e6a' : v >= 30 ? '#c99a12' : '#d0453a';
      return `<div class="board"><div class="avg"><small>평균 배터리</small><div class="batt"><i style="width:${v}%;background:${col}"></i></div><b style="color:${col}">${avg === null ? '-' : v + '%'}</b><span>${nums.length}명 응답</span></div>${bars(K.opts.map(o => parseInt(o)), cnt)}</div>`;
    }
    const max = Math.max(1, ...cnt), pos = avg === null ? null : (avg - 0.5) * 10;
    return `<div class="board tb"><div class="tb-faces">${['😣', '😟', '😐', '🙂', '😄'].map(f => `<span>${f}</span>`).join('')}</div>
      <div class="tb-row"><div class="tb-bulb" style="background:${avg === null ? '#d9d6cf' : `hsl(${hue(avg)},78%,52%)`}"><b>${avg === null ? '-' : avg.toFixed(1)}</b><small>평균</small></div>
      <div class="tb-tube">${pos === null ? '' : `<i class="tb-mark" style="left:${pos}%"></i>`}${cnt.map((c, i) => `<div class="tb-seg ${c ? '' : 'zero'}" style="--c:hsl(${hue(i + 1)},78%,58%)"><i style="height:${c / max * 100}%"></i><em>${c || ''}</em><span>${i + 1}</span></div>`).join('')}</div></div>
      <div class="tb-n">${nums.length}명 응답</div></div>`;
  }
  return { esc, card, left, sync, beep, label, hue, KINDS, kind, parse, compose, board };
})();
