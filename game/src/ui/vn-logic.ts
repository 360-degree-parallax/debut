// 비주얼 노벨 대화 화면(VnStage)의 순수 계산: 문장 나누기 · 타자 글자 수 · 말하는 사람 · 빛깔 · 그림 배율.
// 화면 · 브라우저 API 없음 — 시험(tests/vn.test.ts)이 직접 부른다.

import colorsJson from '../../data/member-colors.json';

export interface VnLine { who: string; name?: string; text: string; mood?: string }

/** 문장 끝(. ! ? … 뒤 공백 · 줄바꿈)에서 끊고, max줄을 넘으면 이웃 문장을 묶어 max줄로 맞춤. 빈 글은 []. */
export function splitSentences(text: string, max = 3): string[] {
  const parts = text.split(/\n+/).flatMap((p) => p.split(/(?<=[.!?…。]["'”’)」』]*)\s+/u)).map((p) => p.trim()).filter(Boolean);
  if (parts.length <= max) return parts;
  const size = Math.ceil(parts.length / max);
  const out: string[] = [];
  for (let i = 0; i < parts.length; i += size) out.push(parts.slice(i, i + size).join(' '));
  return out;
}

/** 타자 효과로 지금 보일 글자 수: 한 번에 한 글자, 전체를 넘지 않음. */
export const typeNext = (n: number, total: number): number => Math.min(total, n + 1);
/** 글을 n글자만 자르고 나머지를 돌려줌(나머지는 안 보이게 자리만 차지 — 줄 바꿈이 흔들리지 않음). */
export function typeSplit(chars: string[], n: number): [string, string] {
  const k = Math.max(0, Math.min(chars.length, n));
  return [chars.slice(0, k).join(''), chars.slice(k).join('')];
}

/** 지금 말하는 사람: idx까지 보인 줄 중 마지막 비(非)매니저 줄의 who(무대에 선 사람일 때만). 없으면 null. 매니저·해설 줄은 바꾸지 않음. */
export function activeSpeaker(lines: readonly VnLine[], idx: number, cast: readonly string[], me = 'manager'): string | null {
  for (let i = Math.min(idx, lines.length - 1); i >= 0; i--) {
    const w = lines[i]!.who;
    if (w === me || !w) continue;
    return cast.includes(w) ? w : null;
  }
  return null;
}

/** 이름표 빛깔 번호(0~3): 무대에 선 순서, 없으면 글자 합. 해설 · 매니저는 null(중립). */
export function toneOf(who: string, cast: readonly string[], me = 'manager'): number | null {
  if (!who || who === me) return null;
  const i = cast.indexOf(who);
  if (i >= 0) return i % 4;
  let h = 0;
  for (const c of who) h = (h + c.charCodeAt(0)) % 4;
  return h;
}

/** 글 한 번 탭에 보일 길이(글자 수). 글 상자는 1~2줄이라 이만큼씩 끊음 */
export const CHUNK_MAX = 40;

/** 한 문장이 max보다 길 때: 쉼표 · 줄표 · 접속에서, 없으면 max 근처 공백에서 끊음 */
function splitLong(s: string, max: number): string[] {
  if (s.length <= max) return [s];
  const cut = (() => {
    const lim = Math.min(s.length - 1, max);
    for (let i = lim; i > max * 0.4; i--) if (/[,，、—–]/.test(s[i - 1]!)) return i;
    for (let i = lim; i > max * 0.4; i--) if (s[i] === ' ') return i;
    return lim;
  })();
  return [s.slice(0, cut).trim(), ...splitLong(s.slice(cut).trim(), max)].filter(Boolean);
}
/** 한 줄 글을 탭 한 번 분량(≤max자)으로 나눔: 문장 끝에서 끊고, 짧은 이웃 문장은 max 안에서 묶고, 너무 긴 문장은 쉼표 · 길이로 끊음. */
export function chunkText(text: string, max = CHUNK_MAX): string[] {
  const sents = splitSentences(text, 99).flatMap((s) => splitLong(s, max));
  const out: string[] = [];
  for (const s of sents) {
    const last = out[out.length - 1];
    if (last !== undefined && last.length + 1 + s.length <= max) out[out.length - 1] = `${last} ${s}`;
    else out.push(s);
  }
  return out;
}

/** 글 상자 한 줄에 들어갈 글자 수(17px 글자 · 좌우 여백 · ▶ 칸 뺀 폭 기준)로 한 번 탭 분량(두 줄 − 여유)을 정함. 24~44자. */
export function chunkMax(vw: number): number {
  const textW = Math.min(vw, 960) - 32 - 32 - 52;
  const perLine = Math.floor(textW / 16.5);
  return Math.max(24, Math.min(44, perLine * 2 - 3));
}

/** 전신 도트 배율(정수 1~3): 화면 높이의 약 58%까지 키우되 ×3을 넘기지 않음(64px 도트를 더 키우면 뭉개짐), n명이 가로에 겹치지 않게(한 명 폭 ≈ 35px × 배율). */
export function spriteScale(vw: number, vh: number, n: number): number {
  const byH = Math.floor((0.58 * vh) / 64);
  const byW = Math.floor(vw / (Math.max(1, n) * 35));
  return Math.max(1, Math.min(3, byH, byW));
}

/** 이름표가 있을 때 줄 앞의 「이름:」과 바깥 「」를 뗌(이름이 두 번 나오지 않게). 짝이 안 맞는 괄호는 그대로. */
export function stripSpeaker(text: string, name?: string): string {
  let s = text.trim();
  if (name) {
    const m = s.match(new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*[:：]\\s*`));
    if (m) s = s.slice(m[0].length);
  }
  if (name && s.startsWith('「') && s.endsWith('」') && !s.slice(1, -1).match(/[「」]/)) s = s.slice(1, -1).trim();
  return s;
}

/** 다음 줄로 갈 때: 타자 중이면 그 줄을 끝까지, 아니면 다음 줄. last = 마지막 줄이면 그대로. */
export type VnStep = { idx: number; done: boolean };
export function tapStep(idx: number, last: number, typing: boolean): VnStep {
  if (typing) return { idx, done: true };
  if (idx < last) return { idx: idx + 1, done: false };
  return { idx, done: true };
}

// ── 멤버 컬러(DEC-121, 값은 data/member-colors.json 가안) ─────────────────────────────
export interface MemberColors { colors: Record<string, string>; neutral: string; fallback: string[] }
const COLORS = colorsJson as unknown as MemberColors;

const lin = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
/** #rrggbb → 상대 휘도(WCAG) */
export function luminance(hex: string): number {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return 0;
  const n = parseInt(m[1]!, 16);
  return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
}
/** 두 색의 대비(1~21) */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}
/** 바탕색 위 글자색: 검정 · 흰색 중 대비가 큰 쪽(어떤 바탕이든 4.5:1 이상 나옴) */
export function inkFor(bg: string): string {
  return contrast(bg, '#ffffff') >= contrast(bg, '#000000') ? '#ffffff' : '#000000';
}
/** 사람 → 멤버 컬러와 글자색. 표에 없으면 id 글자 합으로 fallback에서 고름. 매니저 · 해설은 null(중립 회색은 CSS). */
export function memberColor(who: string, cfg: MemberColors = COLORS, me = 'manager'): { bg: string; ink: string } | null {
  if (!who || who === me) return null;
  let bg = cfg.colors[who];
  if (!bg) {
    let h = 0;
    for (const c of who) h = (h * 31 + c.charCodeAt(0)) % 9973;
    bg = cfg.fallback.length ? cfg.fallback[h % cfg.fallback.length]! : cfg.neutral;
  }
  return { bg, ink: inkFor(bg) };
}

// ── 포토카드 틀 · 틀 밖 상반신 배치 ───────────────────────────────────────────────────
export const BUST_PX = 256; // 상반신 그림 한 변
export const BUST_BODY_W = 163; // 그림에서 몸이 차지하는 가로(투명 여백 뺀 값, 가안 — 지금 4명 그림 기준)
export const BUST_OUT = 0.35; // 상반신 아래 이만큼이 틀 아래 선 밖(30~40%의 가운데)
export const WIDE_MIN = 768;
export interface VnLayoutIn { vw: number; vh: number; /** 틀 말고 쓰는 세로(선택지 · 안내 · 여백 · 좁은 화면의 버튼 묶음) */ reserved: number; /** 상반신 그림이 있는 장면인가(없으면 틀 밖 자리를 안 잡음) */ bust: boolean }
export interface VnLayout { wide: boolean; frameW: number; frameH: number; /** 틀이 너무 낮아 상반신 · 말풍선이 겹치는 경우(작은 화면 + 선택지): 화면이 상반신을 숨기고 틀 아래 선택지는 스크롤 */ compact: boolean; /** 상반신 정수 배율(1~3), 상반신 없으면 0 */ k: number; /** 상반신이 틀 아래로 나오는 px */ out: number }
export const COMPACT_FRAME_MIN = 210; // 상반신을 숨길 때 틀 최소 높이(말풍선 + 이름표가 들어갈 만큼)
const CLUSTER_COL = 76; // 넓은 화면 왼쪽 버튼 줄 폭

/** 틀 크기와 상반신 정수 배율. 틀 폭 = 화면 − 24(넓은 화면은 최대 520, 왼쪽 버튼 줄 빼고), 높이 ≈ 화면의 58%(남는 세로 안에서). 배율은 머리 위 말풍선 자리(110px)가 남고 몸이 틀 폭을 크게 넘지 않는 가장 큰 정수. */
export function vnLayout(i: VnLayoutIn): VnLayout {
  const wide = i.vw >= WIDE_MIN;
  const frameW = wide ? Math.min(520, i.vw - CLUSTER_COL - 16 - 32) : Math.max(200, i.vw - 24);
  const want = Math.round(0.58 * i.vh);
  if (!i.bust) return { wide, frameW, frameH: Math.max(160, Math.min(want, i.vh - i.reserved)), compact: false, k: 0, out: 0 };
  for (const k of [3, 2, 1]) {
    const out = Math.round(BUST_PX * k * BUST_OUT);
    const frameH = Math.min(want, i.vh - i.reserved - out);
    const inside = BUST_PX * k - out;
    if (BUST_BODY_W * k <= frameW * 0.95 && frameH >= inside + 110) return { wide, frameW, frameH, compact: false, k, out };
  }
  const out = Math.round(BUST_PX * BUST_OUT);
  // 어느 배율도 안 맞음(작은 화면 + 선택지): 틀을 최소 높이(COMPACT_FRAME_MIN)로 지키고 상반신은 숨김(말풍선이 얼굴을 덮던 문제). 모자란 세로는 화면이 스크롤.
  const fit = Math.min(want, i.vh - i.reserved - out);
  if (fit < COMPACT_FRAME_MIN) return { wide, frameW, frameH: COMPACT_FRAME_MIN, compact: true, k: 1, out: 0 };
  return { wide, frameW, frameH: fit, compact: false, k: 1, out };
}

export type Slot = 'L' | 'R';
export interface PairSlots { L: string | null; R: string | null; /** 지금 말하는 사람(앞) */ front: string | null }
/** 두 사람 대화 배치: 말한 순서대로 왼쪽 → 오른쪽 자리에 서고, 한 번 선 자리는 안 바뀜(앞 · 뒤만 바뀜). 셋째부터는 방금 말한 사람이 아닌 쪽 자리를 이어받음. 매니저 · 해설 줄은 배치를 안 바꿈. */
export function pairSlots(lines: readonly VnLine[], idx: number, has: (who: string) => boolean = () => true, me = 'manager'): PairSlots {
  const r: PairSlots = { L: null, R: null, front: null };
  for (let i = 0; i <= Math.min(idx, lines.length - 1); i++) {
    const w = lines[i]!.who;
    if (!w || w === me || !has(w)) continue;
    if (r.L !== w && r.R !== w) {
      if (!r.L) r.L = w;
      else if (!r.R) r.R = w;
      else if (r.front === r.L) r.R = w; // 방금 말한 쪽은 그대로, 다른 쪽을 바꿈
      else r.L = w;
    }
    r.front = w;
  }
  return r;
}
/** 말풍선 쪽: 말하는 사람이 왼쪽이면 오른쪽 위, 오른쪽이면 왼쪽 위 */
export const bubbleSide = (slot: Slot | null): 'right' | 'left' => (slot === 'R' ? 'left' : 'right');
/** 무대 조명 · 반짝임을 켤 장소(연습실 · 무대 · 대기실) */
export const STAGE_PLACES: readonly string[] = ['practice-room', 'stage', 'backstage'];
export const isStagePlace = (place: string | undefined | null): boolean => !!place && STAGE_PLACES.includes(place);

/** DEC-122 ②: 대화 화면 시계 칸 글 「DAY n · HH:MM」(게임 안 시각). 상태가 없는 장면(프롤로그)은 이 함수를 쓰지 않고 chapter를 보임. */
export function vnClock(st: { day: number; minute: number }): string {
  const m = ((st.minute % 1440) + 1440) % 1440;
  return `DAY ${st.day + 1} · ${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}
