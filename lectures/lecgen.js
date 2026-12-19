// 강의안 생성기: JSON 스펙(spec) → 강의안 HTML (lecture-template.html 기반)
// 사용: LecGen.render(spec, templateHtml) → html 문자열. 스펙은 HTML 안 <script id="lecspec" type="application/json">에 함께 저장된다.
window.LecGen = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nl = s => esc(s).replace(/\n/g, '<br>');
  const li = arr => (arr || []).filter(x => String(x).trim()).map(x => `<li>${esc(x)}</li>`).join('');
  const chips = arr => (arr || []).filter(Boolean).map(x => `<span class="chip">${esc(x)}</span>`).join('');

  function overview(s) {
    const mods = (s.modules || []).map((m, i) => `<tr><td>${esc(m[0] || i + 1)}</td><td>${esc(m[1])}</td><td>${nl(m[2])}</td><td>${esc(m[3] || '')}</td></tr>`).join('');
    return `<section class="page" id="overview" data-group="시작" data-title="강의 개요">
<div class="hero slide">
  <div class="small">${esc(s.kind || '강의')}${s.en ? ' · ' + esc(s.en) : ''}</div>
  <h2>${esc(s.title)}</h2>
  <p class="lead">${esc(s.summary)}</p>
  <div class="meta">${chips([s.audience && '대상: ' + s.audience, s.duration, s.category, '강사 염제명'])}</div>
</div>
<h3>제안서용 한 줄 소개</h3>
<div class="notice">${nl(s.intro || s.summary)}<button class="btn copy" contenteditable="false">복사</button></div>
<h3>학습 목표</h3>
<ul>${li(s.goals)}</ul>
<h3>전체 구성</h3>
<table><tr><th>시간</th><th>주제</th><th>핵심 내용</th><th>산출물</th></tr>${mods}</table>
${s.activities && s.activities.length ? `<h3>활용 도구 · 활동</h3><div class="grid">${s.activities.map(a => `<div class="card"><h4>${esc(a[0])}</h4><p>${esc(a[1])}</p></div>`).join('')}</div>` : ''}
${s.refs && s.refs.length ? `<h3>배경 이론 · 참고</h3><ul>${li(s.refs)}</ul>` : ''}
</section>`;
  }

  function session(s, x, i) {
    const flow = (x.flow || []).map(f => `<tr><td class="t">${esc(f[0])}</td><td><b>${esc(f[1])}</b> ${nl(f[2])}</td></tr>`).join('');
    const live = x.live ? `<div class="live slide"><div><div class="live-title">📲 참여 활동 · ${esc(x.live[0])}</div><p>${esc(x.live[1])}</p>
<div class="live-ctl" contenteditable="false"><input class="live-code" placeholder="참여 코드 6자리" inputmode="numeric"><button class="btn live-host">진행자 화면 열기</button></div><div class="live-url" contenteditable="false"></div></div><div class="live-qr" contenteditable="false"></div></div>` : '';
    const key = x.key ? `<h3 class="slide">${esc(x.key[0])}</h3><div class="slide"><ol>${li(x.key[1])}</ol></div>` : '';
    const say = (x.say || []).map(t => `<p class="say">${esc(t)}</p>`).join('');
    const stuck = (x.stuck || []).map(t => `<tr><td>${esc(t[0])}</td><td>${esc(t[1])}</td></tr>`).join('');
    return `<section class="page" id="${esc(x.id || 's' + (i + 1))}" data-group="차시별 강의안" data-title="${esc((i + 1) + '. ' + x.title)}">
<div class="hero slide">
  <div class="small">${esc(s.title)} · ${i + 1}</div>
  <h2>${esc(x.title)}</h2>
  <p class="lead">${esc(x.lead || '')}</p>
  <div class="meta">${chips([x.time, x.prep && '준비: ' + x.prep])}</div>
</div>
${x.goals && x.goals.length ? `<h3>목표</h3><ul>${li(x.goals)}</ul>` : ''}
${flow ? `<h3>진행 시간표</h3><table>${flow}</table>` : ''}
${live}${key}
${say ? `<h3>진행 대본</h3>${say}` : ''}
${x.practice ? `<h3>실습</h3><div class="prompt">${nl(x.practice)}</div>` : ''}
${stuck ? `<h3>막힐 때 이렇게</h3><table><tr><th>상황</th><th>도움말</th></tr>${stuck}</table>` : ''}
<h3>진행자 메모</h3><div class="box"><b>관찰 기록</b><ul><li>막힌 지점: </li><li>반응 좋았던 것: </li><li>다음에 바꿀 것: </li></ul></div>
</section>`;
  }

  function recruit(s) {
    return `<section class="page" id="recruit" data-group="자료" data-title="안내문·소개문">
<h2>안내문·소개문</h2>
<h3>모집·안내문</h3><div class="notice">${nl(s.recruit || '')}<button class="btn copy" contenteditable="false">복사</button></div>
<h3>담당자용 소개문</h3><div class="notice">${nl(s.hr || '')}<button class="btn copy" contenteditable="false">복사</button></div>
</section>`;
  }
  function materials(s) {
    return `<section class="page" id="materials" data-group="자료" data-title="실습 자료">
<h2>실습 자료</h2><p class="lead">워크시트 · 양식 · 참고 파일</p><ul class="check">${li(s.materials)}</ul>
</section>`;
  }
  function ops(s) {
    return `<section class="page" id="ops" data-group="자료" data-title="운영·설문">
<h2>운영 체크리스트·설문</h2>
<h4>사전 준비</h4><ul class="check">${li(s.prep)}</ul>
<h4>만족도 설문</h4><ol>${li(s.survey)}</ol>
</section>`;
  }
  function history(s) {
    const rows = (s.history || []).map(h => `<tr><td>${esc(h.d)}${h.e ? ' ~ ' + esc(h.e) : ''}</td><td>${esc(h.org)}</td><td>${esc(h.title)}</td><td>${h.runs && h.runs > 1 ? esc(h.runs) + '회' : ''}</td><td></td></tr>`).join('');
    return `<section class="page" id="history" data-group="기록" data-title="진행 이력">
<h2>진행 이력</h2>
<p class="lead">이 강의를 언제, 어디서, 누구에게 했는지 기록. 강의할 때마다 한 줄씩 추가</p>
<table><tr><th>날짜</th><th>고객사·장소</th><th>대상·내용</th><th>횟수</th><th>메모</th></tr>${rows || '<tr><td>[YYYY-MM-DD]</td><td></td><td></td><td></td><td></td></tr>'}</table>
<h3>참가자 후기</h3><ul>${li(s.reviews && s.reviews.length ? s.reviews : ['[후기 · 홍보 활용 동의 여부]'])}</ul>
</section>`;
  }

  function body(spec) {
    return [overview(spec), ...(spec.sessions || []).map((x, i) => session(spec, x, i)), recruit(spec), materials(spec), ops(spec), history(spec)].join('\n');
  }

  function render(spec, tpl) {
    if (!/<div id="doc">[\s\S]*?<\/div><!-- \/doc -->/.test(tpl || '')) throw new Error('강의안 템플릿(_template/lecture-template.html)을 불러오지 못했습니다. 저장을 중단합니다.');
    const inner = body(spec);
    let html = tpl.replace(/<div id="doc">[\s\S]*?<\/div><!-- \/doc -->/, () => `<div id="doc">\n${inner}\n</div><!-- /doc -->`);
    html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(spec.title)} · 강의안</title>`);
    html = html.replace(/<h1 data-bind="title">[\s\S]*?<\/h1>/, `<h1 data-bind="title">${esc(spec.title)}</h1>`);
    const specJson = JSON.stringify(spec).replace(/<\//g, '<\\/');
    html = html.replace('</head>', `<script id="lecspec" type="application/json">${specJson}</script>\n</head>`);
    return html;
  }
  // HTML에서 스펙 꺼내기 (양식으로 다시 편집할 때)
  function extract(html) {
    const m = /<script id="lecspec" type="application\/json">([\s\S]*?)<\/script>/.exec(html || '');
    if (!m) return null;
    try { return JSON.parse(m[1]); } catch (e) { return null; }
  }
  // 강의 목록(lec_plans) 메타
  function meta(spec) {
    return { id: spec.id, title: spec.title, summary: spec.summary || '', category: spec.category || '', audience: spec.audience || '', duration: spec.duration || '',
      status: spec.status || 'dev', tags: spec.tags || [], runs: spec.runs || 0, featured: !!spec.featured, updated: new Date().toISOString().slice(0, 10) };
  }
  // 빈 스펙 (양식 시작점)
  function blank() {
    return { id: '', title: '', en: '', category: '', summary: '', audience: '', duration: '', tags: [], status: 'dev', featured: false, kind: '기업 출강',
      intro: '', goals: ['', '', ''], modules: [['1차시', '', '', '']], sessions: [{ id: 's1', title: '', lead: '', time: '', prep: '', goals: [''], flow: [['0:00~0:15', '도입', ''], ['0:15~', '본론', '']], live: null, key: ['', ['', '', '']], say: [''], practice: '', stuck: [['', '']] }],
      activities: [], materials: [''], prep: [''], survey: [''], recruit: '', hr: '', refs: [], reviews: [], history: [] };
  }
  return { render, extract, meta, blank, body, esc };
})();
