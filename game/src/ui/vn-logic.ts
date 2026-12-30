// 이야기 화면(VnStage = 대본 로그, DEC-150)의 순수 계산: 줄 모양 · 멤버 컬러 · 두 사람 자리 · 시계 글.
// 화면 · 브라우저 API 없음 — 시험(tests/vn.test.ts · script-log.test.ts)이 직접 부른다.

import type { FxGauge } from '../core/choice-fx';
import type { Edited, StandingCue } from '../core/tutscene';
import colorsJson from '../../data/member-colors.json';

/** 결과 줄 한 사람 몫(호감도 c · 신뢰도 r · 경계심 g — 공개 값만, 숨김 값 칸은 없음). name은 화면에 보일 이름 */
export interface VnRel { name: string; c?: number; r?: number; g?: number
  /** 관계 변화 연출(DEC-195): 멤버 id · 적용 전후 단계 번호 · 저장해 둔 이름. 모두 화면에 이미 공개된 값 */
  id?: string; from?: number; to?: number; was?: string; now?: string }
/** 대본 한 줄. kind 없으면 who 빈 글 = 지문 · 있으면 대사(옛 대본 그대로). kind 'result' = 선택 결과 줄(글 없음, rel만) */
export interface VnLine extends Edited { sourceLine?: number; /** 고른 답으로 바뀐 지표(kind 'result') */ gauges?: FxGauge[]; storyCut?: string; /** 관계 장면 원화(art/bond/<컷>.webp) */ bondCut?: string; standingCue?: StandingCue; ceoCut?: ReturnType<typeof firstCeoCut>; page?: string; focus?: string; speakerphone?: boolean; who: string; name?: string; text: string; mood?: string; kind?: 'note' | 'inner' | 'result'; /** 머리 위 감정 아이콘(8종) */ emote?: string; /** 이 사람 쪽으로 카메라를 살짝 */ cam?: string; rel?: VnRel[] }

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
/** DEC-122 ②: 대화 화면 시계 칸 글 「DAY n · HH:MM」(게임 안 시각). 상태가 없는 장면(프롤로그)은 이 함수를 쓰지 않고 chapter를 보임. */
export function vnClock(st: { day: number; minute: number }): string {
  const m = ((st.minute % 1440) + 1440) % 1440;
  return `DAY ${st.day + 1} · ${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

// 원문 줄 번호 기준. 장면을 되감거나 다시 볼 때도 같은 컷을 쓴다.
// 대본 편집으로 전환점이 밀리는 경우 tests/ceo-cuts.test.ts에서 확인한다.
export function firstCeoCut(scene: string, line: number) {
  if (scene === 'd1.pro-a') {
    if (line < 13) return 'stairs';
    return '01-phone';
  }
  if (scene === 'd1.pro-b') {
    if (line < 3) return '03-cafe';
    if (line >= 4 && line < 7) return '04-tape';
  }
  return undefined;
}
