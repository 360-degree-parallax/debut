#!/usr/bin/env python3
"""멤버 새 그림 교체 맵(DEC-253). 값은 data/member-art.json 한 곳.

  python3 tools/member-art.py --check            # 빠진 그림 · 크기 · 투명 배경 · 얼굴 위치 · 이름을 표로
  python3 tools/member-art.py --map              # game/docs/assets/member-art-map.md 다시 만듦
  python3 tools/member-art.py --apply            # 게임용 webp를 만들어 넣고 스위치를 켬(순서 1 · 장면이 다 차야 함)
  python3 tools/member-art.py --screens home,team,week  # webp를 만들고 그 화면만 먼저 켬(on은 그대로, DEC-266)
  python3 tools/member-art.py --apply --partial  # 시험용: 있는 것만으로 켬
  python3 tools/member-art.py --scenes               # 그려진 이야기 장면만 먼저 켬(public/art/new/)
  python3 tools/member-art.py --apply --keep-scenes  # 장면 그림은 옛것인 채로 상반신만 켬
  python3 tools/member-art.py --off              # 되돌림(스위치 끔 · 만든 파일 지움 · 장면 그림 복원)

그림 넣는 곳: 04-scenario/character-art/next/half/{T01}-{base|practice|home}-{A0..C3}.png(반신 원본),
next/scenes/<public 아래 경로 그대로>(장면 그림). --apply 전에는 배포되는 파일이 바뀌지 않음.
"""
import json
import re
import shutil
import sys
from pathlib import Path

from PIL import Image

GAME = Path(__file__).resolve().parent.parent
ROOT = GAME.parent
DATA = GAME / 'data' / 'member-art.json'
NEXT = ROOT / '04-scenario' / 'character-art' / 'next'
HALF, SCENES, BACKUP = NEXT / 'half', NEXT / 'scenes', NEXT / 'backup'
PUB = GAME / 'public'
OUT = PUB / 'roster' / 'pixel' / 'member'
DOC = GAME / 'docs' / 'assets' / 'member-art-map.md'
# 흰 외곽선이 번지지 않게 손실을 아주 작게(투명값은 그대로)
HALF_Q, HALF_ALPHA_Q, FACE_Q, FACE_PX = 96, 100, 92, 256
SCREENS = ('home', 'team', 'week')
NAME = re.compile(r'^(T01|T02|T03|T20)-(base|practice|home)-([A-C]\d)\.png$')


def load():
    return json.loads(DATA.read_text(encoding='utf-8'))


def slots_of(cfg, member):
    return [s for s, v in cfg['slots'].items() if member not in v.get('skip', [])]


def wanted(cfg):
    """(멤버, 옷, 표정) 전부."""
    return [(m, o, s) for m in cfg['members'] for o in cfg['outfits'] for s in slots_of(cfg, m)]


def key(m, o, s):
    return f'{m}-{o}-{s}'


def geom(cfg, m, o, s):
    return cfg['overrides'].get(key(m, o, s), cfg['members'][m])


def slot_name(cfg, m, s):
    v = cfg['slots'][s]
    return v.get('per', {}).get(m, v['name'])


def have_halves():
    return {p.name[:-4] for p in HALF.glob('*.png') if NAME.match(p.name)} if HALF.is_dir() else set()


def have_scene(f):
    return (SCENES / f).is_file()


def head_box(im, g):
    """얼굴 높이 띠에서 불투명한 곳의 위끝(원본 px). 얼굴 위치가 다른 파일을 고르는 값."""
    a = im.getchannel('A').point(lambda v: 255 if v > 128 else 0)
    box = a.getbbox()
    if not box:
        return None
    face = g['chin'] - g['top']
    band = a.crop((int(g['cx'] - face * .55), 0, int(g['cx'] + face * .55), int(g['chin']))).getbbox()
    return None if not band else (band[1], int(g['cx'] - face * .55) + (band[0] + band[2]) / 2)


