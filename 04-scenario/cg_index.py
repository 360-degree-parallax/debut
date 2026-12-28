"""Event map art index. No runtime imports or changes to the event count."""
import ast
import json
import re
from pathlib import Path


def dimensions(path):
    with path.open('rb') as f:
        h = f.read(30)
    if h[:4] != b'RIFF' or h[8:12] != b'WEBP':
        raise ValueError(path)
    def le(start, length):
        return int.from_bytes(h[start:start + length], 'little')
    if h[12:16] == b'VP8X':
        return le(24, 3) + 1, le(27, 3) + 1
    if h[12:16] == b'VP8L':
        return (le(21, 4) & 16383) + 1, ((le(21, 4) >> 14) & 16383) + 1
    if h[12:16] == b'VP8 ':
        return le(26, 2) & 16383, le(28, 2) & 16383
    raise ValueError(path)


# Use the display slot, never infer the expected ratio from the file dimensions.
def expected_ratio(channel, file):
    if channel in ('LINK', 'PULSE'):
        return (1, 1)
    if channel == 'LINK 원화':
        return (2, 1) if file.startswith('art/link-cast/h-') else (1, 1)
    if channel != 'VN':
        return None
    if file.startswith('art/story/'):
        slot = file[len('art/story/'):]
        if slot in ('dorm-am.webp', 'dorm-pm.webp', 'dorm-night.webp'):
            return (9, 16)
        if slot.startswith(('week2/', 'dorm/', 'paid-', 'settle-', 'pair-', 'prop-', 'weekly-')) or slot in (
            'monthly-pass.webp', 'ceo-report.webp',
            'w1-02.webp', 'w1-10.webp', 'w1-16.webp', 'w1-36.webp',
        ):
            return (1, 1)
    return (2, 1)


def needs_resize(target, w, h):
    return bool(w and h and target and w * target[1] != h * target[0])


