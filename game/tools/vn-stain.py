#!/usr/bin/env python3
"""VN 대사 자리의 색 번짐(DEC-270) 그림 다섯 장을 만든다: public/ui/vn-stain-{T01,T02,T03,T20,other}.webp
왼쪽 아래 구석에서 물감처럼 번지는 투명 그림(520×240 = 1040×480 화면, 2px이 한 칸).
numpy · Pillow가 필요하다. 색이나 모양을 바꾼 뒤 `python3 game/tools/vn-stain.py`로 다시 만든다."""
from pathlib import Path
import numpy as np
from PIL import Image

W, H = 520, 240
OUT = Path(__file__).resolve().parent.parent / 'public' / 'ui'
NIGHT = '#0b0718'  # 아래 어둠과 같은 색. 번짐은 이 바탕 위에서 시안과 같게 보이도록 계산한다
# 중심색 · 깊은 색 · 가장자리의 두 번째 색 · 세기
PAL = {
    'T01': ('#7a52e0', '#2c1668', '#d05ab4', 1.0),
    'T02': ('#23854b', '#0c3a2c', '#1c7fa0', 1.0),
    'T03': ('#3b78e6', '#14286e', '#6a5be0', 1.0),
    'T20': ('#f0922a', '#6a2a1c', '#e0506a', 1.0),
    'other': ('#8d7bc0', '#2a2148', '#a88bd6', 0.7),
}

hexc = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
srgb = lambda l: np.where(l <= .0031308, l * 12.92, 1.055 * np.clip(l, 0, 1) ** (1 / 2.4) - .055)


def ss(t):
    t = np.clip(t, 0, 1)
    return t * t * t * (t * (t * 6 - 15) + 10)


def stain(key):
    md, lo, sd, power = PAL[key]
    y, x = np.mgrid[0:H, 0:W].astype(np.float32) + .5
    r = np.hypot(x / 310, (H - y) / 132)
    wob = .05 * np.sin(x / 41 + y / 23) + .035 * np.sin(x / 17 - y / 29)
    m = ss(1.12 - r + wob)
    # 밤 → 깊은 색 → 중심색 → 밝은 쪽. 시안처럼 감마 2.2에서 섞는다
    night = lin(hexc(NIGHT))
    cols = [night, lin(hexc(lo)) * .75, lin(hexc(lo)) * .4 + lin(hexc(md)) * .5, lin(hexc(md)) * .84]
    stops = np.stack([c ** (1 / 2.2) for c in cols])
    v = np.clip(m, 0, 1) * 3
    i = np.minimum(v.astype(int), 2)
    f = (v - i)[..., None]
    color = (stops[i] * (1 - f) + stops[i + 1] * f) ** 2.2
    a = (np.clip(m * 1.9, 0, .94) * power)[..., None]
    res = night * (1 - a) + color * a
    edge = (ss(1.0 - np.abs(r - .78 + wob) / .36) * .1 * power * ss((y - 96) / 60))[..., None]
    res = res + (1 - res) * lin(hexc(sd)) * edge
    # 글자 대비 4.5:1: 밝은 색(특히 호박색 · 파랑)은 밝기만 눌러 줌. 조작 줄 자리는 조금 더
    cap = .12 - .025 * ss((y - 192) / 28)
    lum = res @ np.array([.2126, .7152, .0722], np.float32)
    knee = cap * .7
    soft = np.where(lum > knee, knee + (cap - knee) * np.tanh((lum - knee) / (cap - knee)), lum)
    res = res * (soft / np.maximum(lum, 1e-6))[..., None]
    # 화면에서는 sRGB로 겹치므로, 밤색 위에서 같은 색이 나오는 색 + 투명도로 바꾼다
    base, out = hexc(NIGHT), srgb(res)
    need = np.max((out - base) / (1 - base), axis=-1)
    alpha = np.clip(np.maximum(a[..., 0] ** (1 / 1.8), need), 0, 1)
    rgb = base + (out - base) / np.maximum(alpha, 1e-4)[..., None]
    alpha[alpha < 1 / 255] = 0
    # 띠가 보이지 않게 아주 옅은 잡음
    rng = np.random.default_rng(1)
    noise = (rng.random((H, W)) - rng.random((H, W)))[..., None] / 255
    rgba = np.dstack([np.clip(rgb + noise, 0, 1), alpha])
    return Image.fromarray(np.round(rgba * 255).astype(np.uint8), 'RGBA')


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for key in PAL:
        path = OUT / f'vn-stain-{key}.webp'
        stain(key).save(path, 'WEBP', quality=82, alpha_quality=92, method=6)
        print(path.name, path.stat().st_size)