def check_file(cfg, path, base_head):
    m = NAME.match(path.name)
    if not m:
        return ['이름이 틀림(T01-base-A0.png 꼴)']
    who, outfit, slot = m.groups()
    if slot not in slots_of(cfg, who):
        return [f'{who}에는 없는 표정 칸({slot})']
    g = geom(cfg, who, outfit, slot)
    out = []
    with Image.open(path) as src:
        if 'A' not in src.getbands():
            out.append('투명 배경 아님')
        if abs(src.width / src.height - g['w'] / g['h']) > .01 or src.width != g['w']:
            out.append(f"크기 다름 {src.width}x{src.height} (맵 {g['w']}x{g['h']} → overrides 필요)")
        im = src.convert('RGBA')
    if im.getchannel('A').getpixel((0, 0)) > 8 and '투명 배경 아님' not in out:
        out.append('모서리가 투명하지 않음')
    head = head_box(im, g) if not out else None
    ref = base_head.get(who)
    if head and ref:
        face = g['chin'] - g['top']
        if abs(head[0] - ref[0]) > face * .15 or abs(head[1] - ref[1]) > face * .15:
            out.append(f'얼굴 위치가 다름(위 {head[0]:.0f}/{ref[0]:.0f} · 가운데 {head[1]:.0f}/{ref[1]:.0f}px)')
    return out


def check(cfg, quiet=False):
    have = have_halves()
    problems = []
    base_head = {}
    for who in cfg['members']:
        p = HALF / f'{who}-base-A0.png'
        if p.is_file():
            with Image.open(p) as src:
                base_head[who] = head_box(src.convert('RGBA'), geom(cfg, who, 'base', 'A0'))
    if HALF.is_dir():
        for p in sorted(HALF.iterdir()):
            if p.name.startswith('.') or p.name == 'README.md':
                continue
            for msg in check_file(cfg, p, base_head):
                problems.append((p.name, msg))
    if SCENES.is_dir():
        listed = {x['file'] for x in cfg['scenes']}
        for p in sorted(SCENES.rglob('*')):
            if p.is_file() and not p.name.startswith('.'):
                f = p.relative_to(SCENES).as_posix()
                if f not in listed:
                    problems.append((f'scenes/{f}', '장면 목록에 없는 이름'))
    order1 = [(m, o, s) for m, o, s in wanted(cfg) if cfg['slots'][s]['order'] == 1]
    miss1 = [key(*k) for k in order1 if key(*k) not in have]
    miss_scenes = [x['file'] for x in cfg['scenes'] if not have_scene(x['file'])]
    if not quiet:
        print('| 멤버 | 옷 | 있는 표정 / 칸 | 순서 1 |')
        print('|---|---|---|---|')
        for m in cfg['members']:
            for o in cfg['outfits']:
                ss = slots_of(cfg, m)
                one = [s for s in ss if cfg['slots'][s]['order'] == 1]
                n1 = sum(key(m, o, s) in have for s in one)
                print(f"| {cfg['members'][m]['name']} | {cfg['outfits'][o]} | {sum(key(m, o, s) in have for s in ss)} / {len(ss)} | {n1} / {len(one)}{' 다 참' if n1 == len(one) else ''} |")
        print(f'\n반신: {len(have)} / {len(wanted(cfg))}장 · 순서 1 남음 {len(miss1)}장 · 장면 {len(cfg["scenes"]) - len(miss_scenes)} / {len(cfg["scenes"])}장')
        if miss1:
            print('순서 1 빠진 것: ' + ', '.join(miss1[:12]) + (f' 외 {len(miss1) - 12}장' if len(miss1) > 12 else ''))
        if problems:
            print('\n| 파일 | 문제 |\n|---|---|')
            for f, msg in problems:
                print(f'| {f} | {msg} |')
        else:
            print('문제 있는 파일 없음')
    return problems, miss1, miss_scenes


