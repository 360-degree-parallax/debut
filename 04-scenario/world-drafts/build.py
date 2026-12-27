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


FULL = {'승재': '표승재', '태건': '진태건', '도하': '남도하', '준희': '안준희', '나': '나'}


def scene(lines):
    out = ''
    for x in lines:
        who, _, said = x.partition(': ')
        out += f'> **{FULL[who]}**　{said}<br>\n' if who in FULL else ('' if not out or out.endswith('\n\n') else '\n') + x + '\n\n'
    return out if out.endswith('\n\n') else out + '\n'


def story():
    d, rules = read('world-story'), json.loads((data.parent / 'config' / 'rules.json').read_text(encoding='utf8'))['worldStory']
    week = [x // 7 + 1 for x in rules['days']['value'][:6]]
    out = ['# P1-02 초안 · 첫 팀 개인 이야기 12주\n', HEAD.format('world-story'),
           '4명 × 두 갈래. 관심사 · 고민 · 도전 · 갈등 · 개입 · 결과 · 데뷔 후 회상의 일곱 장이다. 앞의 말풍선은 밤 LINK, 뒤는 만나서 보는 장면이다.\n']
    names = {'T01': ['독창', '화음'], 'T02': ['안무', '댄스 브레이크'], 'T03': ['영상', '화보'], 'T20': ['작사', '랩 무대']}
    for id, m in d['members'].items():
        me = NAME[id]
        out.append(f'## {me}\n\n### {week[0]}~{week[0] + 1}주차 · 관심사\n')
        out.append(says(me, m['hear']['link']) + '\n' + scene(m['hear']['scene']))
        out.append(f'### {week[1]}~{week[1] + 1}주차 · 고민\n\n' + says(me, m['choose']['link']))
        for name, p in zip(names[id], m['paths']):
            out.append(f'### 갈래 「{name}」\n\n**고른 날**\n\n' + scene(p['choose']))
            out.append(f'**{week[2]}~{week[2] + 1}주차 · 도전**\n\n' + says(me, m['finishLink']) + '\n' + scene(p['finish']))
            out.append(f'**{week[3]}~{week[3] + 1}주차 · 갈등**\n\n' + says(me, p['clash']['link']) + '\n' + scene(p['clash']['scene']))
            out.append(f'**{week[4]}~{week[4] + 1}주차 · 개입**\n\n' + says(me, p['help']['link']) + '\n' + scene(p['help']['scene']))
            for i, o in enumerate(p['help']['options']):
                out.append(f'개입 {i + 1}\n\n' + says('나', [o['label']]) + '\n' + scene(o['scene']))
            out.append(f'**{week[5]}~{week[5] + 1}주차 · 결과**\n\n' + says(me, m['resultLink']))
            for i, r in enumerate(p['result']):
                out.append(f'개입 {i + 1} 다음의 결과\n\n' + scene(r))
            out.append('**데뷔 2주 뒤 · 회상**\n\n' + says(me, m['recallLink']) + '\n' + scene(p['recall']))
        out.append('### 다음으로 미뤘을 때\n\n' + says('나', [d['later']]) + says(me, m['later']))
    return '\n'.join(out)


def place():
    d = read('world-place')
    out = ['# P1-03 초안 · 장소별 이야기\n', HEAD.format('world-place'),
           '다섯 장소 × 세 장면 × 네 명 = 60편. 장면을 본 뒤 그 자리의 이야기를 잇거나, 요즘 일을 물어볼 수 있다. 요즘 일을 물으면 며칠 안에 짧은 연락이 온다.\n']
    for name, events in d['places'].items():
        out.append(f'## {name}\n')
        for i, e in enumerate(events, 1):
            for id, x in e['members'].items():
                out.append(f'### {name} {i} · {NAME[id]}\n\n' + scene(x['scene'] + ['나: ' + x['label']] + x['reply']))
    out.append('## 요즘 일을 물을 때\n')
    for t in d['talk'].values():
        out.append(f'### {t["desc"]}\n')
        for id, me in NAME.items():
            x = t[id]
            out.append(scene(['나: ' + x['label']] + x['reply']) + '며칠 안에 오는 연락\n\n' + says(me, x['link']))
    return '\n'.join(out)


def memo():
    d = read('world-memo')
    kind = {'kept': '약속을 지켰을 때', 'secret': '비밀을 지켜 줬을 때', 'broken': '약속을 어겼을 때', 'leak': '비밀을 흘렸을 때'}
    out = ['# P1-04 초안 · 약속과 비밀의 결과\n', HEAD.format('world-memo'),
           '세 자리 × 네 가지 지난 일 × 네 명 = 48편과 매니저의 답 16편, 사과한 뒤 두 주가 지나 오는 연락 4편. 모두 LINK다. 실제로 그 일을 겪은 멤버만 보낸다.\n']
    for id, me in NAME.items():
        out.append(f'## {me}\n')
        for k, label in kind.items():
            a = d['answer'][k][id]
            out.append(f'### {label}\n')
            for site in d['open'].values():
                out.append(f'{site["desc"]}\n\n' + says(me, site[k][id]))
            out.append('답과 이어지는 말\n\n' + says('나', [a['label']]) + says(me, a['reply']))
        out.append('### 사과하고 두 주 뒤\n\n' + says(me, d['mend'][id]))
    return '\n'.join(out)


def work():
    d = read('world-work')
    inc = json.loads((data / 'incidents.json').read_text(encoding='utf8'))
    base = {x['id']: x for x in (inc['incidents'] if isinstance(inc, dict) else inc)}
    out = ['# P1-05 초안 · 되돌아온 업무의 다음 연락\n', HEAD.format('world-work'),
           '연습실 비용 · 숙소 · 식단은 지난 답에 따라 첫 글이 달라진다. 선택지는 원래 사건과 같다. 해결된 일은 한동안 오지 않는다.\n']
    for id, x in d['follow'].items():
        out.append(f'## {base[id]["title"]}\n\n처음 왔을 때\n\n> {base[id]["text"]}\n')
        for k, label in (('renew', '다시 정할 때'), ('again', '풀리지 않아 되돌아왔을 때')):
            if k in x:
                out.append(f'{label}\n\n> {x[k]}\n')
    return '\n'.join(out)


def pair():
    d = read('world-pair')
    label = {'crack': '갈등이 깊은 둘', 'battle': '경쟁이 커진 둘', 'far': '아직 서먹한 둘'}
    return '\n'.join(['# P1-06 초안 · 평가 일주일 전 트레이너 메일\n', HEAD.format('world-pair'),
                      '가장 걱정되는 둘이 있을 때만 한 번 온다.\n'] + [f'## {label[k]}\n\n> {x}\n' for k, x in d['mail'].items()])


def rival():
    d = read('world-rival')
    when = {'teaser': '데뷔 전 공개 소식', 'soon': '새 노래 2주 전', 'come': '새 노래가 나온 주', 'tired': '지쳐서 쉬는 주'}
    move = {'collab': '합동 챌린지', 'own': '우리 팀 라이브', 'focus': '준비에 집중'}
    out = ['# P1-07 초안 · 라이벌 소식\n', HEAD.format('world-rival'), '중괄호 자리에는 팀 이름과 실제 순위가 들어간다.\n']
    out += [f'## {when[k]}\n\n> {x}\n' for k, x in d['news'].items()]
    for k, x in d['move'].items():
        out.append(f'## {move[k]} 뒤 기사\n\n순위가 올랐을 때\n\n> {x["up"]}\n\n그대로거나 내렸을 때\n\n> {x["down"]}\n')
    out.append('## 데뷔 뒤 PULSE에 보이는 노바 레이블 계정 글\n')
    out += [f'{when[k]}\n\n> {d["label"][k]}\n' for k in ('soon', 'come', 'tired')]
    out.append('## 데뷔 뒤 순위 대응으로 올리는 공식 글\n')
    out += [f'{move[k]} · 고르는 이름 「{x["name"]}」\n\n> {x["text"]}\n' for k, x in d['post'].items()]
    return '\n'.join(out)


def ask():
    d = read('world-ask')
    head = {'case': ('연습에 빠져 면담이 필요할 때', ('absRest', 'absTalk')), 'due': ('약속한 날이 다가왔을 때', ('keep', 'move')), 'weary': ('체력이 낮을 때', ('care',))}
    out = ['# LINK 초안 · 답하면 만나는 연락\n', HEAD.format('world-ask'), '네 명 × 세 용건. 운영 창에서 하던 불참 면담 · 약속 지키기 · 회복 동행을 밤 LINK에서 답으로 고른다. 답하지 않아도 잃는 것은 없다.\n']
    for id, m in d['members'].items():
        me = NAME[id]
        out.append(f'## {me}\n')
        for k, (label, picks) in head.items():
            r = m[k]
            out.append(f'### {label}\n\n' + says(me, r['lines']))
            for c in picks:
                out.append(says('나', [r['say'] if c == 'care' else d['choices'][c]]) + says(me, r[c]))
    out.append('## 다음으로 미룰 때\n\n' + says('나', [d['later']]))
    return '\n'.join(out)


pages = {'01-invite.md': invite, '02-story.md': story, '03-place.md': place, '04-memo.md': memo, '05-work.md': work, '06-pair.md': pair, '07-rival.md': rival, '08-ask.md': ask}
for name, make in pages.items():
    path, text = here / name, make().rstrip() + '\n'
    if '--check' in sys.argv:
        if not path.is_file() or path.read_text(encoding='utf8') != text:
            sys.exit('갱신 필요 ' + name)
    else:
        path.write_text(text, encoding='utf8')
print(len(pages), '편 묶음')
