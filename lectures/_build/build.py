# -*- coding: utf-8 -*-
# 데이터 → 사이트 JSON 파일 생성
import json, os, sys, collections
sys.path.insert(0, os.path.dirname(__file__))
from data_history import H, CATS, EXCLUDED
import programs_1, programs_2, programs_3
SITE = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))  # 저장소 루트
P = programs_1.P + programs_2.P + programs_3.P
ids = [p['id'] for p in P]
assert len(ids) == len(set(ids)), 'dup id'
# 이력 정렬·검증
for h in H:
    assert h['cat'] in CATS, h
    assert h['prog'] in ids, h['prog']
Hs = sorted(H, key=lambda h: h['d'])
runs = collections.Counter(); orgs = collections.defaultdict(set); first = {}; last = {}
for h in Hs:
    runs[h['prog']] += h.get('runs', 1); orgs[h['prog']].add(h['org'])
    first.setdefault(h['prog'], h['d'][:4]); last[h['prog']] = h['d'][:4]
# 프로그램 메타 + 이력 주입
index = []
os.makedirs(os.path.join(SITE, 'lectures', 'seed'), exist_ok=True)
for p in P:
    p['runs'] = runs[p['id']]
    p['history'] = [dict(d=h['d'], e=h.get('e', ''), org=h['org'], title=h['title'], runs=h.get('runs', 1)) for h in Hs if h['prog'] == p['id']]
    p['years'] = f"{first.get(p['id'],'')}~{last.get(p['id'],'')}" if p['id'] in first else ''
    p['orgs'] = len(orgs[p['id']])
    with open(os.path.join(SITE, 'lectures', 'seed', p['id'] + '.json'), 'w') as f:
        json.dump(p, f, ensure_ascii=False, indent=1)
    index.append(dict(id=p['id'], title=p['title'], en=p.get('en',''), category=p['category'], summary=p['summary'], audience=p['audience'], duration=p['duration'],
        tags=p['tags'], status=p['status'], featured=p['featured'], runs=p['runs'], orgs=p['orgs'], years=p['years'], kind=p.get('kind','')))
with open(os.path.join(SITE, 'lectures', 'seed', 'index.json'), 'w') as f:
    json.dump(index, f, ensure_ascii=False, indent=1)
# 공개 이력
hist = dict(generated='2026-12-18', cats=CATS, programs=index,
    stats=dict(entries=len(Hs), runs=sum(h.get('runs',1) for h in Hs), orgs=len({h['org'] for h in Hs}), years=f"{Hs[0]['d'][:4]}~{Hs[-1]['d'][:4]}"),
    items=[dict(d=h['d'], e=h.get('e',''), org=h['org'], title=h['title'], cat=h['cat'], prog=h['prog'], runs=h.get('runs',1)) for h in Hs])
with open(os.path.join(SITE, 'lectures', 'history.json'), 'w') as f:
    json.dump(hist, f, ensure_ascii=False, indent=0)
print('programs', len(P), 'history', len(Hs), 'runs', hist['stats']['runs'], 'orgs', hist['stats']['orgs'])
for p in P: print(f"  {p['id']:24} runs={p['runs']:3} orgs={p['orgs']:3} {p['years']}  sessions={len(p['sessions'])}")
