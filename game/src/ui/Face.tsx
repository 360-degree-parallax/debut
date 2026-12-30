import { locationArt } from './backgrounds';
// 얼굴 그리기(DEC-100 P0-1). 얼굴 값은 core/face.ts faceSpec(id)만 씀 — 모든 화면에서 같은 사람 = 같은 얼굴.
// 그림(portrait)이 있으면 <img>, 없거나 못 불러오면 도트 얼굴.
import { useEffect, useState } from 'preact/hooks';
import './roster-pixel.css';
import { artFor } from './art-size';
import { memberPath, memberSwap, useMemberScreen } from './member-art';
import { hasArt } from '../art';
import { memberColor } from './vn-logic';
import { faceSpec, type FaceMood, type FaceSpec, type FaceView } from '../core/face';

/** 그림 경로: 주소 · 절대 경로는 그대로, 나머지는 사이트 기준(vite base, public/ 아래). 좁은 화면에서는 작은 판(`.sm.webp`)이 있으면 그것(art-size.ts). frac = 그림이 화면 너비에서 차지하는 최대 비율(모르면 1). */
export const portraitUrl = (p: string, frac = 1): string => (/^(https?:|data:|blob:|\/)/.test(p) ? p : `${import.meta.env.BASE_URL}${artFor(memberSwap(locationArt(p)), frac)}`);

/** CSS 변수('--…')에 넣는 그림 주소. 빌드에서는 변수 속 상대 url()이 CSS 파일(assets/) 기준으로 풀려 404 → 문서 기준 절대 주소. */
export const cssUrl = (p: string): string => 'url("' + new URL(portraitUrl(p), typeof document === 'undefined' ? 'http://localhost/' : document.baseURI).href + '")';

/** 도트 얼굴(임시, 가안). */
export function DotFace({ face, size = 36 }: { face: FaceView; size?: number }) {
  return (
    <svg class="dotface" width={size} height={size} viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">
      {face.rows.flatMap((row, y) => [...row].map((ch, x) => (ch === '0' ? null : <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={face.colors[Number(ch)]} />)))}
    </svg>
  );
}

/** 얼굴 하나: 그림이 있으면 그림(오류면 도트로), 없으면 도트. */
export function Face({ face, size = 36, tone }: { face: FaceSpec; size?: number; /** 얼굴 뒤 바탕색(멤버 색) */ tone?: string }) {
  const [broken, setBroken] = useState<string | null>(null);
  const screen = useMemberScreen();
  // 표정 그림이 바뀔 때 깜빡임 없게: 새 그림을 미리 받은 뒤에 바꿈(그동안 앞 그림 유지, 칸 크기는 그대로).
  const want = face.portrait;
  const [shown, setShown] = useState<string | null>(want);
  useEffect(() => {
    if (want === shown) return;
    if (!want) { setShown(null); return; }
    let live = true;
    const im = new Image();
    im.onload = im.onerror = () => { if (live) setShown(want); };
    im.src = portraitUrl(want);
    return () => { live = false; };
  }, [want, shown]);
  const src = shown && want ? shown : want;
  if (src && broken !== src) {
    return <img class="dotface portrait" src={portraitUrl(memberPath(src, true, hasArt, screen))} width={size} height={size} style={tone ? { '--face-backdrop': `linear-gradient(180deg, color-mix(in srgb, ${tone} 62%, white), ${tone})` } as never : undefined} alt="" aria-hidden="true" loading="lazy" onError={() => setBroken(src)} />;
  }
  return <DotFace face={face} size={size} />;
}

/** 통화가 걸려 올 때 앞으로 쓸 표정 그림을 미리 받아 둠(받은 뒤 바뀔 때 깜빡임 없게). 화면에는 아무것도 안 그림. */
export function PreloadArt({ src }: { src: string | null }) {
  useEffect(() => { if (src) new Image().src = portraitUrl(src); }, [src]);
  return null;
}

/** 멤버 id로 얼굴. 화면은 되도록 이것을 씀. */
export function MemberFace({ id, size = 36, mood }: { id: string; size?: number; mood?: FaceMood | string }) {
  return <Face face={faceSpec(id, mood)} size={size} tone={memberColor(id)?.bg} />;
}
