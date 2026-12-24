// 멤버 상반신 · 얼굴을 고르는 한 곳(DEC-253, data/member-art.json). 화면은 지금처럼 옛 경로를 만들고, 그릴 때만 여기를 거침.
// 쓰는 법: <img {...memberImg(portraitUrl(bustArt(id)), 'chest')}/> · style={{ ...원래 값, ...memberBg(path, 'face') }}
// 스위치가 꺼져 있으면 넘긴 값 그대로. 켜지면 public/roster/pixel/member/의 새 그림만 씀(옛 그림으로 돌아가지 않음).
// 자르는 모양은 data의 cuts(얼굴 높이 기준). 반신 파일 하나를 같이 쓰고 background 크기 · 위치만 다름.
import data from '../../data/member-art.json';
import { hasArt } from '../art';

export type CutName = 'face' | 'talk' | 'chest' | 'arms' | 'half' | 'cloth';
export type MemberOutfit = 'base' | 'practice' | 'home';
export interface MemberRef { id: string; outfit: MemberOutfit; slot: string; portrait: boolean; match: string }
export interface Geom { w: number; h: number; top: number; chin: number; cx: number }
export type MemberStyle = Record<string, string | number>;

const CODE: Record<string, string> = { sj: 'T01', tg: 'T02', dh: 'T03', jh: 'T20' };
const SLOTS = data.slots as unknown as Record<string, { fallback?: string[] }>;
export const CUTS = data.cuts as unknown as Record<CutName, { top: number; h: number }>;
/** 동그라미 · 작은 칸에 옛 그림용으로 잡아 둔 어긋남(left · width 등)을 지우고 칸을 꽉 채움. */
export const FILL: MemberStyle = { left: 0, top: 0, width: '100%', height: '100%', margin: 0 };
/** 그림 자리를 지키는 투명 그림(옛 상반신과 같은 정사각 627). 실제 그림은 배경으로 그림. */
export const BLANK = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22627%22 height=%22627%22/%3E';

let forced: boolean | null = null;
/** 시험용: 스위치를 덮어씀(null = data 값). */
export const forceMemberArt = (v: boolean | null): void => { forced = v; };
export const memberArtOn = (): boolean => forced ?? (data.on as boolean);

const RULES: [RegExp, (m: RegExpExecArray) => Omit<MemberRef, 'match'>][] = [
  [/roster\/pixel\/vn-v21\/(sj|tg|dh|jh)-([A-C]\d)\.webp/, (m) => ({ id: CODE[m[1]!]!, outfit: 'base', slot: m[2]!, portrait: false })],
  [/roster\/pixel\/vn-wear\/(T01|T02|T03|T20)-(practice|home)-([A-C]\d)\.webp/, (m) => ({ id: m[1]!, outfit: m[2] as MemberOutfit, slot: m[3]!, portrait: false })],
  [/roster\/pixel\/vn-1221\/(T01|T02|T03|T20)\.png/, (m) => ({ id: m[1]!, outfit: 'base', slot: 'A0', portrait: false })],
  [/roster\/pixel\/portrait\/(T01|T02|T03|T20)(?:\.sm)?\.webp/, (m) => ({ id: m[1]!, outfit: 'base', slot: 'A0', portrait: true })],
  // portraitUrl을 이미 거친 새 경로도 다시 읽어야 자르는 모양이 붙음
  [/roster\/pixel\/member\/(T01|T02|T03|T20)-(base|practice|home)-([A-C]\d)(\.face)?\.webp/, (m) => ({ id: m[1]!, outfit: m[2] as MemberOutfit, slot: m[3]!, portrait: !!m[4] })],
];
/** 경로(또는 주소) 속의 첫 팀 그림. 대표 · 다른 사람 · 장면 그림은 null. */
export function parseMember(src: string): MemberRef | null {
  for (const [re, make] of RULES) {
    const m = re.exec(src);
    if (m) return { ...make(m), match: m[0] };
  }
  return null;
}

export const halfFile = (id: string, outfit: string, slot: string): string => `roster/pixel/member/${id}-${outfit}-${slot}.webp`;
export const faceFile = (id: string, outfit: string, slot: string): string => `roster/pixel/member/${id}-${outfit}-${slot}.face.webp`;

/** 쓸 새 그림: 같은 옷(그 표정 → 대신 표정 → A0) → 처음 옷(그 표정 → 대신 표정 → A0). 하나도 없어도 옛 그림은 안 씀. */
export function pickMember(ref: MemberRef, has: (p: string) => boolean = hasArt): { outfit: MemberOutfit; slot: string } {
  const slots = [...new Set([ref.slot, ...(SLOTS[ref.slot]?.fallback ?? []), 'A0'])];
  for (const outfit of [...new Set<MemberOutfit>([ref.outfit, 'base'])])
    for (const slot of slots) if (has(halfFile(ref.id, outfit, slot))) return { outfit, slot };
  return { outfit: 'base', slot: 'A0' };
}

