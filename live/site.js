// 라이브 덱 공통: 사이트 설정(LIVE_SITE)을 기본값과 합쳐 SITE로 쓰고, 색·아이콘·링크를 화면에 입힌다
window.SITE = (() => {
  const BLUE = '#2997ff', hex = v => /^#[0-9a-f]{6}$/i.test(v || '') ? v.toLowerCase() : '', U = window.LIVE_SITE || {};
  const S = {
    id: 'live', home: null, icon: '', tools: '../', lectures: false, head: ['{파트}', '{제목}'], foot: ['{오늘}'], ...U,
    colors: [...(U.colors || []), ['#2997ff', '하늘색'], ['#1b2a4a', '다크네이비'], ['#8b5cf6', '퍼플'], ['#f0569a', '핑크'], ['#ff6b57', '코랄'], ['#e8a33d', '앰버'], ['#22a06b', '그린'], ['#2cc5b0', '민트']],
    text: { join: '강의 참여', ask: '강사에게 질문', askTip: '이름 없이 보내도 됩니다. 강사 화면에 바로 전달됩니다.', end: '강의가 끝났습니다', thanks: '함께해 주셔서 감사합니다', ...U.text }
  };
  S.main = hex(U.main) || BLUE; S.accent = hex(U.accent) || '#1b2a4a';
  const mix = (c, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * k + 255 * (1 - k)).toString(16).padStart(2, '0')).join('');
  S.soft = hex(U.soft) || mix(S.accent, .1);
  const R = document.documentElement.style;
  R.setProperty('--accent', S.accent); R.setProperty('--accent-soft', S.soft);
  if (S.main !== BLUE) { R.setProperty('--pt', S.main); R.setProperty('--pt2', mix(S.main, .5)); }
  // 추천 문구의 {제목} {오늘}을 채운다 ({파트}는 장표마다 달라 그대로 둠)
  S.fill = (t, title) => { const d = new Date(); return t.replace(/\{제목\}/g, () => title || '강의 제목').replace(/\{오늘\}/g, `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}`); };
  document.addEventListener('DOMContentLoaded', () => {
    if (S.icon) { document.querySelectorAll('link[rel~=icon],link[rel=apple-touch-icon]').forEach(x => x.remove()); document.head.append(Object.assign(document.createElement('link'), { rel: 'icon', href: S.icon })); }
    document.querySelectorAll('[data-home]').forEach(a => { if (S.home) { a.href = S.home[0]; a.textContent = S.home[1]; } else a.remove(); });
    document.querySelectorAll('[data-tx]').forEach(x => x.textContent = S.text[x.dataset.tx]);
  });
  return S;
})();
