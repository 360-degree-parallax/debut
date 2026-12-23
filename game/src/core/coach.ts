// 튜토리얼 강조(코치 마크, 2026-12-12 사용자 확정): 새 저장 첫 이틀(DAY 1 · 2)에 눌러야 할 곳 하나만 밝히고 나머지는 어둡게 막는다.
// 화면 · 브라우저 API 없음 — 지금 어느 단계인지만 상태에서 계산한다(저장 칸 없음 → 불러와도 같은 자리, 옛 저장 · 안내 건너뛰기 · 소개 중에는 null).
// 단계(id) 안에서 화면이 어느 모습인지(홈 · 카드 목록 · 방식 목록)는 이 코드가 모르는 화면 안 상태라, 후보(cands)를 순서대로 주고 화면(Coach.tsx)이 지금 DOM에 맞는 첫 후보를 고른다.
// 후보가 하나도 안 맞으면 화면은 아무것도 막지 않는다(갇히지 않음).
import { RULES, type Rules } from './config';
import { fixedOf, linkPrompt, TEAM4, TUT } from './fixed4';
import { hasBlocking } from './incidents';
import { liveCall, ringing } from './chat';
import type { GameState } from './model';
import { isFixed4 } from './opening';
import { tutPending } from './tutscene';
import { forcedApproach } from './tasks';

export type CoachGuide = 'trainer' | 'senior' | 'ceo';
/** 단계: place 오전 · 오후에 카드 놓기 · start 하루 시작(DAY 2는 방식 고르기 포함) · end 밤 마치기 · link 첫 LINK 열기 */
export type CoachStage = 'place' | 'start' | 'end' | 'link';
export type CoachKey = 'tile' | 'card' | 'confirm' | 'approach' | 'start' | 'end' | 'link';

export interface CoachCand {
  id: CoachKey;
  /** 눌러야 할 요소(CSS 선택자). 화면이 첫 번째로 맞는 것을 씀 */
  target: string;
  /** data/tutorial.json coach.<text> 글 */
  text: CoachKey;
  guide: CoachGuide;
  /** 이 선택자가 모두 보여야 이 후보가 맞음 */
  requires?: string[];
}
export interface CoachStep {
  id: CoachStage;
  /** 0 = DAY 1, 1 = DAY 2 */
  day: number;
  cands: CoachCand[];
}

export const COACH = TUT.coach;
/** 말풍선 글 한 줄. 없으면 빈 글. */
export const coachText = (k: CoachKey): string => (COACH as unknown as Record<string, string>)[k] ?? '';

/** `[[낱말]]` → 강조 조각. 짝이 안 맞는 표시는 그냥 글로 둔다. */
export function coachParts(text: string): { t: string; em: boolean }[] {
  const out: { t: string; em: boolean }[] = [];
  let rest = text;
  for (;;) {
    const a = rest.indexOf('[[');
    const b = a < 0 ? -1 : rest.indexOf(']]', a + 2);
    if (a < 0 || b < 0) break;
    if (a > 0) out.push({ t: rest.slice(0, a), em: false });
    out.push({ t: rest.slice(a + 2, b), em: true });
    rest = rest.slice(b + 2);
  }
  if (rest) out.push({ t: rest, em: false });
  return out;
}

const cand = (id: CoachKey, target: string, guide: CoachGuide, requires?: string[]): CoachCand => ({ id, target, text: id, guide, requires });

/** DEC-122 ④: 코치 「건너뛰기」 — 안내만 끈다(기능 열림 · 일정은 그대로). */
export function coachOff(st: GameState): void {
  const f = fixedOf(st);
  if (f) f.coachOff = true;
}

/** 지금 밝힐 단계(없으면 null). 새 저장 · 소개를 마침 · 안내를 안 건너뜀 · 급한 사건 · 전화가 없음 · 첫 이틀(cardDays)일 때만. */
export function coachStep(st: GameState, R: Rules = RULES): CoachStep | null {
  const f = fixedOf(st);
  const o = st.opening;
  if (!isFixed4(st) || !f || !o || o.stage !== 'play' || o.skipTips || f.skipped || f.coachOff || f.intro !== 'done') return null;
  const days = R.opening.fixed4.cardDays;
  const day = days.indexOf(st.day);
  if (day < 0) return null;
  if (hasBlocking(st) || ringing(st) || liveCall(st)) return null;
  if (tutPending(st, R)) return null; // 대본 장면이 먼저 — 끝나면 강조
  const planning = st.phase === 'morning' || st.phase === 'queue';
  const h = st.hand;
  if (planning && h && h.day === st.day) {
    const filled = h.slots.am || h.slots.pm;
    if (filled) {
      return { id: 'start', day, cands: [...(forcedApproach(st, TEAM4) ? [] : [cand('approach', '.wf-sub .choices', 'senior', ['.wf-sub'])]), cand('start', '.wf-home [data-arc-start]', 'trainer', ['.wf-home'])] };
    }
    // 아직 칸이 비었음: 오늘 보장된 네 명 합동 연습 카드가 손패에 없으면 막지 않음
    const used = new Set([h.slots.am, h.slots.pm].flatMap((p) => (p && p.type === 'card' ? [p.card] : [])));
    const free = h.cards.filter((c) => !used.has(c.uid));
    const i = free.findIndex((c) => c.task === TEAM4);
    if (i < 0) return null;
    const card = `.wcards .wcard[data-task="${TEAM4}"]`; // 카드 판은 면이 넘어가므로 순서가 아니라 업무 id로 찾음(DEC-120a)
    return {
      id: 'place', day,
      cands: [
        cand('tile', '.wf-home .tile:not(.locked)', 'trainer', ['.wf-home']),
        cand('card', card, 'trainer', [`${card}[aria-pressed="false"]`]),
        cand('confirm', '.wf-cards .mainbtn', 'trainer', [`${card}[aria-pressed="true"]`]),
      ],
    };
  }
  if (st.phase === 'night') {
    if (linkPrompt(st)) return { id: 'link', day, cands: [cand('link', '.t4-link .choice.k-go', 'senior')] };
    return { id: 'end', day, cands: [cand('end', '.wf-night .mainbtn.go', 'ceo', ['.wf-night'])] };
  }
  return null;
}
