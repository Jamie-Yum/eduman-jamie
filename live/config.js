// 라이브 덱 설정 · 교육맨 제이미
// 다른 사이트는 같은 모양의 LIVE_SITE를 먼저 정해 두면 이 값 대신 쓴다. 빠진 항목은 site.js의 기본값
window.LIVE_SITE = window.LIVE_SITE || {
  id: 'eduman',
  home: ['../admin.html', '← 관리자 홈'],      // 진행자 화면 왼쪽 위 링크
  accent: '#1b2a4a', soft: '#e8ecf4',          // 버튼·머리띠 색 / 그 옅은 색
  main: '#2997ff',                             // 메인색을 고르지 않은 강의의 장표 색
  head: ['{파트}', 'YES AI CAN! · {파트}', '{제목}', 'YES AI CAN! | {파트}'],   // 머리글 추천 ({제목} {오늘}은 자동)
  foot: ['염제명 · 교육맨 제이미', 'eduman-jamie.kr', '{오늘} · 염제명'],        // 바닥글 추천
  lectures: true                               // '강의안에서 장표 만들기' 메뉴
};
