// 첫 방송을 본 날 「한 번 더 보기」: 언제 나오나 · 한 번만 · 저장 · 수치와 난수는 그대로 · 그림 표.
import { note } from '../src/core/story-mark';
import { describe, expect, it } from 'vitest';
import { act, F, newStoryGame, R } from '../src/game';
import { ensureHand } from '../src/core/hand';
import { ensureActivity, pendingActivity, resolveOrder } from '../src/core/activity';
import { endDay } from '../src/core/day';
import { dateSeen } from '../src/core/finale';
import { Rng } from '../src/core/rng';
import { deserialize, serialize } from '../src/core/save';
import { afterCut, afterStage, closeShow, finishShowDay, nextLook, pendingShow, sit } from '../src/core/stage-day';
import type { GameState } from '../src/core/model';
import { lookArt } from '../src/ui/LastLook';

type Seen = 'none' | 'opened' | 'broadcast';
function live(seen: Seen = 'broadcast', seed = 3) {
  const s = newStoryGame(seed);
  act.nameCompany(s, '일신기획');
  act.prologue(s, '한결', 'f', 'nerve');
  act.t4.done(s, true);
  act.t4.nameGroup(s, '테스트');
  act.t4.done(s, false);
  s.day = 7; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning'; ensureHand(s, R);
  s.company.debutDay = 6;
  const flags = (s.opening!.t4!.flags ??= {});
  if (seen === 'opened') flags['resume:seen'] = '1';
  if (seen === 'broadcast') { flags['main:w12'] = '1'; flags['answer:seat'] = '1'; }
  const a = ensureActivity(s, R)!;
  s.calendar = { ...(s.calendar ?? F.calendar), comebacks: [7] };
  a.phase = 'live'; a.cycle = 1; a.comeback = 7; a.started = 7;
  return s;
}
function stage(s: GameState, day: number, task: 'act_live' | 'act_showcase' = 'act_live') {
  s.day = day;
  s.activity!.sched[day] = { pm: { task, show: task === 'act_showcase' ? undefined : 'music_lounge', label: '음방', time: '18:00', approach: 'quick', members: [] } };
  resolveOrder(s, { uid: 'live' + day, task, members: [], approach: 'quick' }, 900, new Rng(day), R);
  return pendingShow(s)!;
}
/** 직접 본 무대: 대기실 → 생중계 → 엔딩 → 컷 → (순위 카드) → 닫기. 마지막 단계를 돌려줌. */
function watch(s: GameState, day: number) {
  stage(s, day); sit(s, null); afterStage(s, R, true); afterCut(s, R);
  closeShow(s);
  return s.activity!.today!.step;
}

describe('한 번 더 보기: 언제 나오나', () => {
  it('첫 음악방송에서 한 번만. ① → ② → ③ → 끝', () => {
    const s = live();
    expect(watch(s, 11)).toBe('lookAsk');
    expect(s.activity!.lastLook).toBe(11);
    expect(pendingActivity(s)?.kind).toBe('show');
    closeShow(s); afterCut(s, R);
    expect(s.activity!.today!.step).toBe('lookAsk');
    nextLook(s, 'lookAsk'); nextLook(s, 'lookAsk');
    expect(s.activity!.today!.step).toBe('lookReplay');
    nextLook(s, 'lookReplay'); nextLook(s, 'lookReplay');
    expect(s.activity!.today!.step).toBe('lookLater');
    nextLook(s, 'lookLater');
    expect(s.activity!.today!.step).toBe('done');
    expect(pendingShow(s)).toBeNull();
    expect(watch(s, 12)).toBe('done');
  });
  it('순위 카드가 나오는 날은 카드를 닫은 다음, 없는 날은 컷을 닫은 다음', () => {
    const s = live();
    stage(s, 11); sit(s, null); afterStage(s, R, true); afterCut(s, R);
    expect(s.activity!.today!.step).toBe('board');
    closeShow(s);
    expect(s.activity!.today!.step).toBe('lookAsk');
    const n = live();
    n.activity!.boardWeek = { week: '1:0', n: 2 };
    stage(n, 11); sit(n, null); afterStage(n, R, true); afterCut(n, R);
    expect(n.activity!.today!.step).toBe('lookAsk');
  });
  it('퇴사 예정일 칸을 읽었으면 나오고, 모르는 저장 · 결산한 적 있는 저장 · 쇼케이스에는 안 나옴', () => {
    expect(dateSeen(live('none'))).toBe('none');
    expect(watch(live('none'), 11)).toBe('done');
    expect(watch(live('opened'), 11)).toBe('lookAsk');
    const old = live();
    old.activity!.records.push({ cycle: 1, comeback: 7, closed: true } as never);
    expect(watch(old, 11)).toBe('done');
    expect(old.activity!.lastLook).toBeUndefined();
    const show = live();
    stage(show, 11, 'act_showcase'); afterStage(show, R); afterCut(show, R); closeShow(show);
    expect(show.activity!.today!.step).toBe('done');
    expect(show.activity!.lastLook).toBeUndefined();
  });
  it('안 보고 넘긴 날은 바로 끝나고, 다음에 직접 본 날에 나옴', () => {
    const s = live();
    stage(s, 11);
    finishShowDay(s, R);
    expect(s.activity!.today!.step).toBe('done');
    expect(s.activity!.lastLook).toBeUndefined();
    expect(watch(s, 12)).toBe('lookAsk');
  });
  it('화면 도중에 밤 정산이 오면 바로 끝남', () => {
    const s = live();
    watch(s, 11);
    finishShowDay(s, R);
    expect(s.activity!.today!.step).toBe('done');
  });
});