def make_map(cfg):
    have = have_halves()
    mark = lambda ok: '✅' if ok else '⬜'
    cuts = {k: v['name'] for k, v in cfg['cuts'].items() if not k.startswith('_')}
    n_done = sum(key(*k) in have for k in wanted(cfg))
    L = ['<!-- 생성 파일: game/tools/member-art.py --map 이 data/member-art.json에서 만듦. 직접 고치지 않음. -->', '',
         '# 멤버 새 그림 지도 (DEC-253)', '',
         f"스위치: **{'켜짐' if cfg['on'] else '꺼짐' + (' (화면은 옛 그림 그대로)' if not cfg['screens'] else '')}**　·　먼저 켠 화면: {' · '.join(cfg['screens']) or '없음'}　·　반신 {n_done} / {len(wanted(cfg))}　·　장면 {sum(have_scene(x['file']) for x in cfg['scenes'])} / {len(cfg['scenes'])}",
         '', '- 반신: `04-scenario/character-art/next/half/{멤버}-{옷}-{칸}.png` (투명 배경, A0와 같은 크기 · 같은 얼굴 위치)',
         '- 장면: `04-scenario/character-art/next/scenes/<public 아래 경로 그대로>`', '- 순서: 1 → 2 → 3. 순서 1이 다 차고 장면이 다 차야 `--apply`가 켬.', '',
         '## 그릴 목록(반신)', '']
    for m, info in cfg['members'].items():
        L += [f"### {info['name']} ({m})", '', '| 칸 | 순서 | 표정 | ' + ' | '.join(cfg['outfits'].values()) + ' |', '|---|---|---|' + '---|' * len(cfg['outfits'])]
        for s in sorted(slots_of(cfg, m), key=lambda s: (cfg['slots'][s]['order'], s)):
            L.append(f"| {s} | {cfg['slots'][s]['order']} | {slot_name(cfg, m, s)} | " + ' | '.join(f"{mark(key(m, o, s) in have)} `{key(m, o, s)}.png`" for o in cfg['outfits']) + ' |')
        L.append('')
    L += ['## 자르는 모양', '', '| 이름 | 쓰는 곳 | 위(얼굴 높이=1) | 높이 |', '|---|---|---|---|']
    L += [f"| {k} | {cuts[k]} | {cfg['cuts'][k]['top']} | {cfg['cuts'][k]['h']} |" for k in cuts]
    L += ['', '## 어느 화면에 쓰이나', '', '| 화면 | 코드 | 지금 쓰는 파일 | 자르는 모양 |', '|---|---|---|---|']
    L += [f"| {p['screen']} | `{p['code']}` | {p['now']} | {cuts[p['cut']]} |" for p in cfg['places']]
    L += ['', '## 장면 그림', '', '| 상태 | 파일(public 아래) | 나오는 사람 | 근거 |', '|---|---|---|---|']
    name = lambda who: who if isinstance(who, str) else ' · '.join(cfg['members'][w]['name'] for w in who)
    L += [f"| {mark(have_scene(x['file']))} | `{x['file']}` | {name(x['who'])} | {x['from']} |" for x in cfg['scenes']]
    DOC.parent.mkdir(parents=True, exist_ok=True)
    DOC.write_text('\n'.join(L) + '\n', encoding='utf-8')
    print(f'썼음: {DOC.relative_to(ROOT)}')


def set_switch(on):
    text = DATA.read_text(encoding='utf-8')
    new, n = re.subn(r'"on": (true|false)', f'"on": {"true" if on else "false"}', text, count=1)
    if n != 1:
        raise SystemExit('data/member-art.json에서 "on" 줄을 못 찾음')
    DATA.write_text(new, encoding='utf-8')


def face_crop(cfg, im, g):
    c = cfg['cuts']['face']
    face = g['chin'] - g['top']
    side = round(c['h'] * face * im.width / g['w'])
    left = round(g['cx'] * im.width / g['w'] - side / 2)
    top = round((g['top'] + c['top'] * face) * im.height / g['h'])
    return im.crop((left, top, left + side, top + side)).resize((FACE_PX, FACE_PX), Image.LANCZOS)


def put_scene(cfg_file):
    """장면 그림 하나를 public에 넣음. 원래 파일은 backup에 한 번만 챙기고, 작은 판(.sm.webp)도 새로 만듦."""
    dst, src = PUB / cfg_file, SCENES / cfg_file
    sm = dst.with_name(dst.stem + '.sm.webp')
    for p in (dst, sm):
        keep = BACKUP / p.relative_to(PUB)
        if p.is_file() and not keep.is_file():
            keep.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(p, keep)
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(src, dst)
    if sm.is_file():
        with Image.open(sm) as old:
            w = old.width
        with Image.open(dst) as im:
            im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(sm, 'WEBP', quality=82, method=6)


def restore_scenes():
    if not BACKUP.is_dir():
        return 0
    n = 0
    for p in sorted(BACKUP.rglob('*')):
        if p.is_file():
            shutil.copyfile(p, PUB / p.relative_to(BACKUP))
            n += 1
    shutil.rmtree(BACKUP)
    return n


def build_halves(cfg):
    """half/의 원본을 게임용 반신 + 작은 얼굴 webp로."""
    shutil.rmtree(OUT, ignore_errors=True)
    OUT.mkdir(parents=True)
    total = 0
    for name in sorted(have_halves()):
        who, outfit, slot = NAME.match(name + '.png').groups()
        if slot not in slots_of(cfg, who):
            continue
        with Image.open(HALF / f'{name}.png') as src:
            im = src.convert('RGBA')
        im.save(OUT / f'{name}.webp', 'WEBP', quality=HALF_Q, alpha_quality=HALF_ALPHA_Q, use_sharp_yuv=True, method=6)
        face_crop(cfg, im, geom(cfg, who, outfit, slot)).save(OUT / f'{name}.face.webp', 'WEBP', quality=FACE_Q, alpha_quality=HALF_ALPHA_Q, use_sharp_yuv=True, method=6)
        total += 1
    return total


