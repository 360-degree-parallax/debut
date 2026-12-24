"""대표 새 반신(DEC-304)을 게임용으로: 바깥 둘레에만 네 멤버와 같은 아이보리 선을 더하고 작은 얼굴을 자름. 그림 자체는 손대지 않음.
쓰는 법: python3 tools/ceo-art.py   (04-scenario/character-art/next/ceo/A0.png → public/roster/pixel/npc/ceo-half.webp · ceo.webp)"""
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw

G = Path(__file__).resolve().parent.parent
SRC = G.parent / '04-scenario/character-art/next/ceo/A0.png'
OUT = G / 'public/roster/pixel/npc'
FACE = (257, 32, 763, 538)  # 작은 얼굴로 자를 자리(멤버 얼굴과 같은 비율)


def main():
    im = Image.open(SRC).convert('RGBA')
    solid = im.getchannel('A').point(lambda a: 255 if a >= 128 else 0)
    # 바깥에서 이어진 빈 곳만(머리카락 사이 · 소매 안쪽의 막힌 틈은 그대로)
    room = Image.new('L', (im.width + 2, im.height + 1), 0)
    room.paste(solid, (1, 1))
    ImageDraw.floodfill(room, (0, 0), 128)
    outside = room.crop((1, 1, im.width + 1, im.height + 1)).point(lambda v: 255 if v == 128 else 0)
    r, grown = 4, Image.new('L', im.size, 0)
    for y in range(-r, r + 1):
        for x in range(-r, r + 1):
            if x * x + y * y <= r * r:
                moved = Image.new('L', im.size, 0)
                moved.paste(solid, (x, y))
                grown = ImageChops.lighter(grown, moved)
    line = ImageChops.multiply(grown, outside)
    out = im.copy()
    out.paste((250, 248, 233, 255), (0, 0), line)
    out.save(OUT / 'ceo-half.webp', 'WEBP', quality=90, alpha_quality=100, use_sharp_yuv=True, method=6)
    out.crop(FACE).resize((256, 256), Image.LANCZOS).save(OUT / 'ceo.webp', 'WEBP', quality=90, alpha_quality=100, use_sharp_yuv=True, method=6)


if __name__ == '__main__':
    main()