describe('한 번 더 보기: 저장과 수치', () => {
  it('단계마다 껐다 켜도 이어지고, 저장 판은 그대로', () => {
    let s = live();
    watch(s, 11);
    for (const [from, to] of [['lookAsk', 'lookReplay'], ['lookReplay', 'lookLater'], ['lookLater', 'done']] as const) {
      s = deserialize(serialize(s));
      expect(s.activity!.today!.step).toBe(from);
      nextLook(s, from);
      expect(s.activity!.today!.step).toBe(to);
    }
    expect(deserialize(serialize(s)).activity!.lastLook).toBe(11);
  });
  it('엔딩의 멤버가 그 뒤에 떠나도 넘어감', () => {
    const s = live();
    watch(s, 11);
    s.members = s.members.filter((m) => m.id !== s.activity!.today!.pick!.id);
    for (const from of ['lookAsk', 'lookReplay', 'lookLater'] as const) nextLook(s, from);
    expect(pendingShow(s)).toBeNull();
  });
  it('화면이 있든 없든 성적 · 난수 · 멤버 상태가 같고, 퇴사 예정일은 저장하지 않음', () => {
    const a = live(), b = live();
    b.activity!.lastLook = 1; // 이미 본 저장 = 화면 없음
    const flags = structuredClone(a.opening!.t4!.flags);
    expect(watch(a, 11)).toBe('lookAsk');
    expect(watch(b, 11)).toBe('done');
    for (const from of ['lookAsk', 'lookReplay', 'lookLater'] as const) nextLook(a, from);
    // 비교군에도 이벤트맵의 두 답만 한 번씩 적용. 그 외 상태는 그대로 같아야 한다.
    note(b, R, 'END/last-look', 'again', 'main');
    note(b, R, 'END/last-look', 'home', 'later');
    const bare = (s: GameState) => { const x = JSON.parse(serialize(s)); delete (x.state ?? x).activity.lastLook; return x; };
    expect(bare(a)).toEqual(bare(b));
    expect(a.opening!.t4!.flags).toEqual(flags);
    for (const s of [a, b]) endDay(s, R, F);
    expect(bare(a)).toEqual(bare(b));
  });
});

describe('한 번 더 보기: 그림', () => {
  const none = () => false;
  it('네 멤버 · 둘이 마친 날 · 표에 없는 멤버', () => {
    expect(lookArt('T20', none).path).toBe('activity-cards/A11.webp');
    expect(lookArt('duo', none).path).toBe('activity-cards/A11.webp');
    expect(lookArt('T01', none).path).toBe('activity-cards/C13.webp');
    expect(lookArt('T02', none).path).toBe('activity-cards/A10.webp');
    expect(lookArt('T03', none).path).toBe('activity-cards/C05.webp');
    expect(lookArt('T99', none).path).toBe('art/stand/four-stage.webp');
    expect(lookArt('T99', (p) => p === 'roster/pixel/vn-1221/T99.png').path).toBe('roster/pixel/vn-1221/T99.png');
  });
  it('새 그림이 들어오면 진태건 · 남도하만 바뀜', () => {
    expect(lookArt('T02', () => true).path).toBe('art/story/ending-T02.webp');
    expect(lookArt('T03', () => true).path).toBe('art/story/ending-T03.webp');
    expect(lookArt('T01', () => true).path).toBe('activity-cards/C13.webp');
  });
  it('표의 지금 그림은 모두 있는 파일', async () => {
    const { hasArt } = await import('../src/art');
    for (const id of ['T20', 'T01', 'T02', 'T03', 'T99']) expect(hasArt(lookArt(id).path)).toBe(true);
  });
});
