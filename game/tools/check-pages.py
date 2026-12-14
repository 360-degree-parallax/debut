"""Check the packaged or published game and decode opening images."""
import sys
import time
from io import BytesIO
from pathlib import Path
from urllib.request import urlopen
from urllib.parse import urljoin

from PIL import Image

images = [
    'scene/portrait/ilshin-stairs.webp',
    'scene/portrait/ilshin-stairs.sm.webp',
    'scene/portrait/ceo-office.webp',
    'scene/ceo-office.webp',
    'roster/pixel/npc-bust/ceo/neutral.webp',
    *[f'roster/pixel/member-bust/{member}/neutral.webp'
      for member in ('T01', 'T02', 'T03', 'T20')],
]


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
