/* 글 장표 편집기: 장면 고르기 + 장면별 입력칸 + 강조 버튼 + 사진(끌어놓기·붙여넣기·배치). SE.mount(box, slide, onChange) */
(() => {
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const M = {
    '': { n: '기본', d: '큰 키워드 + 설명 줄' },
    cover: { n: '표지', d: '강의 제목' },
    part: { n: '간지', d: '파트 구분' },
    quote: { n: '인용', d: '한 문장 강조' },
    steps: { n: '단계', d: '1·2·3 순서', cols: ['제목', '설명'], max: 5 },
    vs: { n: '비교', d: '전 vs 후', cols: ['숫자', '제목', '설명'], max: 2 },
    count: { n: '숫자', d: '큰 숫자 카드', cols: ['숫자', '단위', '설명'], max: 4 },
    wheel: { n: '플라이휠', d: '순환 구조', cols: ['단계'], max: 6 },
    cloud: { n: '키워드', d: '워드클라우드', cols: ['키워드'], max: 14 },
    flow: { n: '흐름', d: '화살표로 이어지는 과정', cols: ['제목', '설명'], max: 5 },
    timeline: { n: '타임라인', d: '시점별 이정표', cols: ['시점', '제목', '설명'], max: 6 },
    pyramid: { n: '피라미드', d: '위로 갈수록 핵심', cols: ['제목', '설명'], max: 5 },
    funnel: { n: '깔때기', d: '좁혀지는 단계', cols: ['제목', '설명'], max: 5 },
    matrix: { n: '매트릭스', d: '2×2 네 칸', cols: ['제목', '설명'], max: 4 },
    venn: { n: '벤', d: '겹치는 교집합', cols: ['원 이름', '설명'], max: 3 },
    tree: { n: '나무', d: '뿌리부터 열매까지', cols: ['부위', '제목', '설명'], max: 4, met: 1 },
    iceberg: { n: '빙산', d: '보이는 것 · 숨은 것', cols: ['제목', '설명'], max: 5, met: 1 },
    mountain: { n: '산', d: '한 걸음씩 정상으로', cols: ['제목', '설명'], max: 5, met: 1 },
    road: { n: '산길', d: '굽이굽이 넘는 여정', cols: ['제목', '설명'], max: 6, met: 1 },
    river: { n: '강', d: '모여서 바다로', cols: ['제목', '설명'], max: 5, met: 1 },
    wave: { n: '파도', d: '점점 커지는 변화', cols: ['제목', '설명'], max: 5, met: 1 },
    cave: { n: '동굴', d: '어둠 지나 빛으로', cols: ['제목', '설명'], max: 4, met: 1 },
  };
  const SAMPLE = {
    '': ['핵심 키워드', ['한 줄 설명', '*강조할 말*']],
    cover: ['강의 제목', ['AI 특강', '부제', '날짜 · 이름']],
    part: ['파트 이름', ['01', '한 줄 소개']],
    quote: ['인용문을 적어 주세요', ['— 출처']],
    steps: ['세 단계', ['맥락 | 상황을 알려 준다', '기준 | 좋은 결과를 정한다', '더 | 한 번 더 요구한다']],
    vs: ['차이는 어디서 올까', ['70 | 처음 결과 | AI가 준 초안', '95 | 끝까지 간 결과 | 기준으로 다듬은 것']],
    count: ['숫자로 보면', ['0 | 줄 | 코드', '20+ | 개 | 만든 도구', '0 | 원 | 추가 비용']],
    wheel: ['FI × AI', ['경험한다', 'AI로 만든다', '다시 배운다', '더 깊어진다']],
    cloud: ['오늘의 키워드', ['키워드 하나', '키워드 둘', '*가장 중요한 말*', '키워드 셋']],
    flow: ['이렇게 만들어진다', ['기획 | 무엇을 만들지 정한다', '대화 | AI에게 설명한다', '확인 | 화면에서 본다', '배포 | 주소로 공유한다']],
    timeline: ['1년의 기록', ['1월 | 첫 대화 | 엑셀 정리부터', '4월 | 첫 대시보드 | 팀에 공유', '8월 | 사내 도구 | 10개 돌파', '12월 | 오늘 | 22개']],
    pyramid: ['끝경험의 층', ['끝경험 | 끝까지 가 본 경험', '기준 | 좋음을 아는 눈', '반복 | 매일 쓰는 습관']],
    funnel: ['아이디어가 결과가 되기까지', ['아이디어 | 떠오른 것 전부', '시도 | 일단 만들어 본 것', '사용 | 실제로 쓰는 것', '정착 | 팀이 매일 쓰는 것']],
    matrix: ['어디부터 맡길까', ['빠른 승리 | 쉽고 효과 큰 일', '큰 도전 | 어렵지만 효과 큰 일', '틈새 | 쉽지만 효과 작은 일', '보류 | 어렵고 효과 작은 일']],
    tree: ['나라는 나무', ['열매 | 욕구 | 얻고 싶은 것', '가지 | 흥미 | 좋아서 하는 것', '토양 | 환경 | 지금 놓인 자리', '뿌리 | 경험 | 쌓아 온 것']],
    iceberg: ['보이는 것이 전부가 아니다', ['행동 | 눈에 보이는 말과 태도', '감정 | 그때 느낀 마음', '생각 | 당연하다고 믿는 것', '욕구 | 진짜로 바라는 것']],
    mountain: ['정상까지 가는 법', ['출발 | 왜 오르는지 정한다', '첫 고개 | 작게 시작해 본다', '능선 | 꾸준히 반복한다', '정상 | 내 것이 된다']],
    road: ['우리가 걸어온 길', ['출발 | 막막했던 첫날', '갈림길 | 무엇을 고를까', '오르막 | 가장 힘들던 때', '쉼터 | 함께한 사람들', '도착 | 달라진 우리']],
    river: ['작은 물이 바다가 되기까지', ['샘 | 작은 호기심', '시내 | 함께하는 동료', '강 | 팀의 습관', '바다 | 조직의 문화']],
    wave: ['변화는 파도처럼 온다', ['첫 물결 | 낯설다', '두 번째 | 써 보기 시작한다', '세 번째 | 일하는 방식이 바뀐다', '큰 파도 | 올라탄 사람이 이끈다']],
    cave: ['어둠을 지나 빛으로', ['입구 | 두려움을 안고 들어간다', '깊은 곳 | 나를 마주한다', '빛 | 새로운 나로 나온다']],
    venn: ['FI', ['현장 경험 | 직접 부딪혀 본 것', 'AI 활용 | 빠른 초안', '기획력 | 판단 기준']],
  };
  const parse = b => { const L = String(b || '').split('\n'); let mode = '', center = false;
    if ((L[0] || '').trim().startsWith('@')) { mode = L.shift().trim().slice(1).toLowerCase(); if (mode === 'cover center') { mode = 'cover'; center = true; } }
    if (!(mode in M)) mode = ''; return { mode, center, lines: L }; };
  const build = (mode, lines, center) => (mode ? '@' + mode + (mode === 'cover' && center ? ' center' : '') + '\n' : '') + lines.join('\n');
  const css = `
.se{display:grid;gap:12px}.se h5{margin:0;font-size:12.5px;color:var(--sub);font-weight:700}
.se .modes{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:6px}
.se .modes button{border:1.5px solid var(--line);background:#fff;border-radius:10px;padding:7px 6px;cursor:pointer;text-align:left;font:inherit}
.se .modes button b{display:block;font-size:13.5px}.se .modes button small{font-size:11px;color:var(--sub)}
.se .modes button.on{border-color:var(--accent);background:var(--accent);color:#fff}.se .modes button.on small{color:#d6def0}
.se .fld{display:grid;gap:4px}.se .fld>span{font-size:12.5px;color:var(--sub)}
.se input,.se textarea{font:inherit;font-size:15px;padding:8px 10px;border:1.5px solid var(--line);border-radius:9px;width:100%;box-sizing:border-box}
.se input:focus,.se textarea:focus{outline:0;border-color:var(--accent)}
.se .tb{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.se .tb button,.se .rows .x,.se .add{border:1px solid var(--line);background:#fff;border-radius:7px;padding:4px 10px;cursor:pointer;font:inherit;font-size:13px}
.se .tb .emb{color:#2997ff;font-weight:800}
.se .rows{display:grid;gap:6px}.se .se-row{display:grid;gap:6px;align-items:center}.se .se-row i{font-style:normal;color:var(--sub);font-size:12px;width:16px}
.se .drop{border:2px dashed var(--line);border-radius:12px;padding:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:13px;color:var(--sub)}
.se .drop.over{border-color:var(--accent);background:var(--accent-soft)}.se .drop img{height:56px;border-radius:6px}
.se .seg{display:inline-flex;border:1px solid var(--line);border-radius:8px;overflow:hidden}.se .seg button{border:0;background:#fff;padding:5px 10px;cursor:pointer;font:inherit;font-size:12.5px}.se .seg button.on{background:var(--accent);color:#fff}
.se details summary{cursor:pointer;font-size:12.5px;color:var(--sub)}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function mount(box, s, onChange, shrink) {
    let last = null;
    const ch = () => onChange(s);
    const draw = () => {
      const P = parse(s.body), m = M[P.mode], L = P.lines;
      let mid = '';
      if (m.cols) {
        const rows = L.filter(l => l.trim()).map(l => l.split('|').map(x => x.trim()));
        mid = `<div class="fld"><span>${m.n} 항목 · 최대 ${m.max}개</span><div class="rows">${rows.map((r, k) => `<div class="se-row" style="grid-template-columns:16px ${m.cols.map(c => c === '설명' ? '2fr' : '1fr').join(' ')} auto"><i>${k + 1}</i>${m.cols.map((c, j) => `<input data-r="${k}" data-c="${j}" placeholder="${c}" value="${esc(r[j] || '')}">`).join('')}<button class="x" data-del="${k}" title="이 항목 빼기">✕</button></div>`).join('')}</div>
          ${rows.length < m.max ? '<button class="add">+ 항목 추가</button>' : ''}</div>`;
      } else if (P.mode === 'cover') {
        mid = `<label class="fld"><span>제목 위 작은 글씨</span><input data-l="0" value="${esc(L[0] || '')}"></label>
          <label class="fld"><span>제목 아래 (줄마다 한 줄씩)</span><textarea data-rest="1" rows="3">${esc(L.slice(1).join('\n'))}</textarea></label>
`;
      } else if (P.mode === 'part') {
        mid = `<label class="fld"><span>파트 번호 (예: 01)</span><input data-l="0" value="${esc(L[0] || '')}" maxlength="6"></label>
          <label class="fld"><span>한 줄 소개</span><textarea data-rest="1" rows="2">${esc(L.slice(1).join('\n'))}</textarea></label>`;
      } else {
        mid = `<label class="fld"><span>${P.mode === 'quote' ? '출처·덧붙이는 말' : '설명 · 줄마다 차례로 나타남'}</span><textarea data-all="1" rows="5">${esc(L.join('\n'))}</textarea></label>`;
      }
      box.innerHTML = `<div class="se">
        <div class="fld">${[['장면', 0], ['그림으로 비유하기', 1]].map(([h, g]) => `<h5>${h}</h5><div class="modes">${Object.entries(M).filter(([, v]) => !v.met === !g).map(([k, v]) => `<button data-m="${k}" class="${k === P.mode ? 'on' : ''}"><b>${v.n}</b><small>${v.d}</small></button>`).join('')}</div>`).join('')}</div>
        <div class="tb"><span class="sub" style="font-size:12.5px">글 정렬</span><div class="seg">${[['left', '왼쪽'], ['center', '가운데'], ['right', '오른쪽']].map(([k, n]) => `<button data-a="${k}" class="${(s.align === 'right' ? 'right' : s.align === 'center' || P.mode === 'cover' && P.center ? 'center' : 'left') === k ? 'on' : ''}">${n}</button>`).join('')}</div>
          <button class="emb" title="고른 글자를 파란색으로 강조" style="margin-left:8px">강조</button><span class="sub" style="font-size:12px">글자를 드래그해 고른 뒤 누르세요</span></div>
        <label class="fld"><span>${P.mode === 'quote' ? '인용문' : P.mode === 'wheel' || P.mode === 'venn' ? '가운데 글자' : '제목'}</span><textarea data-title="1" rows="2" maxlength="200">${esc(s.title || '')}</textarea></label>
        ${mid}
        <div class="fld"><h5>사진 · 링크</h5><div class="drop" id="seDrop">${s.img ? `<img src="${s.img}" alt="">` : ''}<span>${s.img ? '' : '사진을 여기로 끌어 놓거나, 캡처 후 Ctrl+V'}</span>
          <label class="btn sm" style="display:inline-block;cursor:pointer">사진 고르기<input type="file" accept="image/*" id="seFile" hidden></label>${s.img ? '<button class="btn sm" id="seNoImg">사진 빼기</button>' : ''}<span id="seImgMsg"></span></div>
          <label class="fld" style="margin-top:10px"><span>링크 · 유튜브 영상, 이미지 주소, 웹페이지 (사진이 있으면 사진이 먼저)</span><input data-link="1" value="${esc(s.link || '')}" placeholder="https://youtu.be/… 또는 https://…"></label>${s.img || s.link ? `<div class="tb"><span class="sub" style="font-size:12.5px">배치</span><div class="seg">${[['r', '오른쪽'], ['l', '왼쪽'], ['bg', '배경']].map(([k, n]) => `<button data-p="${k}" class="${(s.imgPos || (m.cols ? 'bg' : 'r')) === k ? 'on' : ''}">${n}</button>`).join('')}</div><span class="sub" style="font-size:12px">제목·설명을 비우면 사진·영상만 크게</span></div>` : ''}</div>
        <details><summary>글로 직접 고치기 (고급)</summary><textarea data-raw="1" rows="5" style="margin-top:6px">${esc(s.body || '')}</textarea></details>
      </div>`;
      const q = sel => box.querySelectorAll(sel);
      q('input,textarea').forEach(x => ['focus', 'select', 'mouseup', 'keyup'].forEach(ev => x.addEventListener(ev, () => last = x)));
      q('[data-m]').forEach(b => b.onclick = () => {
        const nm = b.dataset.m, cur = parse(s.body), empty = !cur.lines.some(l => l.trim());
        if (empty || cur.mode !== nm && !M[nm].cols !== !M[cur.mode].cols) {
          if (!empty && !confirm(`'${M[nm].n}' 장면 예시로 내용을 바꿀까요?\n(취소하면 지금 글을 그대로 두고 장면만 바꿉니다)`)) { s.body = build(nm, cur.lines, cur.center); }
          else { const [t, ls] = SAMPLE[nm]; if (!String(s.title || '').trim() || !empty) s.title = t; s.body = build(nm, ls, false); }
        } else s.body = build(nm, cur.lines, cur.center);
        ch(); draw();
      });
      const set = () => {
        const P2 = parse(s.body); let L2 = P2.lines;
        if (M[P2.mode].cols) {
          const rows = []; q('[data-r]').forEach(x => { (rows[+x.dataset.r] = rows[+x.dataset.r] || [])[+x.dataset.c] = x.value.replace(/\|/g, '/').trim(); });
          L2 = rows.map(r => r.join(' | ').replace(/( \| )+$/, ''));
        } else if (box.querySelector('[data-all]')) L2 = box.querySelector('[data-all]').value.split('\n');
        else L2 = [box.querySelector('[data-l]').value, ...box.querySelector('[data-rest]').value.split('\n')];
        s.title = box.querySelector('[data-title]').value; s.body = build(P2.mode, L2, P2.center);
        box.querySelector('[data-raw]').value = s.body; ch();
      };
      q('[data-title],[data-r],[data-all],[data-l],[data-rest]').forEach(x => x.oninput = x.onchange = set);
      q('[data-raw]').forEach(x => x.onchange = () => { s.body = x.value; ch(); draw(); });
      q('[data-del]').forEach(b => b.onclick = () => { const P2 = parse(s.body), ls = P2.lines.filter(l => l.trim()); ls.splice(+b.dataset.del, 1); s.body = build(P2.mode, ls, P2.center); ch(); draw(); });
      q('.add').forEach(b => b.onclick = () => { const P2 = parse(s.body), ls = P2.lines.filter(l => l.trim()); ls.push(M[P2.mode].cols.map(() => '').join(' | ').trim() || ' '); s.body = build(P2.mode, ls, P2.center); draw(); const ins = q('[data-r]'); ins[ins.length - M[P2.mode].cols.length] && ins[ins.length - M[P2.mode].cols.length].focus(); });
      q('.emb').forEach(b => { b.onmousedown = e => e.preventDefault(); b.onclick = () => {
        const ae = document.activeElement, x = ae && box.contains(ae) && /INPUT|TEXTAREA/.test(ae.tagName) ? ae : last; if (!x || x.selectionStart === x.selectionEnd) return alert('강조할 글자를 먼저 드래그해서 고르세요');
        const a = x.selectionStart, z = x.selectionEnd, v = x.value, t = v.slice(a, z);
        x.value = /^\*.*\*$/.test(t) ? v.slice(0, a) + t.slice(1, -1) + v.slice(z) : v.slice(0, a) + '*' + t + '*' + v.slice(z);
        x.dispatchEvent(new Event('input')); x.focus(); }; });
      q('[data-a]').forEach(b => b.onclick = () => { const v = b.dataset.a, c = v === 'center', P2 = parse(s.body);
        if (v === 'left') delete s.align; else s.align = v;
        if (P2.mode === 'cover') s.body = build('cover', P2.lines, c); ch(); draw(); });
      q('[data-link]').forEach(x => x.onchange = () => { const v = x.value.trim(); if (v && !/^https?:\/\//.test(v)) { alert('https:// 로 시작하는 주소를 넣어 주세요'); return; } if (v) s.link = v; else delete s.link; if (!s.img && !s.link) delete s.imgPos; ch(); draw(); });
      q('[data-p]').forEach(b => b.onclick = () => { s.imgPos = b.dataset.p; ch(); draw(); });
      const take = async f => { if (!f || !/^image\//.test(f.type)) return; const msg = box.querySelector('#seImgMsg'); msg.textContent = '사진 줄이는 중…';
        try { s.img = await shrink(f); ch(); draw(); } catch (e) { msg.textContent = e.message; } };
      box.querySelector('#seFile').onchange = e => take(e.target.files[0]);
      const nb = box.querySelector('#seNoImg'); if (nb) nb.onclick = () => { delete s.img; if (!s.link) delete s.imgPos; ch(); draw(); };
      const dz = box.querySelector('#seDrop');
      dz.ondragover = e => { e.preventDefault(); dz.classList.add('over'); }; dz.ondragleave = () => dz.classList.remove('over');
      dz.ondrop = e => { e.preventDefault(); dz.classList.remove('over'); take(e.dataTransfer.files[0]); };
      box._paste = e => { const it = [...(e.clipboardData || {}).items || []].find(x => x.type.startsWith('image/')); if (it) { e.preventDefault(); take(it.getAsFile()); } };
    };
    draw();
    return { paste: e => box._paste && box._paste(e), draw };
  }
  window.SE = { mount, M, parse, build };
})();
