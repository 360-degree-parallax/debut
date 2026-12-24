"""HOME · TEAM 픽셀 그림 만들기(DEC-259). 점 하나 = 2px, 4×4 Bayer.

  python3 tools/px-ui.py              # public/ui/px-sky-*.webp · px-orb-* · px-tint-* · px-fill-*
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


# 하늘: day-arc.css의 가로 그러데이션을 색 사이마다 점 섞기로
SKY = {
    'dawn': [(0, '#ff9d7c'), (.2, '#e8789a'), (.46, '#8f58c0'), (.74, '#4a3596'), (1, '#2a1c60')],
    'morn': [(0, '#e58a9a'), (.22, '#f2b48c'), (.5, '#c79ae0'), (.74, '#8f78dc'), (1, '#6a56b8')],
    'noon': [(0, '#d9869c'), (.34, '#f4c49a'), (.54, '#e8b6d0'), (.78, '#a88ce6'), (1, '#7a64cc')],
    'dusk': [(0, '#3a2a80'), (.34, '#5a3d9c'), (.66, '#b4629c'), (.9, '#f09a86'), (1, '#f09a86')],
    'night': [(0, '#1a1240'), (.4, '#2a1c60'), (.8, '#3d2a80'), (1, '#5a3d9c')],
}
W, H = 520, 243
yy, xx = np.mgrid[0:H, 0:W]
th = BAYER[yy % 4, xx % 4]
for name, stops in SKY.items():
    pos = [p for p, _ in stops]
    col = np.stack([rgb(c) for _, c in stops])
    x = xx / (W - 1)
    a = np.stack([np.interp(x, pos, col[:, i]) for i in range(3)], -1)
    # 위쪽 어둠(글 자리) 43.6%
    top = np.clip(1 - (yy / H) / .436, 0, 1)[..., None] * .4
    a = a * (1 - top) + rgb('#120c24') * top
    # 색을 8단계씩 끊고 문턱값으로 섞음
    a = np.clip(np.floor(a / 14 + th[..., None]) * 14, 0, 255)
    save(f'px-sky-{name}', a)


# 해 · 달: 가운데 흰 원 + 색 테 + 점으로 흩어지는 빛
def orb(name, mid, edge, halo):
    a = np.zeros((48, 48, 4))
    for y in range(48):
        for x in range(48):
            d = np.hypot(x - 23.5, y - 23.5)
            if d < 11:
                a[y, x] = [*rgb(mid), 255]
            elif d < 17:
                a[y, x] = [*(rgb(edge) if d >= 14 else (rgb(mid) + rgb(edge)) / 2), 255]
            elif (1 - (d - 17) / 8) * .75 > BAYER[y % 4, x % 4]:
                a[y, x] = [*rgb(halo), 190]
    save(name, a)


orb('px-orb-day', '#ffffff', '#ffd9a0', '#ffd9a0')
orb('px-orb-dawn', '#ffffff', '#ffb38a', '#ffb38a')
orb('px-orb-moon', '#ffffff', '#dbd0ff', '#c9b6ff')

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

if len(sys.argv) > 1:
    for who, url in json.loads(pathlib.Path(sys.argv[1]).read_text()).items():
        im = Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGBA')
        im.resize((168, 168), Image.LANCZOS).save(OUT / f'px-face-{who}.webp', quality=92, method=6)
