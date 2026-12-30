import { earn, settleChat, exchangeScore } from '../src/core/exchange';
import { archiveContact, linkBond } from '../src/core/link-bond';
// LINK 답장 효과(DEC-198): 답한 말풍선에 공개 값 차이가 남고, 단계 축하는 한 번만.
import { describe, expect, it } from 'vitest';
import { ensureChat, replyChat, sendFirst, stageOfMember, threadOptions } from '../src/core/chat';
import { goodBit, withReplyFx } from '../src/core/link-fx';
import { heldLines } from '../src/ui/Chat';
import { linkTabBadge } from '../src/ui/link-rooms';
import { RULES as R } from '../src/core/config';
import { deserialize, serialize } from '../src/core/save';
import { act, newTestGame } from '../src/game';

const open = () => {
  const st = newTestGame(7);
  act.finishAll(st);
  const id = st.members[0]!.id;
  ensureChat(st).firstLeft = 2;
  return { st, id };
};

describe('LINK 답장 효과', () => {
  it('새로 쓴 내 말풍선에 바뀐 값만 남고 저장 · 불러오기에도 남음', () => {
    const { st, id } = open();
    const before = { ...st.rel.mgr[id]! };
    const line = withReplyFx(st, id, () => { sendFirst(st, id, 'hi', R); });
    expect(line?.from).toBe('manager');
    const c = line!.fx!.bits.find((b) => b.k === 'c');
    expect(c?.d ?? 0).toBe(Math.round(st.rel.mgr[id]!.chemi) - Math.round(before.chemi));
    for (const b of line!.fx!.bits) expect(b.d).not.toBe(0);
    const again = deserialize(serialize(st));
    expect(again.chat!.threads.flatMap((t) => t.lines).some((l) => l.fx)).toBe(true);
  });
  it('내 말이 안 생기면 아무것도 안 적음', () => {
    const { st, id } = open();
    expect(withReplyFx(st, id, () => {})).toBeUndefined();
  });
  it('단계가 오른 순간만 up, 같은 단계는 다시 축하하지 않음', () => {
    const { st, id } = open();
    const rel = st.rel.mgr[id]!;
    const cut = R.chat.relStage.cuts[0]!;
    const set = () => { rel.chemi = cut - 1; rel.rapport = cut - 1; rel.guard = 100 - cut + 1; rel.stage = 0; };
    const raise = () => { rel.chemi = cut + 5; rel.rapport = cut + 5; rel.stage = undefined; };
    const say = (kind: string) => withReplyFx(st, id, () => { const t = sendFirst(st, id, kind, R); if (t?.status === 'wait') replyChat(st, t.id, threadOptions(st, t)[0]!.id, R); raise(); });
    set();
    expect(stageOfMember(st, id, R)).toBe(0);
    expect(say('hi')?.fx?.up).toMatchObject({ id, from: 0, to: stageOfMember(st, id, R) });
    set();
    expect(say('praise')?.fx?.up).toBeUndefined();
  });
  it('경계심은 내려가야 좋은 쪽', () => {
    expect(goodBit({ id: 'a', k: 'g', d: -1 })).toBe(true);
    expect(goodBit({ id: 'a', k: 'c', d: -1 })).toBe(false);
  });
});

describe('「입력 중…」은 상대 말이 있을 때만', () => {
  const l = (from: string) => ({ at: 0, from, text: '' });
  it('결과 줄 · 알림뿐이면 0, 상대 말풍선이 있으면 그 줄부터 끝까지', () => {
    expect(heldLines([l('manager'), l('system')], 0)).toBe(0);
    expect(heldLines([l('manager'), l('T02'), l('T02'), l('system')], 0)).toBe(3);
  });
});

describe('「먼저 말 걸기」로 연 빈 방', () => {
  it('고르기 전(줄 없음)에도 LINK 목록 · 배지가 깨지지 않음', () => {
    const { st, id } = open();
    ensureChat(st).threads.push({ id: 'life:t', tpl: 'life:name', room: id, kind: 'life', members: [], at: 1, lines: [], read: true, turn: 0, status: 'wait', chosen: [], vars: {} } as never);
    expect(() => linkTabBadge(st)).not.toThrow();
  });
});

it('개인방 교류도는 대화 완료 후 올라가고 정리 · 저장 뒤에도 유지된다', () => {
  const { st, id } = open();
  const ch = ensureChat(st);
  const before = linkBond(st, id);
  earn(st,'ceo','work'); earn(st,'ceo','first');
  const ceo = linkBond(st, 'ceo')!;
  const line = withReplyFx(st, 'ceo', () => {
    ch.threads.push({ id:'probe', kind:'outsider', room:'ceo', tpl:'probe', members:[], at:1,
      lines:[{ at:1, from:'manager', text:'…', tone:'warm' }], turn:-1, status:'done', read:true, chosen:[], vars:{} });
  });
  expect(line!.fx!.bits).toContainEqual({id:'ceo', k:'e', d:1});
  const after = linkBond(st, 'ceo')!;
  expect(after.chemi).toBeGreaterThan(ceo.chemi);
  expect(after.guard).toBeLessThan(ceo.guard);
  expect(linkBond(st, id)).toEqual(before);
  expect(linkBond(st, 'group')).toBeUndefined();
  settleChat(st); settleChat(st);
  archiveContact(ch, ch.threads.pop()!);
  expect(linkBond(deserialize(serialize(st)), 'ceo')).toEqual(after);
  sendFirst(st, id, 'hi', R);
  expect(linkBond(st,id)!.exchange).toBe(before!.exchange);
});

it('일반 교류는 하루 1점, 외출과 관계 사건 별도, 50과 80에서 감쇠',()=>{
  const {st,id}=open();
  for(const k of ['group','first','reply','escort','interview','work','call'] as const) earn(st,id,k);
  expect(exchangeScore(st,id)).toBe(1);
  earn(st,id,'outing'); earn(st,id,'story');
  expect(exchangeScore(st,id)).toBe(4);
  st.day+=7;
  earn(st,id,'call');
  expect(exchangeScore(st,id)).toBe(5);
  for(let i=0;i<45;i++) earn(st,id,'story');
  expect(exchangeScore(st,id)).toBe(80);
  for(let i=0;i<5;i++) earn(st,id,'story');
  expect(exchangeScore(st,id)).toBe(84);
  for(let i=0;i<50;i++) earn(st,id,'story');
  expect(exchangeScore(st,id)).toBe(100);
});

it('반복 교류 주간 한도와 먼저 연락하기, 저장 전후 소수점',()=>{
  const {st,id}=open();
  for(let i=0;i<2;i++){
    earn(st,id,'interview');
    st.day++;
  }
  expect(exchangeScore(st,id)).toBe(1);
  earn(st,id,'first');
  expect(exchangeScore(st,id)).toBe(1);
  const back=deserialize(serialize(st));
  back.day=7;
  earn(back,id,'interview');
  expect(exchangeScore(back,id)).toBe(2);
});

it('39판 대화 누계는 새 단위로 한 번만 환산한다',()=>{
  const {st,id}=open();
  const ch=ensureChat(st);
  ch.contactHistory={['room:'+id]:{talks:10,warm:0,hurt:0,distant:0}};
  const old=JSON.parse(serialize(st));
  old.version=39;
  const migrated=deserialize(JSON.stringify(old));
  expect(exchangeScore(migrated,id)).toBe(2);
  expect(exchangeScore(deserialize(serialize(migrated)),id)).toBe(2);
});
