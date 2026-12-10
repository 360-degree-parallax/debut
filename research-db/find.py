#!/usr/bin/env python3
"""시장조사 DB 찾기. 먼저 `python3 research-db/build.py`.

  python3 research-db/find.py BL 시장                 # 낱말(모두 들어간 줄)
  python3 research-db/find.py --market JP --grade A,B 매출
  python3 research-db/find.py --kind 정성 프롤로그     # 정성 관찰만
  python3 research-db/find.py --res RES-030           # 조사 하나: 요약 + 관측값 + FND
  python3 research-db/find.py --gap                   # 빈칸(U 등급 · 관측값 없는 조사)
  python3 research-db/find.py --fnd 아이돌             # 발견(FND)에서 찾기
"""
import argparse, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))


def load():
    p = os.path.join(HERE, 'research-db.json')
    if not os.path.exists(p):
        sys.exit('research-db.json 없음: python3 research-db/build.py 먼저')
    return json.load(open(p, encoding='utf-8'))


def line(r):
    unit = f" {r['unit']}" if r['unit'] else ''
    lim = f"  ⚠ {r['limits'][:80]}" if r['limits'] else ''
    return (f"[{r['res']} · {r['grade'] or '?'} · {r['vtype'] or r['kind']} · {r['market']}] "
            f"{r['entity']} — {r['metric']}: {r['value']}{unit}{lim}\n    {r['url'] or '출처 URL 없음'}")


def main():
    a = argparse.ArgumentParser()
    a.add_argument('words', nargs='*')
    a.add_argument('--market'); a.add_argument('--grade'); a.add_argument('--kind')
    a.add_argument('--res'); a.add_argument('--gap', action='store_true')
    a.add_argument('--fnd', nargs='*'); a.add_argument('--limit', type=int, default=40)
    o = a.parse_args()
    db = load()

    if o.fnd is not None:
        ws = [w.lower() for w in o.fnd + o.words]
        hit = [f for f in db['findings'] if all(w in (f['fnd'] + ' ' + f['res'] + ' ' + f['text']).lower() for w in ws)]
        for f in hit[:o.limit]:
            print(f"{f['fnd']} [{f['res']} · {f['grade']} · {f['verified']}] {f['text']}")
        print(f'— {len(hit)}장')
        return

    if o.gap:
        print('관측값 CSV가 없는 조사:')
        for d in db['research']:
            if not d['records']:
                print(f"  {d['res']} {d['topic'][:50]} ({d['status'][:20]})")
        u = [r for r in db['records'] if r['grade'] == 'U']
        print(f'\nU 등급(모름) {len(u)}줄:')
        for r in u[:o.limit]:
            print('  ' + line(r).replace('\n', '\n  '))
        return

    if o.res:
        d = next((x for x in db['research'] if x['res'] == o.res.upper()), None)
        if d:
            print(f"{d['res']} {d['topic']}\n  상태: {d['status']}\n  요약: {d['summary']}\n  문서: {d['doc']}\n")

    rs = db['records']
    if o.res: rs = [r for r in rs if r['res'] == o.res.upper()]
    if o.market: rs = [r for r in rs if r['market'] in o.market.upper().split(',') or r['market'] in o.market.split(',')]
    if o.grade: rs = [r for r in rs if r['grade'] in o.grade.upper().split(',')]
    if o.kind: rs = [r for r in rs if r['kind'] == o.kind]
    ws = [w.lower() for w in o.words]
    if ws:
        txt = lambda r: ' '.join(str(r[k]) for k in ('res', 'entity', 'platform', 'category', 'metric', 'value', 'unit', 'limits')).lower()
        rs = [r for r in rs if all(w in txt(r) for w in ws)]
    order = {'A': 0, 'B': 1, 'C': 2, 'D': 3, 'U': 4}
    rs.sort(key=lambda r: order.get(r['grade'], 5))
    for r in rs[:o.limit]:
        print(line(r))
    print(f'— {len(rs)}줄' + (f' (앞 {o.limit}줄만, --limit로 늘림)' if len(rs) > o.limit else ''))
    if o.res:
        fs = [f for f in db['findings'] if f['res'] == o.res.upper()]
        for f in fs:
            print(f"{f['fnd']} [{f['grade']} · {f['verified']}] {f['text']}")


if __name__ == '__main__':
    main()
