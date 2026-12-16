// UX-07 승인 · 만료 업무 묶음: 같은 날 마감하는 회신 필요 건을 한 머리줄로 모으되, 답은 건마다 따로.
import {activityView,ensureActivity} from '../src/core/activity';
// 창을 닫거나 읽기만 해서는 승인되지 않고, 한 건 처리 뒤 저장 · 복귀하면 미결 건만 남으며, POST 목록과 하단 배지 수가 같다.
import { describe, expect, it } from 'vitest';
import { act, newStoryGame, R } from '../src/game';
import { ensureHand } from '../src/core/hand';
import { deadlineGroups, filterRows, markRowRead, postCounts, postRows, sendReply, syncPost } from '../src/core/post';
import { deserialize, serialize } from '../src/core/save';
import type { GameState, HandCard } from '../src/core/model';

function setup(day = 7, seed = 5) {
  const s = newStoryGame(seed);
  act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
  s.day = day; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning'; ensureHand(s, R);
  s.incidents = []; s.inbox = [];
  return s;
}
const offers = (s: GameState) => s.hand!.cards.filter((c) => c.kind === 'chance');
/** 같은 날(due) 마감하는 제안을 정확히 3건으로 맞춘다(모자라면 복제, 남으면 기한을 하루 뒤로). */
function threeDue(s: GameState, due: number): HandCard[] {
  const base = offers(s);
  expect(base.length).toBeGreaterThan(0);
  while (offers(s).length < 3) s.hand!.cards.push({ ...base[0]!, uid: `${base[0]!.uid}-c${offers(s).length}` });
  const all = offers(s);
  all.forEach((c, i) => { c.expires = i < 3 ? due : due + 1; });
  syncPost(s);
  return all.slice(0, 3);
}
const need = (s: GameState) => filterRows(postRows(s, R), 'need');

describe('UX-07 같은 날 마감 묶음', () => {
  it('동시 만료 3건은 한 묶음으로 보이고, 건마다 기한 · 상태가 따로 남는다', () => {
    const s = setup();
    const three = threeDue(s, s.day + 2);
    const g = deadlineGroups(postRows(s, R));
    const mine = g.find((x) => x.day === s.day + 2)!;
    expect(mine.ids.slice().sort()).toEqual(three.map((c) => c.uid).sort());
    for (const id of mine.ids) {
      const row = postRows(s, R).find((r) => r.id === id)!;
      expect(row.state).toBe('need');
      expect(Math.floor(row.deadline! / 1440)).toBe(s.day + 2);
    }
    // 한 건만 마감인 날은 묶지 않는다
    expect(g.every((x) => x.ids.length > 1)).toBe(true);
  });
  it('창 닫기 · 전체 읽음은 승인이 아니다: 읽어도 회신 필요 · 손패 · 기록 상태가 그대로', () => {
    const s = setup();
    const three = threeDue(s, s.day + 1);
    for (const r of postRows(s, R)) markRowRead(s, r);
    for (const c of three) {
      const row = postRows(s, R).find((r) => r.id === c.uid)!;
      expect(row.state).toBe('need');
      expect(row.unread).toBe(false);
      expect(s.post!.cases[c.uid]!.status).toBe('open');
      expect(s.hand!.cards.some((x) => x.uid === c.uid)).toBe(true);
    }
  });
  it('보류해도 기한은 늘지 않는다', () => {
    const s = setup();
    const [a] = threeDue(s, s.day + 1);
    expect(sendReply(s, R, a!.uid, { kind: 'hold' }).ok).toBe(true);
    const row = postRows(s, R).find((r) => r.id === a!.uid)!;
    expect(row.state).toBe('hold');
    expect(Math.floor(row.deadline! / 1440)).toBe(s.day + 1);
    expect(s.post!.cases[a!.uid]!.expires).toBe(s.day + 1);
  });
  it('한 건 처리 → 저장 → 복귀: 미결 2건만 다시 묶이고, POST 목록 수와 하단 배지 수가 같다', () => {
    const s = setup();
    const [a, b, c] = threeDue(s, s.day + 2);
    const before = postCounts(s, R).action;
    expect(before).toBe(need(s).length);
    expect(sendReply(s, R, a!.uid, { kind: 'decline' }).ok).toBe(true);
    const back = deserialize(serialize(s));
    syncPost(back);
    expect(postCounts(back, R).action).toBe(before - 1);
    expect(postCounts(back, R).action).toBe(need(back).length);
    const g = deadlineGroups(postRows(back, R)).find((x) => x.day === s.day + 2)!;
    expect(g.ids.slice().sort()).toEqual([b!.uid, c!.uid].sort());
    expect(postRows(back, R).find((r) => r.id === a!.uid)!.state).toBe('declined');
  });
  it('월요일 만료 건은 그날까지만: 다음 날 아침에는 「기한 지남」, 금요일까지 넘어가지 않는다', () => {
    const s = setup(14); // 둘째 주 첫날(월)
    const [a] = threeDue(s, s.day);
    expect(postRows(s, R).find((r) => r.id === a!.uid)!.state).toBe('need');
    for (let d = s.day + 1; d <= s.day + 4; d++) { // 화 ~ 금
      const x = deserialize(serialize(s));
      x.day = d; x.phase = 'morning'; ensureHand(x, R); syncPost(x);
      const row = postRows(x, R).find((r) => r.id === a!.uid);
      expect(row?.state ?? 'expired').toBe('expired');
      expect(need(x).some((r) => r.id === a!.uid)).toBe(false);
    }
  });
});

