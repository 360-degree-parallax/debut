"""Check the packaged or published game and decode opening images."""
import json
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path
from urllib.request import urlopen
from urllib.parse import urljoin

from PIL import Image

images = [
    'scene/portrait/ilshin-stairs.webp',
    'scene/portrait/ilshin-stairs.sm.webp',
    'scene/portrait/ceo-office.webp',
    'roster/pixel/npc/ceo.webp',
    *[f'roster/pixel/member/{member}-base-A0{kind}.webp'
      for member in ('T01', 'T02', 'T03', 'T20') for kind in ('', '.face')],
]


def check_app(root, html):
    def read(path):
        with urlopen(urljoin(root.rstrip('/') + '/', path), timeout=15) as response:
            return response.read()

    if not all(tag in html for tag in [b'href="./manifest.webmanifest"',
               b'href="./app-icons/debut-180.png"', b'name="apple-mobile-web-app-capable" content="yes"']):
        raise ValueError('Missing home screen links')
    manifest = json.loads(read('manifest.webmanifest'))
    title = '데뷔만 시키고 퇴사하겠습니다'
    if f'<title>{title}</title>'.encode() not in html or manifest.get('name') != title:
        raise ValueError('Game title mismatch')
    expected = dict(id='./', start_url='./', scope='./', display='standalone', orientation='landscape')
    if any(manifest.get(k) != v for k, v in expected.items()):
        raise ValueError('Invalid game launch settings')
    icons = {icon['sizes']: icon['src'] for icon in manifest['icons']}
    for size in [180, 192, 512]:
        path = f'app-icons/debut-{size}.png'
        if size != 180 and icons.get(f'{size}x{size}') != path:
            raise ValueError(f'Missing manifest icon {path}')
        with Image.open(BytesIO(read(path)), formats=['PNG']) as image:
            image.load()
            if image.size != (size, size):
                raise ValueError(f'Invalid icon dimensions {path}')
    if b'self.addEventListener' not in read('sw.js'):
        raise ValueError('Missing service worker')
    print('Checked standalone landscape launch, icons and service worker')


def check_scripts(root, html):
    """게임이 부르는 스크립트 · 스타일이 모두 있는지 따라가며 확인(하나라도 없으면 게임이 아예 안 열림)."""
    def read(path):
        with urlopen(urljoin(root.rstrip('/') + '/', path), timeout=15) as response:
            return path, response.read().decode('utf-8', 'ignore')

    seen = set(re.findall(r'\./(assets/[\w.-]+\.(?:js|css))', html.decode()))
    todo = set(seen)
    with ThreadPoolExecutor(8) as pool:
        while todo:
            found = set()
            for path, text in pool.map(read, sorted(todo)):
                if path.endswith('.js'):
                    found |= {'assets/' + name for name in re.findall(r'["\'`](?:\./|assets/)([\w.-]+-[\w-]{8}\.(?:js|css))["\'`]', text)}
            todo = found - seen
            seen |= todo
    print(f'Checked {len(seen)} scripts and styles')


def check(root):
    for path in ['', *images]:
        url = urljoin(root.rstrip('/') + '/', path or ('./' if root.startswith('http') else 'index.html'))
        print('Checking', url, flush=True)
        with urlopen(url, timeout=15) as response:
            data = response.read()
            if path and response.headers.get_content_type() != 'image/webp':
                raise ValueError(f'{url}: expected image/webp')
        if not path:
            if b'id="app"' not in data or b'./assets/index-' not in data:
                raise ValueError(f'{url}: missing game entry')
            check_app(root, data)
            check_scripts(root, data)
            continue
        with Image.open(BytesIO(data), formats=['WEBP']) as image:
            image.load()
            print(path, image.size)


if __name__ == '__main__':
    target = sys.argv[1]
    remote = target.startswith(('https://', 'http://'))
    if not remote:
        target = Path(target).resolve().as_uri()
    for attempt in range(6):
        try:
            check(target)
            break
        except (OSError, ValueError) as error:
            print(error, flush=True)
            if not remote or attempt == 5:
                raise
            time.sleep(10)
