"""TEAM 픽셀 그림 만들기(DEC-259). HOME 하늘은 매끈한 CSS(DEC-353). 점 하나 = 2px, 4×4 Bayer.

  python3 tools/px-ui.py              # public/ui/px-tint-* · px-fill-*
  python3 tools/px-ui.py faces.json   # SD 얼굴(사용자 확정 도장 4장)도 public/ui/px-face-*.webp 로
"""
import base64, io, json, pathlib, sys
import numpy as np
from PIL import Image

OUT = pathlib.Path(__file__).resolve().parent.parent / 'public' / 'ui'
BAYER = (np.array([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]).reshape(4, 4) + .5) / 16
rgb = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float)


def save(name, a, scale=2):
    im = Image.fromarray(a.astype(np.uint8))
    im = im.resize((im.width * scale, im.height * scale), Image.NEAREST)
    im.save(OUT / f'{name}.webp', lossless=True, quality=100, method=6)


# TEAM 멤버 색 면: 왼쪽은 꽉 찬 색, 오른쪽으로 갈수록 점이 성겨져 연습실이 비침
TEAM = {'T01': ('#7c58e0', '#3a228c', '#9b7bf0'), 'T02': ('#2f8f4e', '#14472c', '#3fae63'),
        'T03': ('#3468cc', '#1a2f78', '#4c8df0'), 'T20': ('#d2821a', '#6e3b12', '#f5a524')}
W, H = 520, 240
yy, xx = np.mgrid[0:H, 0:W]
th = BAYER[yy % 4, xx % 4]
low = yy / H * .9 - .15 > th
for who, (c, dk, hi) in TEAM.items():
    face = np.where(low[..., None], rgb(c), rgb(hi))
    alpha = 70 + 110 * np.clip((xx / W - .5) * 1.6, 0, 1)
    out = np.dstack([np.broadcast_to(rgb(dk), (H, W, 3)), alpha])
    solid = 1 - (xx / W - .44) / .42 > th
    out[solid, :3] = face[solid]
    out[solid, 3] = 255
    out[(xx > 250) & ((34 - yy) / 20 > th)] = [26, 15, 62, 255]
    save(f'px-tint-{who}', out)
    save(f'px-fill-{who}', face[:, :8])


def tan(im):
    """태건 SD 얼굴: 도장의 주황 피부를 LINK 사진의 구릿빛으로. 머리(위 80줄) · 눈 · 선은 그대로."""
    a = np.array(im, float)
    r, g, b = a[..., 0].copy(), a[..., 1].copy(), a[..., 2].copy()
    w = np.clip(((r - b) / 255 - .22) / .3, 0, 1)
    w = w * w * (3 - 2 * w)
    w[:80] = 0
    a[..., 0], a[..., 1], a[..., 2] = r * (1 - .07 * w), g + (r - g) * .36 * w, b + (r - b) * .46 * w
    return Image.fromarray(np.clip(a, 0, 255).round().astype(np.uint8), 'RGBA')


if len(sys.argv) > 1:
    for who, url in json.loads(pathlib.Path(sys.argv[1]).read_text()).items():
        im = Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGBA')
        im = im.resize((168, 168), Image.LANCZOS)
        (tan(im) if who == 'T02' else im).save(OUT / f'px-face-{who}.webp', quality=92, method=6)