import {attendanceReceipt,collectAttendance,deskView} from '../src/core/operations';
import {newWallet,claimPass,chatTotal,parseWallet} from '../src/core/wallet';
describe('출석 지급과 다시 보기',()=>{
  for(const tier of ['silver','gold',undefined] as const)for(const day of [16,21])for(const claimed of [false,true]){
    it(day+'일 '+(tier??'일반')+' 패스 선수령 '+claimed,()=>{
      const w=newWallet(),date='2026-12-'+day;
      w.attend={month:'2026-12',days:[day-1],last:'2026-12-'+(day-1),streak:5};
      if(tier)w.pass={tier,until:'2026-12-31',lastClaim:null,launchUsed:true};
      if(claimed)claimPass(w,date,R.wallet);
      const before=chatTotal(w);
      const receipt=collectAttendance(w,date,R.wallet);
      const expected=(day===21?17:7)+(claimed||!tier?0:tier==='gold'?20:10);
      expect(chatTotal(w)-before).toBe(expected);
      expect(receipt).toMatchObject({before,amount:expected});
      w.chat+=9; // 재진입 시 현재 잔액으로 과거 기록을 역산하지 않는다.
      expect(attendanceReceipt(parseWallet(JSON.stringify(w)),date,R.wallet)).toEqual(receipt);
      w.chat-=9;
      expect(collectAttendance(w,date,R.wallet)).toBe('already');
      expect(attendanceReceipt(parseWallet(JSON.stringify(w)),date,R.wallet)).toEqual(receipt);
      expect(attendanceReceipt(w,'2027-01-01',R.wallet)).toBeUndefined();
      expect(chatTotal(w)).toBe(before+expected);
    });
  }
  it('월간 목표를 열어도 원래 저장과 업무가 유지된다',()=>{
    const s=setup(),before=serialize(s);
    expect(deskView(s,R).month).toBe(1);
    expect(serialize(s)).toBe(before);
  });
});

it('활동기 월간 목표와 HOME에서 같은 전체 팬 수를 표시한다',()=>{
  const s=setup();
  s.company.debutDay=6;
  const a=ensureActivity(s,R)!;
  a.phase='live';a.comeback=s.day;
  const {core,light}=activityView(s,R)!.fans;
  expect(deskView(s,R).goal?.detail).toContain('팬 '+(core+light).toLocaleString('ko-KR')+'명');
});
