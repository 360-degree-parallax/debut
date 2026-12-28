"""Generate the small, reviewable runtime tables used by the production bibles."""
import json
import re
import argparse
from itertools import combinations
from pathlib import Path

ROOT = Path(__file__).resolve().parent



def load(path):
    return json.loads((ROOT / path).read_text(encoding='utf8'))


def require(ok, message):
    if not ok:
        raise SystemExit(message)


def index(rows, source):
    result = {row['id']: row for row in rows}
    require(len(result) == len(rows), f'{source} 중복 ID가 있습니다. 같은 인물을 한 번만 등록하세요.')
    return result


def sync(file, content, write):
    path = ROOT / '00-bible' / file
    text = path.read_text()
    start, end = '<!-- runtime:start -->', '<!-- runtime:end -->'
    block = f'{start}\n{content}\n{end}'
    if start not in text and write:
        text = text.rstrip() + '\n\n' + block + '\n'
    require(text.count(start) == text.count(end) == 1 and text.index(start) < text.index(end),
            f'{path} 자동 표의 시작과 끝 주석을 복구하세요.')
    updated = text[:text.index(start)] + block + text[text.index(end)+len(end):]
    if write:
        path.write_text(updated)
    else:
        require(updated == text, f'{file} 실행값이 다릅니다. 설정을 확인한 뒤 python3 check_bible.py --write 로 표를 갱신하세요.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true', help='두 바이블의 자동 표를 갱신')
    parser.add_argument('--member', help='첫 팀 인물 ID로 집필용 자료 출력')
    parser.add_argument('--include-private', action='store_true', help='내부 집필용 비공개 설정도 출력')
    args = parser.parse_args()
    rules = load('game/config/rules.json')
    team = load('game/data/first-cast.json')['assignment']['members']
    roster = index(load('game/data/roster-seeds.json')['members'], 'roster-seeds')
    profile = index(load('game/data/roster-profile.json')['members'], 'roster-profile')
    require(roster.keys() == profile.keys(), f'인물 프로필 ID를 확인하세요. {roster.keys() ^ profile.keys()}')
    story = load('04-scenario/first-team-character-bible.json')
    voice = load('game/data/link-voice.json')['members']
    colors = load('game/data/member-colors.json')['colors']
    members = index(story['members'], '인물 바이블')
    require(set(team) == members.keys() == voice.keys() == set(rules['linkVoice']['firstTeam']['value']),
            '첫 팀 배정과 인물 바이블, LINK 화법의 ID를 맞추세요.')
    pairs = list(combinations(team, 2))
    relations = index(story['relationships'], '관계 원문')
    require(len(pairs) == len(relations) and {frozenset(p) for p in pairs} ==
            {frozenset(r['memberIds']) for r in relations.values()}, '두 사람의 관계를 조합별로 한 번씩 연결하세요.')
    order = sorted(team, key=lambda k: -roster[k]['age'])
    older = {f'{b}>{a}': '해요' for a, b in combinations(order, 2) if roster[a]['age'] > roster[b]['age']}
    require(older == rules['linkVoice']['toOlder']['value'], 'linkVoice.toOlder에서 동생→형 존대 방향을 나이와 대조하세요.')
    lines = ['| ID | 이름 | 나이 | 형에게 존대 |', '|---|---|---:|---|']
    for k in order:
        person = roster[k]
        require(voice[k]['name'] == person['name'] and voice[k]['avoid'] and voice[k]['wants'],
                f'{k} link-voice의 이름과 화법을 확인하세요.')
        require(re.fullmatch('#[0-9a-fA-F]{6}', colors.get(k, '')), f'{k} member-colors 색상을 확인하세요.')
        targets = '·'.join(roster[j]['name'] for j in order if f'{k}>{j}' in older) or '—'
        lines.append(f"| {k} | {person['name']} | {person['age']} | {targets} |")
    beats = index([beat for m in members.values() for beat in m['beats']], '인물별 사건')
    for key, beat in beats.items():
        require(all(beat.get(field, '').strip() for field in ('trigger', 'dilemma', 'payoff')),
                f'{key} 사건의 계기·선택·후속 반응을 확인하세요.')
    choices = index(story['sharedCase']['choices'], '공통 사건 선택')
    for key, choice in choices.items():
        require(all(choice.get(field, '').strip() for field in ('condition', 'tradeoff', 'after')),
                f'{key} 선택지의 조건·대가·후속 반응을 확인하세요.')
    sync('02-character.md', '\n'.join(lines), args.write)
    rows = ['## 실행 설정 대조표', '', '[규칙 원본](../game/config/rules.json) · [갱신 방법](../AGENT-WORKFLOWS.md#quality)', '',
            '| 항목 | 실행값 | 상태 |', '|---|---|---|']
    for label, key, fmt in [
        ('매니저 나이', 'managerAge', lambda x: f'{x}세'),
        ('하루 시작', 'time.dayStartMinute', lambda x: f'{x//60:02}:{x%60:02}'),
        ('업무 시간', 'time.workdayMinutes', lambda x: f'{x}분'),
        ('주간 일정 취소 비용', 'weekPlan', lambda x: ' / '.join(f'{n:,}원' for n in x['cancelWon'])),
        ('제작비 배율 (기본·보통·크게)', 'budget.levels',
         lambda x: ' / '.join(f"{x[k]['costMult']}배" for k in ('basic', 'normal', 'big'))),
        ('지갑 기록 상한', 'wallet.logMax', lambda x: f'{x}건'),
    ]:
        rule = rules
        for part in key.split('.'):
            rule = rule[part]
        require(rule['source'].strip() and rule['status'], f'{key}에 결정 근거와 상태를 기록하세요.')
        rows.append(f"| {label} | {fmt(rule['value'])} | {rule['status']} |")
    sync('01-game.md', '\n'.join(rows), args.write)
    if args.member:
        k = args.member
        require(k in team, f'첫 팀 ID 중 하나를 선택하세요. {team}')
        data = dict(id=k, name=roster[k]['name'], age=roster[k]['age'], color=colors[k],
                    profile=profile[k], publicImage=members[k]['publicImage'], status=story['status'],
                    toOlder=[edge.split('>')[1] for edge in older if edge.startswith(k + '>')])
        if args.include_private:
            data['authorOnly'] = dict(voice=voice[k], character=members[k],
                                      relationships=[r for r in relations.values() if k in r['memberIds']],
                                      sharedCase=story['sharedCase'])
        print(json.dumps(data, ensure_ascii=False, indent=2))
        return
    print(f'인물 {len(roster)}명 · 첫 팀 관계 {len(relations)}쌍 · 호칭 {len(older)}방향 · 실행 표 2개')


if __name__ == '__main__':
    main()
