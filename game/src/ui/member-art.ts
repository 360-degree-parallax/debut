// 멤버 상반신 · 얼굴을 고르는 한 곳(DEC-253, data/member-art.json). 화면은 지금처럼 옛 경로를 만들고, 그릴 때만 여기를 거침.
// 쓰는 법: <img {...memberImg(portraitUrl(bustArt(id)), 'chest')}/> · style={{ ...원래 값, ...memberBg(path, 'face') }}
// 처음 옷은 화면과 상관없이 늘 새 그림(옛 표정 그림은 지움). 없는 표정은 대신 표정 → A0.
// 갈아입은 옷은 스위치가 꺼져 있으면 넘긴 값 그대로. 켜지면 public/roster/pixel/member/의 새 그림만 씀(옛 그림으로 돌아가지 않음).
// 화면별 먼저 켜기(DEC-266): data의 screens에 적은 화면(home · team · week)은 on이 꺼져 있어도 새 그림이 있는 옷만 바꿈.
// 화면 쪽은 { screen }을 넘기거나 <MemberScreen.Provider>로 감쌈(작은 얼굴 Face · FaceCrop이 읽음).
// 자르는 모양은 data의 cuts(얼굴 높이 기준). 반신 파일 하나를 같이 쓰고 background 크기 · 위치만 다름.
import { createContext } from 'preact';
import { useContext } from 'preact/hooks';
import data from '../../data/member-art.json';
import { hasArt } from '../art';

export type CutName = 'face' | 'talk' | 'chest' | 'arms' | 'half' | 'cloth' | 'big' | 'close';
export type MemberOutfit = 'base' | 'practice' | 'home';
export interface MemberRef { id: string; outfit: MemberOutfit; slot: string; portrait: boolean; match: string; /** 이미 새 폴더의 경로 */ fresh?: boolean }
export interface Geom { w: number; h: number; top: number; chin: number; cx: number }
export type MemberStyle = Record<string, string | number>;
/** 새 그림을 먼저 켤 수 있는 화면. 나머지 화면은 on을 켤 때 함께 바뀜. */
export type ArtScreen = 'home' | 'team' | 'week' | 'story' | 'link';
/** 새 파일이 없는 표정 · 옷은 새 A0로 떨어지는 화면(DEC-289). 한 장면에 옛 얼굴과 새 얼굴이 섞이지 않게. 새 파일이 들어오면 그 칸만 저절로 켜짐. */
const FALLS = new Set<ArtScreen>(['story']);
export const MemberScreen = createContext<ArtScreen | undefined>(undefined);
export const useMemberScreen = (): ArtScreen | undefined => useContext(MemberScreen);

const SLOTS = data.slots as unknown as Record<string, { fallback?: string[] }>;
export const CUTS = data.cuts as unknown as Record<CutName, { top: number; h: number }>;
/** 동그라미 · 작은 칸에 옛 그림용으로 잡아 둔 어긋남(left · width 등)을 지우고 칸을 꽉 채움. */
export const FILL: MemberStyle = { left: 0, top: 0, width: '100%', height: '100%', margin: 0 };
/** 그림 자리를 지키는 투명 그림(옛 상반신과 같은 정사각 627). 실제 그림은 배경으로 그림. */
export const BLANK = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22627%22 height=%22627%22/%3E';

let forced: boolean | null = null;
/** 시험용: 스위치를 덮어씀(null = data 값). false면 화면별 목록도 끔. */
export const forceMemberArt = (v: boolean | null): void => { forced = v; };
/** 모든 화면에 켜짐(on) */
const everywhere = (): boolean => forced ?? (data.on as boolean);
/** 그 화면에서 새 그림을 쓰는가. 화면을 안 넘기면 전체 스위치만. */
export const memberArtOn = (screen?: ArtScreen): boolean =>
  everywhere() || (forced === null && !!screen && (data.screens as string[]).includes(screen));

/** 작은 얼굴 칸(portrait/ 또는 cut 'face')은 화면과 상관없이 새 얼굴(DEC-311). */
const smallOn = (ref: MemberRef, face: boolean): boolean => (ref.portrait || face) && (forced ?? (data.faces as boolean));

/** 처음 옷의 상반신은 옛 그림이 없으므로 늘 새 그림. */
const baseOn = (ref: MemberRef): boolean => ref.outfit === 'base' && !ref.portrait && (!!ref.fresh || forced !== false);

/** 그 화면에서 이 그림 대신 쓸 새 그림. 전체가 켜졌으면 늘 고르고, 화면만 켰으면 같은 옷의 새 파일이 있을 때만(없으면 지금 그림). 이야기 화면은 FALLS. */
function swapFor(ref: MemberRef, screen: ArtScreen | undefined, has: (p: string) => boolean = hasArt, face = false): { outfit: MemberOutfit; slot: string } | null {
  if (!memberArtOn(screen) && !smallOn(ref, face) && !baseOn(ref)) return null;
  const got = pickMember(ref, has);
  const same = got.outfit === ref.outfit || (!!screen && FALLS.has(screen));
  return everywhere() || (same && has(halfFile(ref.id, got.outfit, got.slot))) ? got : null;
}

