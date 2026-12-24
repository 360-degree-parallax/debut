// DEC-247 데뷔 전 HOME: 앞에 설 멤버 · 말풍선(실제 톡 → 상태 메시지 → 없음) · 칸의 오르는 값 · 단계.
import { describe, expect, it } from 'vitest';
import { act, newStoryGame, R } from '../src/game';
import { profileOf } from '../src/core/chat';
import { serialize, deserialize } from '../src/core/save';
import { companyDay } from '../src/ui/day-arc-view';
import { frontMember, frontSpeech, growLine, setFront, slotGain } from '../src/ui/sun-home-view';

function team(seed = 8) {
  const s = newStoryGame(seed);
  act.nameCompany(s, '일신기획'); act.prologue(s, '한결', 'f', 'nerve');
  act.t4.done(s, true); act.t4.nameGroup(s, '연습'); act.t4.done(s, false);
  s.inbox = []; if (s.chat) s.chat.threads = [];
  return s;
}
type S = ReturnType<typeof team>;
const ids = (s: S) => s.members.map((m) => m.id);
const dm = (s: S, from: string, day: number, text: string) =>
  s.inbox.push({ id: `t:${from}:${day}:${text}`, day, minute: 0, from, text, channel: 'dm', read: false } as S['inbox'][number]);

describe('앞에 설 멤버', () => {
  it('자동: 오늘 업무를 하는 사람을 날마다 돌아가며(같은 날은 같은 사람, 난수 없음)', () => {
    const s = team();
    const [a, b] = ids(s);
    s.day = 2;
    const rng = s.rng;
    expect(frontMember(s, R, [a!, b!])).toBe(frontMember(s, R, [a!, b!]));
    const first = frontMember(s, R, [a!, b!]);
    s.day = 3;
    expect(frontMember(s, R, [a!, b!])).not.toBe(first);
    expect(ids(s)).toContain(frontMember(s, R, []));
    expect(s.rng).toBe(rng);
  });
  it('자동: 오늘 가장 최근에 톡을 보낸 사람이 먼저(어제 톡은 아님)', () => {
    const s = team();
    const [a, b, c] = ids(s);
    s.day = 8;
    dm(s, c!, 7, '어제 말');
    dm(s, b!, 8, '오늘 한 말');
    expect(frontMember(s, R, [a!])).toBe(b);
  });
  it('고정하면 그 사람, 팀에 없는 값이면 자동, 저장에 선택 칸 하나', () => {
    const s = team();
    const [a, b] = ids(s);
    setFront(s, b!);
    expect(frontMember(s, R, [a!])).toBe(b);
    expect(deserialize(serialize(s)).homeFront).toBe(b);
    s.homeFront = 'T99';
    expect(ids(s)).toContain(frontMember(s, R, []));
    setFront(s, '');
    expect('homeFront' in s).toBe(false);
    setFront(s, 'T99');
    expect(s.homeFront).toBeUndefined();
  });
});

describe('말풍선', () => {
  it('실제로 온 톡(오늘 것 먼저) → 상태 메시지 → 없음', () => {
    const s = team();
    const a = ids(s)[0]!;
    s.day = 8;
    const status = profileOf(s, a)?.status;
    expect(frontSpeech(s, R, a)?.text).toBe(status);
    dm(s, a, 6, '그저께 한 말');
    dm(s, a, 8, '오늘 한 말');
    dm(s, a, 9, '아직 안 온 말');
    expect(frontSpeech(s, R, a)).toMatchObject({ text: '오늘 한 말', room: a });
    expect(frontSpeech(s, R, 'T99')).toBeNull();
  });
  it('매니저가 답한 뒤의 대답 · 앞말에 기대는 말은 말풍선에 안 씀', () => {
    const s = team();
    const a = ids(s)[0]!;
    s.day = 8;
    const at = s.day * 1440;
    s.chat = { profiles: {}, ...s.chat, threads: [{ id: 't', room: a, kind: 'dm', at, day: s.day, status: 'done', turn: -1, lines: [
      { at, from: a, text: '전화 한 번만 해 주실 수 있어요?' }, { at, from: a, text: '이번엔 받을게요' },
      { at, from: 'manager', text: '지금?' }, { at, from: a, text: '지금 걸어 주시면 돼요' },
    ] }] as unknown as NonNullable<S['chat']>['threads'] } as unknown as NonNullable<S['chat']>;
    expect(frontSpeech(s, R, a)?.text).toBe('전화 한 번만 해 주실 수 있어요?');
    s.chat!.threads[0]!.lines.shift();
    expect(frontSpeech(s, R, a)?.text).toBe(profileOf(s, a)?.status);
  });
  it('두 줄에 안 들어가는 긴 글은 싣지 않음', () => {
    const s = team();
    const a = ids(s)[0]!;
    s.day = 8;
    dm(s, a, 8, '아주 긴 말'.repeat(12));
    expect(frontSpeech(s, R, a)?.text).toBe(profileOf(s, a)?.status);
  });
});

describe('칸의 오르는 것 · 늘어난 값', () => {
  it('아침은 방향만, 밤은 오늘 결과에 적힌 값만', () => {
    const s = team();
    const job = { task: 'train_team4', approach: 'basic', members: [] as string[] };
    expect(growLine(s, R, job, 'am')).toMatch(/자라요|올라요|^$/);
    expect(growLine(s, R, job, 'am')).not.toMatch(/\d/);
    expect(slotGain(s, R, 'am')).toBeNull();
    const [a] = s.members;
    s.results.push({ id: 'x', day: s.day, minute: s.minute, slot: 'am', title: '오전 · 합동 연습', approach: null, text: '', roll: null, relationNotes: [], changes: [{ label: `${a!.name} 댄스`, by: 1 }] });
    expect(slotGain(s, R, 'am')).toMatchObject({ label: `${a!.name.slice(1)} 댄스` });
    expect(slotGain(s, R, 'am')!.value).toMatch(/^\+/);
    expect(slotGain(s, R, 'pm')).toBeNull();
  });
  it('첫 주 · 2주차 데뷔 전 날은 새 HOME, 회사 일정이 있는 날은 그대로', () => {
    const s = team();
    for (const day of [0, 1, 4, 8]) { s.day = day; expect(companyDay(s)).toBe(false); }
    s.hand = { day: s.day, cards: [], slots: { am: { type: 'fixed', task: 'act_live', time: '09:00', label: '생방', approach: 'quick', members: [] }, pm: null } } as unknown as S['hand'];
    expect(companyDay(s)).toBe(true);
  });
});