/** 꺼짐 · 멤버 아님 = 그대로. 켜짐 = 새 반신(face면 작은 얼굴 파일) 경로. 주소 앞부분은 지킴. */
export function memberPath(src: string, face = false, has: (p: string) => boolean = hasArt): string {
  const ref = memberArtOn() ? parseMember(src) : null;
  if (!ref) return src;
  const got = pickMember(ref, has);
  return src.replace(ref.match, (face ? faceFile : halfFile)(ref.id, got.outfit, got.slot));
}
/** portraitUrl의 마지막 그물: 작은 얼굴 칸(portrait/)은 얼굴 파일, 놓친 상반신은 반신 전체. */
export const memberSwap = (p: string): string => (memberArtOn() ? memberPath(p, parseMember(p)?.portrait ?? false) : p);

/** art/link-live/T0x(TEAM · LINK의 멤버 그림)를 새 세트의 기본으로. 사진 · 장면으로 쓰는 곳은 이 함수를 거치지 않음. */
export function asMember(path: string): string {
  const m = memberArtOn() ? /art\/link-live\/(T01|T02|T03|T20)\.webp/.exec(path) : null;
  return m ? `roster/pixel/vn-1221/${m[1]}.png` : path;
}

export const geomOf = (id: string, outfit: string, slot: string): Geom =>
  (data.overrides as unknown as Record<string, Geom>)[`${id}-${outfit}-${slot}`] ?? (data.members as unknown as Record<string, Geom>)[id]!;

/** 반신 파일을 cut만큼 보이게 하는 background 값. 높이 기준이라 칸의 가로가 얼마든 늘어나지 않음. aspect(가로÷세로)를 알면 얼굴을 정확히 가운데. */
export function cutBox(g: Geom, cut: CutName, aspect?: number): { size: number; x: number; y: number } {
  const c = CUTS[cut], face = g.chin - g.top, top = g.top + c.top * face;
  let h = c.h * face;
  if (Math.abs(g.h - h) < 1) h += 1;
  const w = aspect ? h * aspect : 0;
  const x = aspect && Math.abs(g.w - w) >= 1 ? ((g.cx - w / 2) / (g.w - w)) * 100 : 50;
  const n = (v: number) => Math.round(v * 100) / 100;
  return { size: n((g.h / h) * 100), x: n(x), y: n((top / (g.h - h)) * 100) };
}

function look(ref: MemberRef, src: string, cut: CutName, aspect?: number): MemberStyle {
  const got = pickMember(ref), b = cutBox(geomOf(ref.id, got.outfit, got.slot), cut, aspect);
  return {
    backgroundImage: `url("${src.replace(ref.match, halfFile(ref.id, got.outfit, got.slot))}")`,
    backgroundSize: `auto ${b.size}%`, backgroundPosition: `${b.x}% ${b.y}%`, backgroundRepeat: 'no-repeat', imageRendering: 'auto',
  };
}

export interface LookOpts { /** 칸의 가로÷세로를 알 때 */ aspect?: number; /** 켜졌을 때만 더하는 style */ style?: MemberStyle }

/** <img>용. 꺼짐 = { src } 그대로(style 없음). */
export function memberImg(src: string, cut: CutName, o: LookOpts = {}): { src: string; style?: MemberStyle } {
  const ref = memberArtOn() ? parseMember(src) : null;
  if (!ref) return { src };
  if (cut === 'face') return { src: memberPath(src, true), style: { imageRendering: 'auto', ...o.style } };
  return { src: BLANK, style: { ...look(ref, src, cut, o.aspect ?? 1), ...o.style } };
}

/** background-image를 쓰는 칸. 꺼짐 = {}(원래 style 그대로). path는 옛 경로나 주소. */
export function memberBg(path: string, cut: CutName, o: LookOpts = {}): MemberStyle {
  const ref = memberArtOn() ? parseMember(path) : null;
  if (!ref) return {};
  const src = /^(https?:|data:|blob:|\.?\/)/.test(path) ? path : `${import.meta.env.BASE_URL}${path}`;
  if (cut !== 'face') return { ...look(ref, src, cut, o.aspect), ...o.style };
  return { backgroundImage: `url("${memberPath(src, true)}")`, backgroundSize: 'cover', backgroundPosition: '50% 50%', imageRendering: 'auto', ...o.style };
}