const RULES: [RegExp, (m: RegExpExecArray) => Omit<MemberRef, 'match'>][] = [
  [/roster\/pixel\/vn-wear\/(T01|T02|T03|T20)-(practice|home)-([A-C]\d)\.webp/, (m) => ({ id: m[1]!, outfit: m[2] as MemberOutfit, slot: m[3]!, portrait: false })],
  [/roster\/pixel\/vn-1221\/(T01|T02|T03|T20)\.png/, (m) => ({ id: m[1]!, outfit: 'base', slot: 'A0', portrait: false })],
  [/roster\/pixel\/portrait\/(T01|T02|T03|T20)(?:\.sm)?\.webp/, (m) => ({ id: m[1]!, outfit: 'base', slot: 'A0', portrait: true })],
  // portraitUrl을 이미 거친 새 경로도 다시 읽어야 자르는 모양이 붙음
  [/roster\/pixel\/member\/(T01|T02|T03|T20)-(base|practice|home)-([A-C]\d)(\.face)?\.webp/, (m) => ({ id: m[1]!, outfit: m[2] as MemberOutfit, slot: m[3]!, portrait: !!m[4], fresh: true })],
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

/** 처음 옷의 그 표정(없으면 대신 표정 → A0). 새 표정 파일이 들어오면 그 표정만 저절로 켜짐. */
export const baseArt = (id: string, slot = 'A0', has: (p: string) => boolean = hasArt): string =>
  halfFile(id, 'base', pickMember({ id, outfit: 'base', slot, portrait: false, match: '' }, has).slot);

/** 꺼짐 · 멤버 아님 = 그대로. 켜짐 = 새 반신(face면 작은 얼굴 파일) 경로. 주소 앞부분은 지킴. */
export function memberPath(src: string, face = false, has: (p: string) => boolean = hasArt, screen?: ArtScreen): string {
  const ref = parseMember(src);
  const got = ref && swapFor(ref, screen, has, face);
  return ref && got ? src.replace(ref.match, (face ? faceFile : halfFile)(ref.id, got.outfit, got.slot)) : src;
}
/** portraitUrl의 마지막 그물: 작은 얼굴 칸(portrait/)은 얼굴 파일, 놓친 상반신은 반신 전체. */
export const memberSwap = (p: string): string => memberPath(p, parseMember(p)?.portrait ?? false);

/** art/link-live/T0x(TEAM · LINK의 멤버 그림)를 새 세트의 기본으로. 사진 · 장면으로 쓰는 곳은 이 함수를 거치지 않음. */
export function asMember(path: string, screen?: ArtScreen): string {
  const m = /art\/link-live\/(T01|T02|T03|T20)\.webp/.exec(path);
  if (!m) return path;
  const logical = `roster/pixel/vn-1221/${m[1]}.png`;
  return memberArtOn(screen) && swapFor(parseMember(logical)!, screen) ? logical : path;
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

function look(ref: MemberRef, got: { outfit: MemberOutfit; slot: string }, src: string, cut: CutName, aspect?: number): MemberStyle {
  const b = cutBox(geomOf(ref.id, got.outfit, got.slot), cut, aspect);
  return {
    backgroundImage: `url("${src.replace(ref.match, halfFile(ref.id, got.outfit, got.slot))}")`,
    backgroundSize: `auto ${b.size}%`, backgroundPosition: `${b.x}% ${b.y}%`, backgroundRepeat: 'no-repeat', imageRendering: 'auto',
  };
}

export interface LookOpts { /** 칸의 가로÷세로를 알 때 */ aspect?: number; /** 켜졌을 때만 더하는 style */ style?: MemberStyle; screen?: ArtScreen }

/** <img>용. 꺼짐 = { src } 그대로(style 없음). */
export function memberImg(src: string, cut: CutName, o: LookOpts = {}): { src: string; style?: MemberStyle } {
  const ref = parseMember(src);
  const got = ref && swapFor(ref, o.screen, hasArt, cut === 'face');
  if (!ref || !got) return { src };
  if (cut === 'face') return { src: memberPath(src, true, hasArt, o.screen), style: { imageRendering: 'auto', ...o.style } };
  return { src: BLANK, style: { ...look(ref, got, src, cut, o.aspect ?? 1), ...o.style } };
}

/** background-image를 쓰는 칸. 꺼짐 = {}(원래 style 그대로). path는 옛 경로나 주소. */
export function memberBg(path: string, cut: CutName, o: LookOpts = {}): MemberStyle {
  const ref = parseMember(path);
  const got = ref && swapFor(ref, o.screen, hasArt, cut === 'face');
  if (!ref || !got) return {};
  const src = /^(https?:|data:|blob:|\.?\/)/.test(path) ? path : `${import.meta.env.BASE_URL}${path}`;
  if (cut !== 'face') return { ...look(ref, got, src, cut, o.aspect), ...o.style };
  return { backgroundImage: `url("${memberPath(src, true, hasArt, o.screen)}")`, backgroundSize: 'cover', backgroundPosition: '50% 50%', imageRendering: 'auto', ...o.style };
}

/** 사람을 따로 세우는 칸(HOME · 주간 일정)의 한 명: 그림 경로와 얼굴 자리. fresh = 새 그림. */
export interface Standing { id: string; src: string; g: Geom; fresh: boolean }
/** 그 화면에 새 그림이 있으면 새 그림, 없으면(다른 옷) 지금 그림. 첫 팀 상반신이 아니면 null. */
export function standing(path: string, screen: ArtScreen): Standing | null {
  const ref = parseMember(path);
  if (!ref || ref.portrait) return null;
  const got = swapFor(ref, screen);
  if (got) return { id: ref.id, src: halfFile(ref.id, got.outfit, got.slot), g: geomOf(ref.id, got.outfit, got.slot), fresh: true };
  const g = (data.old as unknown as Record<string, Geom>)[ref.id];
  return g ? { id: ref.id, src: path, g, fresh: false } : null;
}
