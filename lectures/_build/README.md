# 강의 이력·강의안 빌드 스크립트

```bash
python3 lectures/_build/build.py
```
- `data_history.py` — 연도별 강의 이력(`H`)과 분야(`CATS`), 공개에서 제외한 항목(`EXCLUDED`)
- `programs_1.py` · `programs_2.py` · `programs_3.py` — 강의안 21개의 내용(스펙)
- `build.py` — 위 자료로 `lectures/history.json`, `lectures/seed/index.json`, `lectures/seed/<id>.json`을 다시 만든다

강의를 새로 하면 `data_history.py`의 `H`에 한 줄 추가하고 빌드하면 이력·통계·강의안 진행 이력 표가 함께 갱신된다.
원본 자료: iCloud `1. 강의자/3. 강의 자료/1. 강의 History` 폴더명과 교안·제안서 PDF, `2. 강의 컨텐츠`의 강의 PPT(브레인컬러 4F·FIRO-B, Vision Alignment, 디자인씽킹, 팀빌딩·디브리핑, 4MAT 기업용·대학생용, Zoom 입문·활용반, 존중대화법, HMG 관계·환경 워크숍 원안).
강의안 스펙의 `sessions`는 같은 프로그램의 여러 운영 버전(특강·워크숍·강사과정·비대면 등)을 세션으로 나란히 둔 것이다.
