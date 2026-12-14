// DAY 6(내부 day 5) 선배 방문 + 첫 외부 섭외 제안(DEC-117, 새 저장 opening.flow 'fixed4'만). 화면 · 브라우저 API 없음.
// 캐스팅 세 길은 4명이 꽉 찬 팀이라 안 씀(DEC-116) → 그 자리에 기존 「기회」 카드(ext_meeting, 지역 행사 담당자 미팅)를 한 장 보장.
// 카드 시한을 길게 잡아(rules opening.fixed4Schedule.offerLifeDays) 둘째 주에 일정 칸에 넣을 수 있다. 글 = data/hand.json의 기존 글.
import type { Rules } from './config';
import { HAND_DATA, handActive, handOf } from './hand';
import type { GameState, HandCard } from './model';
import { castStage, isFixed4, teamSize } from './opening';
import { taskDef } from './tasks';

/** 보장 카드를 손패에 한 번만 넣음(이어하기 · 다시 불러도 한 번). 돌려주는 값 = 이번에 넣었나. 옛 저장은 false. */
export function ensureFixedOffer(st: GameState, R: Rules): boolean {
  const o = st.opening;
  const S = R.opening.fixed4Schedule;
  if (!o || !isFixed4(st) || o.stage !== 'play' || o.offer4 || st.day !== (st.firstWeek08 ? 7 : S.offerDay)) return false;
  if (!handActive(st, R) || !taskDef(S.offerTask)) return false;
  const h = handOf(st);
  if (h.day !== st.day) return false; // 오늘 손패를 받은 뒤(ensureHand)
  const expires = st.day + Math.max(1, S.offerLifeDays) - 1;
  const have = h.cards.find((c) => c.task === S.offerTask && c.expires >= st.day);
  if (have) { // 이미 같은 제안이 있으면 새로 만들지 않고 시한만 늘림
    have.expires = Math.max(have.expires, expires);
    o.offer4 = { day: st.day, uid: have.uid };
    return false;
  }
  const tpl = HAND_DATA.chance.find((c) => c.task === S.offerTask);
  const card: HandCard = {
    uid: `h${st.day}.${h.seq++}`, kind: 'chance', task: S.offerTask, approach: S.offerApproach, members: [],
    reason: tpl?.reason[0] ?? '', need: null, day: st.day, expires,
    ...(HAND_DATA.titles?.chance?.[S.offerTask] ? { title: HAND_DATA.titles.chance[S.offerTask] } : {}),
  };
  h.cards.push(card);
  while (h.cards.length > R.hand.draw.max) { // 꽉 차면 오래된 키우기 → 기회 순으로 밀려남(보장 카드는 안 밀림)
    const drop = h.cards.find((x) => x.kind === 'grow') ?? h.cards.find((x) => x.kind === 'chance' && x !== card);
    if (!drop) break;
    h.cards.splice(h.cards.indexOf(drop), 1);
  }
  o.offer4 = { day: st.day, uid: card.uid };
  return true;
}

/** 지금 손패에 남은 보장 제안 카드(없으면 undefined). */
export function offer4Card(st: GameState): HandCard | undefined {
  const u = st.opening?.offer4?.uid;
  return u ? st.hand?.cards.find((c) => c.uid === u && c.expires >= st.day) : undefined;
}

/** 캐스팅 화면을 보일지: 새 저장은 팀이 꽉 차면(4명) 안 보임(DEC-116 · 117). 옛 저장은 지금 그대로. */
export const castVisible = (st: GameState, R: Rules): boolean => castStage(st, R) && (!isFixed4(st) || st.members.length < teamSize(st, R));
