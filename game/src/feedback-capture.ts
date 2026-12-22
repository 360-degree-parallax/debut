import { toCanvas } from 'html-to-image';

const prefix = 'data:image/webp;base64,';
export async function captureGame(png=false): Promise<string> {
  const root = document.getElementById('app');
  if (!root || document.querySelector('input[type=password], [data-no-capture]')) return '';
  const width = window.innerWidth, height = window.innerHeight;
  const canvas = await toCanvas(root, {
    width, height, pixelRatio: Math.min(1.5, 1440 / Math.max(width, height)),
    skipFonts: true, backgroundColor: '#191625',
    filter: node => !(node instanceof Element && node.matches(
      '.feedback-sheet,.feedback-rail,input,textarea,iframe,video,[contenteditable],[data-private]'
    )),
  });
  if(png)return canvas.toDataURL('image/png');
  for (const quality of [.82, .62, .42]) {
    const url = canvas.toDataURL('image/webp', quality);
    if (url.startsWith(prefix) && url.length <= prefix.length + 262144) return url;
  }
  return '';
}
