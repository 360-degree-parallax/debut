"""1~8주 장면의 자리 · 글 변화 기록. event-map.py가 부른다.

event-scenes.json   게임이 보여 주는 장면 글(game/tests/event-scenes.test.ts가 만든다)
event-changes.json  now = 마지막으로 기록한 상태, log = 바뀐 내용(최신이 앞)
"""
import datetime, difflib, hashlib, json, pathlib, subprocess, sys

DAYS = '월화수목금토일'

def spot(c):
    """한 줄로 쓴 자리. 예: 4주 수 밤 18:30"""
    d = c['day'][0]
    return ' '.join(x for x in (f"{d//7+1}주 {DAYS[d%7]}", c['slot'], c['time']) if x)

def state(calendar, scenes):
    return {k: [spot(c), c['title'], hashlib.sha1('\n'.join(scenes.get(k, [])).encode()).hexdigest()[:10]] for k, c in calendar.items()}

def drift(was, now):
    out = []
    for k in list(was) + [k for k in now if k not in was]:
        a, b = was.get(k), now.get(k)
        if a == b: continue
        name = (b or a)[1] or k
        if not b: out.append(f'사라짐　{a[0]}　{name}')
        elif not a: out.append(f'새로 생김　{b[0]}　{name}')
        else:
            what = [f'{a[0]} → {b[0]}'] if a[0] != b[0] else [b[0]]
            if a[1] != b[1]: what.append(f'제목 「{a[1]}」 → 「{b[1]}」')
            if a[2] != b[2]: what.append('글 바뀜')
            out.append('　'.join([name, *what]))
    return out

def hunks(a, b, gone, new):
    """바뀐 곳만 앞뒤 한 줄과 함께. gone · new = 다른 장면으로 옮긴 줄을 뺀, 정말 빠지거나 들어온 줄"""
    out = []
    for group in difflib.SequenceMatcher(None, a, b, autojunk=False).get_grouped_opcodes(1):
        part = []
        for op, i, j, x, y in group:
            if op == 'equal': part += [' ' + t for t in a[i:j]]
            else: part += ['-' + t for t in a[i:j] if t in gone] + ['+' + t for t in b[x:y] if t in new]
        if any(t[0] != ' ' for t in part): out.append(part)
    return out

def items(was, now, old, scenes):
    before = {t for v in old.values() for t in v}
    after = {t for v in scenes.values() for t in v}
    out = []
    for k in list(now) + [k for k in was if k not in now]:
        a, b = was.get(k), now.get(k)
        if a == b: continue
        x, y = old.get(k, []), scenes.get(k, [])
        diff = hunks(x, y, set(x) - after, set(y) - before)
        flat = [t for h in diff for t in h]
        out.append(dict(id=k, title=(b or a)[1], was=a and a[0], now=b and b[0], **({'renamed': a[1]} if a and b and a[1] != b[1] else {}),
                        cut=sum(t[0] == '-' for t in flat), add=sum(t[0] == '+' for t in flat), lines=[len(x), len(y)], diff=diff))
    return out

def write(path, book):
    head = json.dumps(dict(now=book['now']), ensure_ascii=False, indent=1)[:-2]
    log = ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in book['log'])
    path.write_text(head + ',\n "log": [\n' + log + '\n]}\n', encoding='utf8')

def record(base, now, scenes, title, pr, ref, before=None):
    """ref(기본 origin/main)와 지금을 비교해 기록 한 건을 남긴다. 같은 가지에서 다시 부르면 그 한 건을 새로 쓴다. before = ref 대신 비교할 두 파일이 든 폴더"""
    def at(name):
        if before: return json.loads(pathlib.Path(before, name).read_text(encoding='utf8'))
        p = subprocess.run(['git', 'show', f'{ref}:04-scenario/{name}'], cwd=base, capture_output=True, text=True)
        if p.returncode: sys.exit(f'{ref}에 {name}이 없습니다. git fetch origin main 뒤 다시 실행하세요.')
        return json.loads(p.stdout)
    was, old = at('event-changes.json'), at('event-scenes.json')
    rows = items(was['now'], now, old, scenes)
    log = was['log']
    if rows: log = [dict(date=str(datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).date()), pr=pr, title=title, items=rows), *log]
    write(base / 'event-changes.json', dict(now=now, log=log))
    print(f'기록 {len(rows)}건')
