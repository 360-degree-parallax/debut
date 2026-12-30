import { background } from '../backgrounds';
// 콘서트 · 운동 대회(DEC-299)가 함께 쓰는 조각. 판 1040×480(stage.css): x · y · w = 시안 px.
import type { ComponentChildren, CSSProperties, JSX } from 'preact';
import { portraitUrl } from '../Face';
import { faceFile, halfFile } from '../member-art';
import { hasArt } from '../../art';
import { at, color, fs } from './BigStage';
import { bust } from './art';
import './stage.css';

export const STAGE = 'art/story/rival_debut.webp', TRACK = background('BG47-01');
/** 새 반신 그림(1024×1536)의 눈 사이 자리. 자를 때 기준. */
const EYE: Record<string, [number, number]> = { T01: [512, 318], T02: [540, 270], T03: [522, 312], T20: [476, 304] };
const half = (id: string) => { const p = halfFile(id, 'base', 'A0'); return portraitUrl(hasArt(p) ? p : bust(id)); };
export const faceSrc = (id: string) => { const p = faceFile(id, 'base', 'A0'); return portraitUrl(hasArt(p) ? p : bust(id)); };
export const dim = (n: number) => `linear-gradient(rgba(18,12,36,${n}),rgba(18,12,36,${n}))`;
export const tone = (id: string) => ({ '--c': color(id) }) as CSSProperties;

/** 눈 사이가 (cx, cy)에 오게 너비 w로 세운 멤버. 부모 자리 기준. */
export function Crop({ id, w, cx, cy, cls = '' }: { id: string; w: number; cx: number; cy: number; cls?: string }) {
  const [ex, ey] = EYE[id] ?? EYE.T01!;
  return <img class={'cc-crop ' + cls} src={half(id)} alt="" draggable={false} style={at(cx - (ex * w) / 1024, cy - (ey * w) / 1024, w)} />;
}

/** 픽셀 칸 게이지. v = 0~100. */
export function Cells({ v, n = 10, w, c }: { v: number; n?: number; w: number; c: string }) {
  const k = Math.round((Math.max(0, Math.min(100, v)) / 100) * n);
  return <span class="cc-cells" aria-hidden="true" style={{ width: `calc(var(--u) * ${w})`, '--c': c } as CSSProperties}>{Array.from({ length: n }, (_, i) => <i key={i} class={i < k ? 'on' : ''} />)}</span>;
}

type BProps = Omit<JSX.IntrinsicElements['button'], 'style' | 'size'> & { x: number; y: number; w: number; h?: number; kind?: 'main' | 'sub' | 'no' | 'opt'; size?: number; children: ComponentChildren };
export function B({ x, y, w, h = 44, kind = 'main', size = 18, class: cls, children, ...rest }: BProps) {
  return <button type="button" {...rest} class={`cc-b ${kind} ${cls ?? ''}`} style={{ ...at(x, y, w, h), fontSize: fs(size) }}>{children}</button>;
}

/** 글 한 덩이. */
export function X({ x, y, w, size = 18, align, cls = '', children }: { x: number; y: number; w?: number; size?: number; align?: 'center' | 'right'; cls?: string; children: ComponentChildren }) {
  return <p class={'cc-t ' + cls} style={{ ...at(x, y, w), fontSize: fs(size), textAlign: align }}>{children}</p>;
}

/** 아래 부드러운 멤버 색 빛(점 없음). */
export function Glow({ ids, o = 0.3, h = 180 }: { ids: string[]; o?: number; h?: number }) {
  const bg = ids.map((id, i) => `radial-gradient(30% 100% at ${((i + 0.5) / ids.length) * 100}% 100%,color-mix(in srgb,${color(id)} ${Math.round(o * 100)}%,transparent),transparent)`).join(',');
  return <i class="cc-glow" aria-hidden="true" style={{ height: `calc(var(--u) * ${h})`, backgroundImage: bg }} />;
}
