#!/usr/bin/env python3
"""LINK 단톡 사진(DEC-356)을 원화에서 자른다: python3 tools/link-photo.py

자르고 크기만 줄인다(색 · 점무늬를 손대지 않음). 큰 얼굴은 원화를 그대로 쓰므로 여기 없다(src/ui/link-portraits.ts).
칸 = (원화, 가운데 x, 가운데 y, 한 변). 그림 한 변을 1로 본 값.
"""
from pathlib import Path
from PIL import Image

PUB = Path(__file__).resolve().parent.parent / 'public'
OUT = PUB / 'art/link-team'
GROUP = [
    ('art/pulse/personal/S50-1', .54, .29, .60), ('art/pulse/T03-1', .54, .33, .66),
    ('art/pulse/D05-2', .43, .28, .58), ('art/pulse/personal/J14-3', .54, .28, .58),
]


def cut(src: str, x: float, y: float, z: float, size: int) -> Image.Image:
    im = Image.open(PUB / f'{src}.webp').convert('RGB')
    w = im.width
    left, top = (max(0.0, min(1 - z, c - z / 2)) * w for c in (x, y))
    return im.crop((round(left), round(top), round(left + z * w), round(top + z * w))).resize((size, size), Image.LANCZOS)


sheet = Image.new('RGB', (720, 720))
for i, spec in enumerate(GROUP):
    sheet.paste(cut(*spec, 360), (i % 2 * 360, i // 2 * 360))
sheet.save(OUT / 'group.webp', quality=86, method=6)
