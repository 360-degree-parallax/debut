// 징글(짧은 한 번짜리 곡) 고르기: 순수 부분(화면 전용). 어떤 순간에 어느 징글을 낼지는 화면에 이미 보이는 변화(등급 · 결과 카드 · 날짜 · 공개 상태)로만 정한다.
// 숨김 값(기질 · 화법 · 포텐 · 콤비 · 크랙 · 충성 · 성공 확률 · 대표 신임 · 대표 성향)은 스냅샷에 없으므로 여기서 읽을 수 없음.
// 같은 순간에 효과음이 이미 나면 겹치지 않게: 징글이 나온 순간에는 sfx-watch가 그 효과음(JINGLE_COVERS)을 양보한다.
import type { MomentSnap } from './moment-watch';
import { sfxForChange } from './sfx-watch';
import type { SfxName } from './sfx';

export const JINGLE_NAMES = [
  'debut-fanfare', 'eval-reveal', 'first-place', 'day-start', 'day-end', 'week-start', 'chapter',
  'small-win', 'soft-fail', 'suspense', 'comeback', 'contract', 'news', 'memory',
] as const;
export type JingleName = (typeof JINGLE_NAMES)[number];

/** 큰 순간 징글: 앞 징글 직후에도 나옴(최소 간격만 BIG_GAP_MS). */
export const JINGLE_BIG: ReadonlySet<JingleName> = new Set(['debut-fanfare', 'eval-reveal', 'first-place', 'chapter', 'comeback', 'contract', 'memory']);
/** 자주 올 수 있는 작은 징글: 같은 이름은 softGap(ms) 안에 다시 안 나옴. */
export const JINGLE_SOFT: ReadonlySet<JingleName> = new Set(['small-win', 'soft-fail', 'news']);
export const BIG_GAP_MS = 800;

/** 징글이 나온 순간에는 같은 몫을 하던 효과음을 내지 않음(sfx-watch가 읽음). */
export const JINGLE_COVERS: ReadonlySet<SfxName> = new Set<SfxName>(['trophy', 'rankUp', 'dayStart', 'weekStart', 'dayEnd']);

/** 파일 위치(public 기준, 확장자 없음): audio/jingle/j-이름 */
export const jingleBase = (name: JingleName): string => `audio/jingle/j-${name}`;

/**
 * 앞 모습 → 지금 모습, 낼 징글 하나(없으면 null). 첫 모습(prev 없음) · 날이 거꾸로 간 것(불러오기)은 null.
 * 높은 것부터: 데뷔 카드 > 첫 1위 카드 > (탈퇴 = 소리 없음) > 승급(계약) > 월말 장부(챕터) > 컴백 시작 > 제안 확정(계약) > 결과 카드(작은 성공 · 부드러운 실패) > 아침 · 새 주 · 밤 > 새 소식.
 * 긴급 사건은 사건 창이 직접 부름(App의 IncidentCard), 월말 · 데뷔 평가 결과는 EvalScene이 직접 부름 — 여기서 다시 내지 않음.
 */
export function jingleFor(prev: MomentSnap | null | undefined, next: MomentSnap): JingleName | null {
  if (!prev || next.base.day < prev.base.day) return null;
  const a = prev.base, b = next.base;
  if (b.debuted && !a.debuted) return 'debut-fanfare';
  if (next.wins > prev.wins && prev.wins === 0) return 'first-place';
  if (next.exits > prev.exits) return null; // 슬픈 순간은 징글 없음(무광 카드만)
  if (b.tier > a.tier && a.tier >= 0) return 'contract';
  if (b.reportDay !== a.reportDay && b.reportDay >= 0) return 'chapter';
  if (next.comeback != null && next.comeback !== prev.comeback) return 'comeback';
  if (next.booked > prev.booked) return 'contract';
  if (next.resultId !== null && next.resultId !== prev.resultId) {
    if (next.grade === 'great' || next.grade === 'success') return 'small-win';
    if (next.grade === 'fail' || next.grade === 'botch') return 'soft-fail';
  }
  const sfx = sfxForChange(a, b);
  if (sfx === 'weekStart') return 'week-start';
  if (sfx === 'dayStart') return 'day-start';
  if (sfx === 'dayEnd') return 'day-end';
  // PULSE 기사 등 서비스 수신음이 있으면 같은 갱신에서 기사 징글은 생략한다.
  if (sfx === 'pulseAlert' || sfx === 'postAlert' || sfx === 'receive') return null;
  if (next.news > prev.news) return 'news';
  return null;
}

/** 평가 장면에서 보이는 통과 · 미달로 고르는 징글. */
export const evalJingle = (pass: boolean): JingleName => (pass ? 'eval-reveal' : 'soft-fail');

/** 징글 간격 문: 큰 징글은 BIG_GAP_MS, 나머지는 gapMs, 작은 징글은 같은 이름이 softGapMs. 통과하면 기록하고 true. */
export function createJingleGate(gapMs: number, softGapMs: number) {
  let last = -Infinity;
  const byName = new Map<JingleName, number>();
  return {
    pass(name: JingleName, now: number): boolean {
      const gap = JINGLE_BIG.has(name) ? BIG_GAP_MS : gapMs;
      if (now - last < gap) return false;
      if (JINGLE_SOFT.has(name) && now - (byName.get(name) ?? -Infinity) < softGapMs) return false;
      last = now;
      byName.set(name, now);
      return true;
    },
  };
}

/** 징글 크기: 효과음 크기(0~1, 기본 0.6)를 따라가며 jingleGain은 그 기본에서의 값. 0~1로 자름. */
export const jingleLevel = (gain: number, sfxVolume: number): number => Math.min(1, Math.max(0, gain * (sfxVolume / 0.6)));
