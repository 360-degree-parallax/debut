"""CG 목록 페이지(play/cg.html). python3 04-scenario/cg-page.py [--check]

play/는 npm run build-play가 비우므로 그 뒤에 만든다. 그림 주소는 함께 올라간 play/art/… 를 가리킨다."""
import json, re, sys
from pathlib import Path

sys.dont_write_bytecode = True
from cg_index import inventory

base = Path(__file__).resolve().parent
game = base.parent / 'game'

def read(name):
    return json.loads((game / f'data/{name}.json').read_text(encoding='utf8'))

def events():
    """그림이 가리킬 수 있는 이벤트. 값은 cg_index가 읽는 title · cut만."""
    days = read('event-days')['scenes']
    index = {}
    for x in read('tutorial-scenes')['scenes']:
        row = days.get(x['id'], {})
        day = row.get('day', x.get('dayMin', x.get('day', 0)))
        chapter = re.sub(r'^DAY [0-9]+', f'WEEK {day // 7 + 1:02}', x.get('chapter') or x['id'])
        index['TUT/' + x['id']] = {'title': row.get('title') or chapter}
    for x in read('weekly-missions'):
        index['WEEK/' + x['id']] = {'title': x['name']}
    for x in read('studio-events'):
        index[x['id']] = {'title': x['title']}
    bond = read('bond-scenes')
    for x in bond['scenes']:
        index['BOND/' + x['id']] = {'cut': x.get('cut', '')}
    index['BOND/B16-P'] = {}
    index['BOND/B16'] = {'cut': 'B16-drinks B16-water'}
    for m in bond['chains']:
        for k in (f'B17-{m}', f'B18-{m}'):
            index['BOND/' + k] = {'cut': k}
    index.update({'CHAT/templates/' + x['id']: {} for x in read('chat')['templates']})
    index.update({'INC/' + x['id']: {} for x in read('incidents')['incidents']})
    index.update({'MONTH/grade': {}, 'PHOTO/record:T01': {}})  # 자료 파일 없이 코드에만 있는 이벤트
    return index

template = (base / 'cg-page.html.in').read_text(encoding='utf8')
assert template.count('DATAHERE') == 1
rows = inventory(game, events())
page = template.replace('DATAHERE', json.dumps(rows, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/'))
if '--json' in sys.argv:  # 대시보드(game/tools/event-tool/dash-data.mjs)가 읽는다
    print(json.dumps(rows, ensure_ascii=False))
    sys.exit()
if '--check' not in sys.argv:
    out = base.parent / 'play' / 'cg.html'
    out.parent.mkdir(exist_ok=True)
    out.write_text(page, encoding='utf8')
print(len(rows), 'cg rows')
