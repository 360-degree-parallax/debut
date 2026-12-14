#!/usr/local/bin/python3
"""큰 그림의 작은 판(`이름.sm.webp`)을 만든다. 폰에서 받는 양을 줄이려는 것(화면 코드는 src/ui/art-size.ts가 고름).

  python3 tools/make-small-images.py          # 없거나 낡은 것만 다시 만듦
  python3 tools/make-small-images.py --force  # 모두 다시
  python3 tools/make-small-images.py --check  # 만들 것이 남았는지만 봄(있으면 1로 끝남)

대상 폴더: activity-cards · scene · scene/portrait · weekend · first-takes (public/ 기준, 하위 폴더 포함).
규칙: 너비 = 원본의 절반, 단 480보다 작게는 안 만듦. 원본이 640보다 좁거나(그 이상 줄이면 뭉개짐) 줄여도 20%도 안 줄면 만들지 않음.
도트 그림(roster/)과 작은 그림(studio/ 640x360 등)은 대상이 아님 — 또렷해야 하므로 그대로 둠.
원본을 바꿨으면 다시 돌려 .sm.webp를 함께 커밋한다.
"""
import sys
from pathlib import Path
from PIL import Image

PUB = Path(__file__).resolve().parent.parent / 'public'
DIRS = ['activity-cards', 'scene', 'weekend', 'first-takes']  # 하위 폴더(scene/portrait 등)까지
MIN_W, MIN_SRC, QUALITY = 480, 640, 82


def small_width(w: int) -> int | None:
    if w < MIN_SRC and w < MIN_W / 0.8:  # 480/0.8 = 600: 600 미만은 줄일 이득이 없음
        return None
    t = max(MIN_W, round(w / 2))
    return t if t <= w * 0.8 else None


def sm_path(p: Path) -> Path:
    return p.with_name(p.stem + '.sm.webp')


def main() -> int:
    force, check = '--force' in sys.argv, '--check' in sys.argv
    todo = made = 0
    saved = [0, 0]
    for d in DIRS:
        for p in sorted((PUB / d).rglob('*.webp')):
            if p.name.endswith('.sm.webp'):
                continue
            sm = sm_path(p)
            with Image.open(p) as im:
                w, h = im.size
                t = small_width(w)
                if t is None:
                    if sm.exists() and not check:
                        sm.unlink()
                    continue
                if sm.exists() and not force and sm.stat().st_mtime >= p.stat().st_mtime:
                    saved[0] += p.stat().st_size; saved[1] += sm.stat().st_size
                    continue
                todo += 1
                if check:
                    print('만들 것:', sm.relative_to(PUB))
                    continue
                th = max(1, round(h * t / w))
                out = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') and 'A' in im.getbands() else 'RGB').resize((t, th), Image.LANCZOS)
                out.save(sm, 'WEBP', quality=QUALITY, method=6)
            made += 1
            if sm.stat().st_size >= p.stat().st_size:  # 작아지지 않으면 쓰지 않음
                sm.unlink(); made -= 1
                continue
            saved[0] += p.stat().st_size; saved[1] += sm.stat().st_size
    if check:
        return 1 if todo else 0
    print(f'새로 만든 것 {made}장 · 원본 합 {saved[0]/1024:.0f} KB → 작은 판 합 {saved[1]/1024:.0f} KB')
    return 0


if __name__ == '__main__':
    sys.exit(main())