def inventory(game, index):
    base = Path(__file__).parent
    root = game / 'public'
    ui = game / 'src/ui'
    def read(p):
        return json.loads((game / p).read_text(encoding='utf8'))
    def source(p):
        return (ui / p).read_text(encoding='utf8')
    rows = []
    def add(channel, key, name, file='', event='', state='연결', note='', member='', size=None):
        if event:
            assert event in index, event
        local = bool(file and (root / file).is_file())
        if local:
            size = dimensions(root / file)
        elif file and not size:
            state = '파일 누락'
        w, h = size or (0, 0)
        target = expected_ratio(channel, file)
        rows.append(dict(channel=channel, key=key, name=name, file=file, event=event,
                         state=state, note=note, member=member, local=local, w=w, h=h,
                         ratio=("%d:%d" % target) if target else "",
                         improve=needs_resize(target, w, h)))

    # The archive contains completed art, including scenes not yet approved for play.
    pack = json.loads((base / 'cg-bond-inventory.json').read_text(encoding='utf8'))
    # 관계 장면(data/bond-scenes.json)이 부르는 컷은 그 장면 ID로 연결한다.
    called = {cut: k for k, r in index.items() if k.startswith('BOND/') for cut in r.get('cut', '').split()}
    # 장면은 편성표대로 두고 원화를 부르지 않는 컷. 새로 그릴 컷은 09-handoff/bond-cg-request.md.
    held = {'B15': ('미연동', '편성표대로 도입 이후와 원화 연동 보류')}
    for c in pack['cuts']:
        have = (root / c['file']).is_file()
        event = called.get(c['id'], '')
        hold = held.get(c['id'])
        if hold:
            assert not event, c['id']
            event = 'BOND/' + c['id']
        add('VN', c['id'], c['title'], c['file'], event,
            state=hold[0] if hold else ('연결' if event else '미연동') if have else '파일 누락',
            note=c['moment'] + (' · ' + hold[1] if hold else ' · 관계 장면에서 호출' if event else ' · 관계 원화 보유, 본편 호출 없음' if have else ' · 저장소에 파일 없음, 본편 호출 없음'),
            member=c['member'], size=(pack['width'], pack['height']))
    story = source('StoryArt.ts')
    add('VN', 'w08', '첫 월급', 'art/story/w08.webp', note='WeeklyStill · 8주 월요일 입금 확인')
    add('VN', 'w10', '단체 프로필 촬영', 'art/story/w10.webp', note='WeeklyStill · 10주 월요일 첫 팀 4인')
    add('VN', 'w12', '퇴사 예정일', 'art/story/w12.webp', note='WeeklyStill · 12주 데뷔 평가 확인 후')
    add('VN', 'w13', '대기실이 어디예요?', 'art/story/w13.webp', note='WeeklyStill · 데뷔 후 1주')
    add('VN', 'w17', '구겨지면 안 돼서', 'art/story/w17.webp', note='WeeklyStill · 데뷔 후 5주')
    add('VN', 'w34', '첫 소절만 들어 보세요', 'art/story/w34.webp', note='WeeklyStill · 데뷔 후 22주')
    add('VN', 'w54', '다섯 번째 의자', 'art/story/w54.webp', note='WeeklyStill · 데뷔 후 42주')
    add('VN', 'w68', '이건 버리지 마세요', 'art/story/w68.webp', note='WeeklyStill · 데뷔 후 56주')
    add('VN', 'w88', '오늘 여기까지', 'art/story/w88.webp', note='WeeklyStill · 데뷔 후 76주')
    add('VN', 'w104', '음악 끊어 주세요', 'art/story/w104.webp', note='WeeklyStill · 데뷔 후 92주')
    add('VN', 'w108', '다음 주에도 나오세요?', 'art/story/w108.webp', note='WeeklyStill · 2주년 공연 확인 및 선택 후일담 종료 후')
    practice_cg = re.search(r"PRACTICE_GROUP_VN_ART=storyPath\('([^']+)'\)", story).group(1)
    add('VN', practice_cg, '첫 합동 연습 · 재촬영', 'art/story/'+practice_cg+'.webp',
        'TUT/d3.reshoot', note='DAY 3 재촬영 질문 · 첫 합동 연습 사진첩 · HOME 기본 사진')
    for scene, line, key in re.findall(r"\['(d\d[^|]+)\|([^']+)', '([^']+)'\]", story):
        add('VN', key, index['TUT/'+scene]['title'], 'art/story/'+key+'.webp',
            'TUT/'+scene, note='대사 기준 · '+line)
    for key, name in zip(re.findall(r"'(\d\d-[a-z]+)'", source('vn-logic.ts').split('function firstCeoCut')[1].split('return undefined')[0]),
                         ['전화', '카페', '테이프'], strict=True):
        add('VN', key, '대표 · '+name, 'scene/ceo/ceo-'+key+'.webp',
            'TUT/d1.pro-'+('a' if key[:2] < '03' else 'b'), note='firstCeoCut · 줄 순서 기준')
    for mission, key in dict.fromkeys(re.findall(r"\['([^|]+)\|[^']+', '([^']+)'\]", source('WeekTwoArt.ts'))):
        event = 'WEEK/'+mission
        add('VN', key, index[event]['title'], 'art/story/week2/'+key+'.webp', event,
            note='2주 차 · 고정 팀 및 대사 조건')
    for key, name in zip(['monthly-great','monthly-close-pass','monthly-retry','delay','extend'],
                         ['월말 우수','월말 근소 통과','월말 재도전','데뷔 연기','기간 연장']):
        add('VN', key, name, 'art/story/'+key+'.webp', note='EvalScene · 평가 결과별 분기')
    for i in range(4):
        k = f"WEEKEND/meet-{i}"
        index.setdefault(k, {"title": "주말 약속"})
        add("VN", k, "주말 약속", f"weekend/meeting-{i}.webp", k)
    for k, beats in re.findall(r"^\s+([WH]\d\d):\[([^\]]+)\]", source('DormStoryArt.tsx'), re.M):
        for i, beat in enumerate(json.loads("[" + beats.replace("'", '"') + "]")):
            if beat is None:
                continue
            add('VN', k+'-'+str(i), index[k]['title'], 'art/story/dorm/'+k+'-'+str(i)+'.webp', k,
                note='숙소 야간 장면 · 대사 기준 · '+beat)
    for m in ['T01','T02','T03','T20']:
        for kind, name in [('paid','첫 입금'),('settle','첫 입금 뒤')]:
            add('VN', kind+':'+m, name, 'art/story/'+kind+'-'+m+'.webp', 'MONTH/grade',
                note='Review 월말 결산 · depositArt', member=m)
    for key in read('data/settlement-scenes.json')['together']:
        if key.count('+') == 1:
            add('VN', 'pair:'+key, '함께 쓴 정산 장면', 'art/story/pair-'+key.replace('T','').replace('+','-')+'.webp',
                'MONTH/grade', note='Review 월말 결산 · 두 명 장면')
    for m in ['T01','T02','T03','T20']:
        first = m == 'T01'
        add('무대·보상', 'record:T01' if first else 'stage:'+m, '첫 녹음' if first else '첫 무대 소개',
            'first-takes/'+m+'.webp', 'PHOTO/record:T01' if first else '',
            note='첫 무대 및 녹음 완료 시 LINK 해금' if first else '첫 무대 연출 전용 · 개별 해금 규칙 없음', member=m)

    chat = read('data/chat.json')
    live = dict(re.findall(r"(\w+): '([a-z]+)'", source('gallery-defs.ts').split('const TPL_LIVE:')[1].split('};')[0]))
    general = dict(re.findall(r"\['(\w+)','([^']+)'\]", story.split('export const general=')[1].split(']);')[0]))
    for t in chat['templates']:
        if t.get('fmt') != 'photo':
            continue
        k = t['id']
        event = 'CHAT/templates/'+k
        def photo(file, title, who=''):
            add('LINK', k, title, 'art/'+file+'.webp', event, note='사진 도착 후 LINK 사진첩 동기화', member=who)
        if k in live:
            photo('link-live/'+live[k], {'cat':'숙소 앞 고양이','tea':'복숭아 아이스티','bus':'비 오는 밤 버스'}[live[k]])
        elif k == 'lf_capture':
            add('LINK', k, '팬 반응 캡처', 'art/link-extra/lf_capture.webp', event, note='LINK 대화에 도착하면 사진첩에 저장')
        elif k in general:
            photo('story/'+k, general[k])
        elif k == 'sl_great_photo':
            for m in ['T01','T02','T03','T20']:
                photo('link-live/'+m, '연습 후 사진', m)
        elif k == 'lf_hobby_photo':
            for m, a, b in re.findall(r"\['(T\d+)',\['([^']+)','([^']+)'", story):
                for n, title in enumerate([a,b]):
                    photo('story/'+m+'-'+str(n), title, m)
        else:
            add('LINK', k, t.get('meta',k),
                event=event, state='신규 제작', note='사진 형식만 있고 첨부 경로 없음')
    for m, obj in chat['profiles']['habitText']['photoMeta'].items():
        if read('config/rules.json')['linkStory']['habit']['value'][m]['fmt'].get('photo',0):
            add('LINK', 'habit:'+m, obj['text'], 'art/link-extra/habit-'+m+'.webp', member=m,
                note='LINK 대화에 도착하면 사진첩에 저장')
        add('LINK', 'party:'+m, '깜짝 생일 파티', 'art/story/bday-'+m+'.webp',
            'INC/birthday', note='파티 선택 후 본인 단체방 답장 · 사진첩 저장', member=m)
    for path, defs in read('data/alumni.json')['link'].items():
        for i, t in enumerate(defs):
            if t.get('fmt') == 'photo':
                add('LINK', f'alumni:{path}:{i}', t['meta'], f'art/link-extra/alumni-{path}-{i}.webp', note='LINK 대화에 도착하면 사진첩에 저장')
    for key, name in re.findall(r"frame\('([A-Z]\d+-\d+)','([^']+)'\)", source('Chat.tsx')):
        add('LINK', key, name, 'art/link-personal/'+key+'.webp', note='개인 대화 표시 · 사진첩 별도 등록 없음')
    add('LINK','S41-1','정면을 본 승재','art/pulse/personal/portrait-1.webp',note='개인 대화 · PULSE와 공유 · 사진첩 별도 등록 없음')
    for key, who, label in re.findall(r'\["([^"]+)", "([^"]+)", "([^"]+)",', source('link-cast.ts')):
        add('LINK 원화', 'cast:'+key, label, 'art/link-cast/'+key+'.webp', member=who, note='DAY 8 이후 만난 인물 · 사진첩 전용')

    pulse = source('pulse/PersonalPulse.tsx').split('};')[0]
    frames = dict(re.findall(r'^\s*(\w+):\s*(\[.*\]),$', pulse, re.M))
    stories = read('data/personal-pulse.json')['stories']
    bible = read('data/feed.json')['bible']
    members = {b['id'].split('-')[-1]:b['member'] for b in bible}
    members.update({k:v['member'] for k,v in stories.items()})
    for k, texts in frames.items():
        for i, title in enumerate(ast.literal_eval(texts),1):
            key = 'S51-1' if k=='S52' and i==1 else f'{k}-{i}'
            add('PULSE', k+'-'+str(i), title, 'art/pulse/personal/'+key+'.webp',
                member=members.get(k,''), note='개인 피드 · '+('시험 사진 재사용' if key=='S51-1' else '사진 확대'))
    cuts = read('data/pulse-photos.json')['cuts']
    for c in cuts:
        for i, file in enumerate(c.get('frames') or [c['preview']],1):
            add('PULSE', c['id']+'-'+str(i), c['title'], file, member=c['member'], note='소장 사진 · 피드 프레임')
    for item in bible:
        if item['media'].startswith(('사진 ·','사진 2장','사진 3장','사진 4장')) and item['id'].split('-')[-1] not in frames and not any(c['id']==item['id'] for c in cuts):
            add('PULSE',item['id'],item['media'],member=item['member'],state='기획 확인',note='원고만 확인 · 공개 여부 확정 후 제작 판단')
    # 위 목록에 없는 그림은 화면 코드에서 사용처를 찾아 연결 · 미연결로 나눈다.
    used = {x['file'] for x in rows}
    code = {p.relative_to(game).as_posix(): p.read_text(encoding='utf8')
            for d in ('src', 'data') for p in sorted((game/d).rglob('*')) if p.suffix in ('.ts', '.tsx', '.json')}
    def users(f):
        stem, folder = Path(f).stem, Path(f).parent.name
        head = re.sub(r'-(\d+|T\d+|[a-z]+)$', '', stem)
        word = lambda w: re.compile(r'(?<![\w-])' + re.escape(w) + r'(?![\w])')
        found = [k for k, v in code.items() if f[:-5] in v]
        found = found or [k for k, v in code.items() if folder in v and word(stem).search(v)]
        found = found or [k for k, v in code.items() if folder in v and head != stem and word(head + '-').search(v)]
        return sorted(Path(k).stem for k in found)
    for folder, channel in [('art/link-pfp/contacts','LINK'),('art/pulse','PULSE'),('art/link-personal','LINK'),('art/link-live','LINK'),('art/bond','VN'),
                            ('art/link-cast','LINK 원화'),('art/story','VN'),('scene','VN 배경'),('studio','육성 화면'),('weekend','육성 화면')]:
        for p in sorted((root/folder).rglob('*.webp')):
            f = p.relative_to(root).as_posix()
            if f in used or p.name.endswith('.sm.webp'):
                continue
            who = users(f)
            add(channel, p.stem, p.stem, f, state='연결' if who else '미연결',
                note=('CG맵 밖 화면 사용 · ' + ', '.join(who[:3])) if who else '화면 코드에서 사용처를 찾지 못함')
    if not live or not general or not frames or not any(r['channel'] == 'LINK 원화' for r in rows):
        raise ValueError('CG 원본 목록 파싱 실패 · UI 선언 형식 확인 필요')
    return rows
