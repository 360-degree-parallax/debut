"""P1 원고 초안 통독본. 원본은 game/data/world-*.json. python3 04-scenario/world-drafts/build.py [--check]"""
import json, sys
from pathlib import Path

here = Path(__file__).resolve().parent
data = here.parents[1] / 'game' / 'data'
NAME = {'T01': '표승재', 'T02': '진태건', 'T03': '남도하', 'T20': '안준희'}
read = lambda f: json.loads((data / (f + '.json')).read_text(encoding='utf8'))
says = lambda who, lines: ''.join(f'> **{who}**　{x}<br>\n' for x in lines)
HEAD = '**상태: 초안 · 사용자 검수 전.** 이 파일은 `game/data/{0}.json`에서 만든다. 고칠 문장은 여기에 표시하거나 말로 알려 주면 원본에 반영한다. 조건 · 수치 · 진행은 바뀌지 않는다.\n'


def invite():
    d = read('world-invite')
    when = {'tired': '지쳤을 때', 'goal': '개인 목표가 진행 중일 때', 'away': '열흘 넘게 못 만났을 때', 'usual': '평소'}
    out = ['# P1-01 초안 · 멤버가 먼저 제안하는 만남\n', HEAD.format('world-invite'), '16편. 밤 LINK로 온다. 미루면 다음 날 밤에 다시 묻는다.\n']
    for id, m in d['members'].items():
        out.append(f'## {NAME[id]}\n')
        for k, label in when.items():
            r = m[k]
            out.append(f'### {label} · {r["place"]}\n')
            out.append(says(NAME[id], r['lines']) + says('나', [r['accept']]) + says(NAME[id], r['reply']) + '\n' + r['note'] + '\n')
            out.append('미룬 다음 날 첫마디\n\n' + says(NAME[id], r['again']))
        out.append('### 미루거나 거절했을 때\n')
        out.append(says('나', [d['choices']['delay']]) + says(NAME[id], m['delay']) + '\n' + says('나', [d['choices']['decline']]) + says(NAME[id], m['decline']))
    return '\n'.join(out)


pages = {'01-invite.md': invite}
for name, make in pages.items():
    path, text = here / name, make().rstrip() + '\n'
    if '--check' in sys.argv:
        if not path.is_file() or path.read_text(encoding='utf8') != text:
            sys.exit('갱신 필요 ' + name)
    else:
        path.write_text(text, encoding='utf8')
print(len(pages), '편 묶음')
