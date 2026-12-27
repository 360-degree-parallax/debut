"""여러 명이 나오는 옛 얼굴 장면(DEC-265) 대신 결과 · 평가 · 숙소 글 화면에 보일 그림을 만든다: 장소 배경 + 새 멤버(DEC-306).
쓰는 법: python3 tools/scene-stand.py   (data/scene-stand.json 의 stills · places 를 읽어 public/art/stand/ 를 다시 만듦)
새 장면 그림이 들어온 장은 stills 에서 그 줄을 지우면 원래 경로의 그림이 보인다."""
import json
from pathlib import Path
from PIL import Image, ImageEnhance

G = Path(__file__).resolve().parent.parent
P = G / 'public'
D = json.loads((G / 'data/scene-stand.json').read_text())
EYE = {'T01': (512, 318), 'T02': (535, 268), 'T03': (545, 300), 'T20': (478, 322)}


def cover(im, w, h):
    k = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))


def build(name):
    who, place, shape = D['stands'][name]
    W, H = (780, 780) if shape == 'square' else (1560, 780)
    out = ImageEnhance.Brightness(cover(Image.open(P / D['places'][place]).convert('RGB'), W, H)).enhance(.85)
    if place == 'dusk':
        out = ImageEnhance.Color(out).enhance(.5)  # 차분한 톤(DEC-431)
    out = out.convert('RGBA')
    n = len(who)
    # 멤버마다 (가로 자리, 눈높이, 크기). 넷은 뒤 둘(작게 · 높이) → 앞 둘(크게 · 낮게) 순으로 겹쳐 한 무리로 보이게
    spots = {
        ('wide', 4): [(.15, .27, 690), (.385, .36, 800), (.625, .26, 690), (.85, .36, 780)],
        ('mid', 4): [(.295, .30, 600), (.44, .40, 690), (.60, .29, 600), (.745, .40, 670)],  # 양옆에 제목 · 숫자가 놓이는 무대 화면
        ('wide', 2): [(.33, .29, 860), (.67, .33, 900)], ('wide', 1): [(.5, .3, 960)],
        ('square', 4): [(.17, .33, 430), (.40, .45, 500), (.63, .32, 430), (.84, .45, 480)],
        ('square', 2): [(.29, .29, 600), (.72, .34, 640)], ('square', 1): [(.5, .3, 820)],
    }[(shape, n)]
    for t in sorted(who, key=lambda t: spots[who.index(t)][2]):
        x, y, size = spots[who.index(t)]
        a = Image.open(P / f'roster/pixel/member/{t}-base-A0.webp').convert('RGBA')
        k = size / a.width
        a = a.resize((size, round(a.height * k)), Image.LANCZOS)
        ex, ey = EYE[t]
        layer = Image.new('RGBA', (W, H))
        layer.paste(a, (round(x * W - ex * k), round(y * H - ey * k)), a)
        out.alpha_composite(layer)
    dst = P / f'art/stand/{name}.webp'
    dst.parent.mkdir(parents=True, exist_ok=True)
    out.convert('RGB').save(dst, quality=84, method=6)
    return dst.stat().st_size


if __name__ == '__main__':
    used = set(D['stills'].values())
    assert used <= set(D['stands']), used - set(D['stands'])
    print(sum(build(n) for n in D['stands']) // 1024, 'KB', len(D['stands']), '장')
