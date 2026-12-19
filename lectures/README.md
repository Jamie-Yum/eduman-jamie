# lectures — 강의안·강의 이력

| 파일 | 역할 |
|---|---|
| `history.json` | 연도별 강의 이력(2014~2026, 공개). `archive.html`이 읽어 "연도별 강의 이력"과 통계를 그린다. 강의 프로그램 목록(`programs`)도 들어 있어 DB가 비어 있을 때 공개 카드·첫 화면 대표 강의의 대체 자료가 된다. |
| `seed/index.json` · `seed/<id>.json` | 강의자 폴더(강의 History·교안·제안서)를 정리해 만든 기본 강의안 21개의 내용(JSON 스펙). |
| `lecgen.js` | 스펙 → 강의안 HTML 생성기. `_template/lecture-template.html`의 `#doc` 부분을 채우고, 스펙을 `<script id="lecspec">`로 함께 넣는다. |
| `preview.html?id=<id>` | 기본 강의안을 DB 없이 미리 본다. |
| `import.html` | (관리자) 기본 강의안을 골라 DB(`lec_upsert`)에 넣는다. |
| `maker.html` | (관리자) 강의안 양식 → DB 저장, 강의 제안서 양식 → A4 인쇄·HTML·저장. 기본 강의안/DB 강의안 복제 가능. |
| `v/` | DB 강의안 뷰어(기존). |

## 데이터 수정
`history.json`·`seed/*.json`은 빌드 스크립트(`data_history.py`, `programs_*.py`, `build.py`)로 만든다. 직접 고쳐도 되지만, 이력은 `history.json`의 `items`에 한 줄 추가하는 식이 가장 쉽다.

```json
{"d":"2027-01-15","e":"","org":"OO기업","title":"신입사원 존중 대화법","cat":"comm","prog":"respect-communication","runs":1}
```
`cat` 값은 `history.json`의 `cats`에, `prog` 값은 `seed/index.json`의 `id`에 있어야 한다. `stats`는 손으로 맞춰 준다.

## 제안서 저장 (선택)
제안서를 어느 기기에서나 열려면 Supabase SQL Editor에서 `room/lec_docs_setup.sql`을 한 번 실행한다. 실행 전에는 브라우저 저장소에만 저장된다.
| `fees.html` | 강의비 장부(관리자). 연도별 정산 기록·합계·미정산·월별 그래프, 엑셀 장부(JSON/CSV) 가져오기, CSV 내보내기. DB 함수 `fee_admin`(`room/lec_fees_setup.sql`) 없으면 브라우저 저장. |
