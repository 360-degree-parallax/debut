#!/usr/bin/env python3
"""LINK 큰 얼굴과 단톡 사진(DEC-356)을 원화에서 자른다: python3 tools/link-photo.py

큰 얼굴은 네 명의 얼굴 크기가 비슷하게 자르기만 한다(색 · 점무늬 · 크기를 손대지 않음).
칸 = (원화, 왼쪽, 위, 한 변). 원화 높이를 1로 본 값.
"""
from pathlib import Path
from PIL import Image

PUB = Path(__file__).resolve().parent.parent / 'public'
OUT = PUB / 'art/link-team'
BIG = {
    'T01': ('art/pulse/personal/S39-1', .10, 0, .82),  # 노란 벽과 헤드폰
    'T02': ('activity-cards/M08', .32, 0, 1),  # 안경
    'T03': ('art/pulse/personal/D01-3', .08, 0, .92),  # 턱 괴고 웃음
    'T20': ('art/pulse/J01-1', .06, 0, .80),  # 턱 괸 얼굴
}
# 단톡 칸 = (원화, 가운데 x, 가운데 y, 한 변)
GROUP = [
    ('art/pulse/personal/S50-1', .54, .29, .60), ('art/pulse/T03-1', .54, .33, .66),
    ('art/pulse/D05-2', .43, .28, .58), ('art/pulse/personal/J14-3', .54, .28, .58),
]


def cut(src: str, x: float, y: float, z: float, size: int) -> Image.Image:
    im = Image.open(PUB / f'{src}.webp').convert('RGB')
    w = im.width
    left, top = (max(0.0, min(1 - z, c - z / 2)) * w for c in (x, y))
    return im.crop((round(left), round(top), round(left + z * w), round(top + z * w))).resize((size, size), Image.LANCZOS)


for who, (src, x, y, z) in BIG.items():
    im = Image.open(PUB / f'{src}.webp').convert('RGB')
    h = im.height
    im.crop(tuple(round(v * h) for v in (x, y, x + z, y + z))).save(OUT / f'{who}.webp', quality=92, method=6)
sheet = Image.new('RGB', (720, 720))
for i, spec in enumerate(GROUP):
    sheet.paste(cut(*spec, 360), (i % 2 * 360, i // 2 * 360))
sheet.save(OUT / 'group.webp', quality=86, method=6)
