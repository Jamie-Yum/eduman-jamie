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
    return `<div class="fcard"><div class="band" style="background:${esc(st.color || '#1b2a4a')}"><span>${esc(st.cat)} · ${st.round}번째 카드</span>${re('topic')}</div>
      <div class="topic">${esc(st.topic)}</div>
      <div class="meta"><div class="time ${l === 0 ? 'end' : ''}"><small>⏱ 시간${re('secs')}</small><b>${l === null ? label(st.secs) : l === 0 ? '시간 끝' : fmtSec(l)}</b></div>
      <div><small>👤 먼저 말할 사람${re('first')}</small><b>${esc(st.first)}</b></div>
      <div><small>🔁 말하는 순서${re('order')}</small><b>${esc(st.order)}</b></div></div></div>`;
  }
  function beep() { try { const a = new AudioContext(); [0, .25, .5].forEach(t => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; o.connect(g); g.connect(a.destination); g.gain.setValueAtTime(.2, a.currentTime + t); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + t + .2); o.start(a.currentTime + t); o.stop(a.currentTime + t + .2); }); } catch (e) {} }
  // 점수 카드: 주제에 '1~10점'이 들어 있으면 참여자가 점수를 고름. 저장은 '7점 · 한 줄'
  const isScore = t => /1\s*~\s*10\s*점/.test(t || '');
  const parse = b => { const m = /^(10|[1-9])점(?: · ([\s\S]*))?$/.exec(b || ''); return m ? { score: +m[1], text: m[2] || '' } : { score: null, text: b || '' }; };
  const compose = (score, text) => score ? `${score}점${text ? ' · ' + text : ''}` : text;
  function board(notes) {
    const sc = notes.map(n => parse(n.body).score).filter(Boolean);
    const cnt = Array.from({ length: 10 }, (_, i) => sc.filter(x => x === i + 1).length), max = Math.max(1, ...cnt);
    const avg = sc.length ? (sc.reduce((a, b) => a + b, 0) / sc.length).toFixed(1) : '-';
    return `<div class="board"><div class="avg"><small>평균</small><b>${avg}</b><span>${sc.length}명 응답</span></div><div class="bars">${cnt.map((c, i) => `<div><em>${c || ''}</em><i style="height:${c / max * 100}%"></i><span>${i + 1}</span></div>`).join('')}</div></div>`;
  }
  return { esc, card, left, sync, beep, label, isScore, parse, compose, board };
})();
