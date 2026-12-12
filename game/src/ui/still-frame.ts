// 움직임 줄이기용 정지 그림. 움직이는 WebP는 멈출 수 없으므로 첫 칸만 뽑아 일반 그림 주소로 만듦. 화면 코드(src/ui) — 브라우저 API 사용.
// 차례: ⓪ 같은 사람의 still 폴더(cutout-web)에 같은 이름 파일이 있으면 그것 → ① 목록에 `*.still.webp`(정지 사본)가 있으면 그것 → ② ImageDecoder로 0번 칸 → ③ 이미지를 막 불러온 순간 canvas에 그림(첫 칸). 주소별로 한 번만 풀고 캐시.
import { hasArt } from '../art';
import { portraitUrl } from './Face';
import { ALIAS_CFG, type AliasCfg } from './illust';

type Has = (p: string) => boolean;
/** 정지 그림 경로: ① 움직이는 폴더(motion)를 정지 폴더(still)로 바꾼 같은 이름(`.../idle-web/a.webp` → `.../cutout-web/a.webp`) ② 정지 사본(`x.webp` → `x.still.webp`). 목록에 없으면 null. */
export function stillSibling(path: string, has: Has = hasArt, cfg: AliasCfg = ALIAS_CFG): string | null {
  if (!/\.webp$/i.test(path) || /\.still\.webp$/i.test(path)) return null;
  if (cfg.still && cfg.motion === cfg.still && path.includes(`/${cfg.still}/`) && has(path)) return path; // 움직이는 폴더 없이 정지 그림만 쓸 때(2026-12-12): 그 그림이 곧 정지 그림
  if (cfg.still && cfg.motion !== cfg.still) {
    const seg = `/${cfg.motion}/`;
    const i = path.lastIndexOf(seg);
    if (i >= 0) {
      const q = `${path.slice(0, i)}/${cfg.still}/${path.slice(i + seg.length)}`;
      if (has(q)) return q;
    }
  }
  const p = path.replace(/\.webp$/i, '.still.webp');
  return has(p) ? p : null;
}

/** 주소 → 결과 약속 캐시(실패 null도 기억해 다시 풀지 않음). 시험에서 쓰도록 만드는 함수로 분리. */
export function onceCache<T>(make: (k: string) => Promise<T>) {
  const m = new Map<string, Promise<T>>();
  return { get: (k: string): Promise<T> => { let p = m.get(k); if (!p) { p = make(k); m.set(k, p); } return p; }, size: () => m.size };
}

const toUrl = (c: HTMLCanvasElement): Promise<string | null> => new Promise((res) => c.toBlob((b) => res(b ? URL.createObjectURL(b) : null), 'image/png'));

async function viaDecoder(url: string): Promise<string | null> {
  const W = window as unknown as { ImageDecoder?: any };
  if (!W.ImageDecoder || !(await W.ImageDecoder.isTypeSupported('image/webp'))) return null;
  const data = await (await fetch(url)).blob();
  const dec = new W.ImageDecoder({ data: data.stream(), type: 'image/webp' });
  try {
    const { image } = await dec.decode({ frameIndex: 0 });
    const c = document.createElement('canvas');
    c.width = image.displayWidth; c.height = image.displayHeight;
    c.getContext('2d')!.drawImage(image, 0, 0);
    image.close();
    return await toUrl(c);
  } finally { dec.close?.(); }
}
async function viaImage(url: string): Promise<string | null> {
  const im = new Image();
  im.src = url;
  await im.decode();
  const c = document.createElement('canvas');
  c.width = im.naturalWidth; c.height = im.naturalHeight;
  c.getContext('2d')!.drawImage(im, 0, 0);
  return toUrl(c);
}
const cache = onceCache<string | null>(async (path) => {
  const still = stillSibling(path);
  if (still) return portraitUrl(still);
  const url = portraitUrl(path);
  try { const r = await viaDecoder(url); if (r) return r; } catch { /* 다음 방법 */ }
  try { return await viaImage(url); } catch { return null; }
});
/** 첫 칸 정지 그림 주소(풀지 못하면 null → 도트 얼굴로). */
export const stillUrl = (path: string): Promise<string | null> => cache.get(path);