def put_new_scenes(cfg):
    """그려진 이야기 장면(art/story · art/bond)만 public/art/new/에 넣음. 이야기 화면이 그 장면만 저절로 새 그림으로 켬(DEC-296)."""
    n = 0
    for x in cfg['scenes']:
        f = x['file']
        if f.startswith(('art/story/', 'art/bond/')) and have_scene(f):
            dst = PUB / 'art' / 'new' / f[len('art/'):]
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(SCENES / f, dst)
            n += 1
    print(f'넣었음: 이야기 장면 {n}장 → public/art/new/ (나머지는 장소 배경 + 새 멤버)')
    return 0


def set_screens(screens):
    text = DATA.read_text(encoding='utf-8')
    new, n = re.subn(r'"screens": \[[^\]]*\]', '"screens": [' + ', '.join(f'"{s}"' for s in screens) + ']', text, count=1)
    if n != 1:
        raise SystemExit('data/member-art.json에서 "screens" 줄을 못 찾음')
    DATA.write_text(new, encoding='utf-8')


def put_screens(cfg, screens):
    bad = [s for s in screens if s not in SCREENS]
    if bad or not have_halves():
        print('멈춤: ' + (f'모르는 화면 {bad}' if bad else '반신 그림이 하나도 없음'))
        return 1
    total = build_halves(cfg)
    set_screens(screens)
    print(f'넣었음: 반신 {total}장 · 켠 화면 {", ".join(screens)}(on은 그대로). 되돌리기: --off')
    return 0


def apply(cfg, partial, keep_scenes):
    problems, miss1, miss_scenes = check(cfg, quiet=True)
    stop = []
    if problems and not partial:
        stop.append(f'문제 있는 파일 {len(problems)}건(--check로 확인)')
    if miss1 and not partial:
        stop.append(f'순서 1 반신 {len(miss1)}장이 없음')
    if miss_scenes and not partial and not keep_scenes:
        stop.append(f'장면 그림 {len(miss_scenes)}장이 없음(옛 그림과 섞임. 그래도 켜려면 --keep-scenes)')
    if not have_halves():
        stop.append('반신 그림이 하나도 없음')
    if stop:
        print('멈춤: ' + ' · '.join(stop))
        return 1
    total = build_halves(cfg)
    scenes = [x['file'] for x in cfg['scenes'] if have_scene(x['file'])]
    for f in scenes:
        put_scene(f)
    set_switch(True)
    sizes = [p.stat().st_size for p in OUT.glob('*.webp') if not p.name.endswith('.face.webp')]
    faces = [p.stat().st_size for p in OUT.glob('*.face.webp')]
    print(f'켰음: 반신 {total}장(평균 {sum(sizes) / len(sizes) / 1024:.0f}KB) · 얼굴 {len(faces)}장(평균 {sum(faces) / len(faces) / 1024:.0f}KB) · 장면 {len(scenes)}장. 되돌리기: --off')
    if miss_scenes:
        print(f'주의: 옛 장면 그림이 {len(miss_scenes)}장 남아 있음')
    return 0


def off():
    set_switch(False)
    set_screens([])
    shutil.rmtree(OUT, ignore_errors=True)
    n = restore_scenes()
    print(f'껐음: 새 반신 파일 지움 · 장면 그림 {n}개 복원')


def main(argv):
    cfg = load()
    if '--check' in argv:
        problems, miss1, _ = check(cfg)
        return 1 if problems else 0
    if '--map' in argv:
        make_map(cfg)
        return 0
    if '--scenes' in argv:
        return put_new_scenes(cfg)
    if '--screens' in argv:
        rest = argv[argv.index('--screens') + 1:]
        r = put_screens(cfg, [s for s in (rest[0] if rest else '').split(',') if s])
        if r == 0:
            make_map(load())
        return r
    if '--apply' in argv:
        r = apply(cfg, '--partial' in argv, '--keep-scenes' in argv)
        if r == 0:
            make_map(load())
        return r
    if '--off' in argv:
        off()
        make_map(load())
        return 0
    print(__doc__)
    return 2


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
