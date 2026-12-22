// POST 답장으로 날 잡기(DEC-200): 가능한 날 · 두 초안 · 한 번만 확정 · 다음 주 계획표에 들어감.
import { describe, expect, it } from 'vitest';
import { act, newStoryGame, R } from '../src/game';
import { draft } from '../src/core/studio';
import { assignBlock } from '../src/core/week-blocks';
import { confirmWeek } from '../src/core/week-plan';
import { fillGoal } from '../src/core/day-flow';
import { ensureHand } from '../src/core/hand';
import { deserialize, serialize } from '../src/core/save';
import { bookOffer, bookSlots, bookedView, replyDrafts } from '../src/core/post-book';
import { postRows } from '../src/core/post';

function game() {
  const s = newStoryGame(3);
  act.nameCompany(s, '일신기획'); act.prologue(s, '한결', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
  s.day = 70; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning';
  s.calendar ??= { comebacks: [], day0Weekday: 0 } as never;
  s.firstWeek08 ??= { personal: [], free: true } as never;
  ensureHand(s, R);
  s.hand!.cards = [{ uid: 'o1', kind: 'chance', task: 'ad_small', approach: null, members: [], reason: '촬영 문의', need: null, day: 70, expires: 82, title: '제품 촬영 문의' } as never];
  let w = draft(s, R);
  for (const b of [0, 1]) { const r = assignBlock(s, w, R, b, 'live'); if (!r.error) w = r.next; }
  s.studio = w;
  confirmWeek(s, draft(s, R), R, { daily: true });
  return s;
}
const placed = (cal: Record<number, { card?: string } | null | undefined>) => Object.entries(cal).filter(([, j]) => j?.card === 'o1').map(([d]) => Number(d));

describe('POST 날 잡기', () => {
  it('안전하게 · 욕심내기는 있는 접근만, 욕심내기가 더 큼', () => {
    const s = game();
    const [safe, bold] = replyDrafts(s, R, 'o1');
    expect(safe?.tone).toBe('safe');
    expect(bold?.tone).toBe('bold');
    expect(bold!.money!).toBeGreaterThanOrEqual(safe!.money!);
    expect(bold!.popularity!).toBeGreaterThanOrEqual(safe!.popularity!);
  });
  it('다음 주로 잡으면 그 주 계획표에 들어가고, 같은 제안을 두 번 잡지 않음', () => {
    const s = game();
    expect(bookSlots(s, R, 'o1').map((x) => x.id)).toContain('n-wt');
    const approach = replyDrafts(s, R, 'o1')[1]!.approach;
    const money = s.company!.balance;
    const r = bookOffer(s, R, 'o1', 'n-wt', approach, '다음 주 수·목');
    expect(r.ok).toBe(true);
    expect(s.company!.balance).toBe(money);
    expect(bookOffer(s, R, 'o1', 'n-fr', approach, '다음 주 금').ok).toBe(false);
    expect(bookSlots(s, R, 'o1')).toEqual([]);
    expect(bookedView(s, R, 'o1')?.money).toBeGreaterThan(0);
    const again = deserialize(serialize(s));
    again.day = 77; again.phase = 'morning'; delete again.studio;
    const w = draft(again, R);
    expect(placed(w.calendar)).toHaveLength(1);
    expect(placed(fillGoal(again, w, R).calendar)).toEqual(placed(w.calendar));
  });
  it('검수 요청은 POST 목록에 없음', () => {
    const s = game();
    expect(postRows(s, R).every((x) => !x.id.startsWith('rv:'))).toBe(true);
  });
});
