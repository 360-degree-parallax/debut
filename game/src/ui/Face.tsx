// 얼굴 그리기(DEC-100 P0-1). 얼굴 값은 core/face.ts faceSpec(id)만 씀 — 모든 화면에서 같은 사람 = 같은 얼굴.
// 그림(portrait)이 있으면 <img>, 없거나 못 불러오면 도트 얼굴.
import { useState } from 'preact/hooks';
import './roster-pixel.css';
import { faceSpec, type FaceMood, type FaceSpec, type FaceView } from '../core/face';

/** 그림 경로: 주소 · 절대 경로는 그대로, 나머지는 사이트 기준(vite base, public/ 아래). */
export const portraitUrl = (p: string): string => (/^(https?:|data:|blob:|\/)/.test(p) ? p : `${import.meta.env.BASE_URL}${p}`);

/** 도트 얼굴(임시, 가안). */
export function DotFace({ face, size = 36 }: { face: FaceView; size?: number }) {
  return (
    <svg class="dotface" width={size} height={size} viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">
      {face.rows.flatMap((row, y) => [...row].map((ch, x) => (ch === '0' ? null : <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={face.colors[Number(ch)]} />)))}
    </svg>
  );
}

/** 얼굴 하나: 그림이 있으면 그림(오류면 도트로), 없으면 도트. */
export function Face({ face, size = 36 }: { face: FaceSpec; size?: number }) {
  const [broken, setBroken] = useState<string | null>(null);
  if (face.portrait && broken !== face.portrait) {
    const src = face.portrait;
    return <img class="dotface portrait" src={portraitUrl(src)} width={size} height={size} alt="" aria-hidden="true" loading="lazy" onError={() => setBroken(src)} />;
  }
  return <DotFace face={face} size={size} />;
}

/** 멤버 id로 얼굴. 화면은 되도록 이것을 씀. */
export function MemberFace({ id, size = 36, mood }: { id: string; size?: number; mood?: FaceMood | string }) {
  return <Face face={faceSpec(id, mood)} size={size} />;
}
