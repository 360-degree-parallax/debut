import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { newGame } from '../src/core/setup';
import { serialize, deserialize } from '../src/core/save';
import { buildMonthReport, closeNotebook } from '../src/core/notebook';
import { ensureActivity, pendingActivity } from '../src/core/activity';
import { closeFansign, fansignScene, giveNote, releaseScene, seeRelease, setFansignApproach, SCENES } from '../src/core/activity-scenes';
import { queueRelease, publishDue } from '../src/core/project-release';
import { bookProject, castingMail } from '../src/core/personal-settlement';
import { markRowRead, postRows } from '../src/core/post';
import { awardEntries } from '../src/ui/act/Award';
import type { GameState } from '../src/core/model';

function base(): GameState {
  const s = newGame(9, ['T01', 'T02', 'T03', 'T20'], R, F);
  s.company.debutDay = 0;
  s.day = 55;
  s.opening = undefined as never;
  return s;
}
function signDay() {
  const s = base();
  const a = ensureActivity(s, R)!;
  a.phase = 'live';
  a.sched[s.day] = { pm: { task: 'act_fansign', approach: 'face', members: [], time: '15:00', label: '팬사인회' } };
  s.phase = 'morning';
  return s;
}

describe('DEC-220 팬사인회', () => {
  it('쪽지 24칸 · 한 활동 안에서 겹치지 않음', () => {
    expect(SCENES.fansign.notes).toHaveLength(24);
    const s = signDay(), seen = new Set<number>();
    for (let n = 0; n < 8; n++) { s.activity!.fansigns = n; for (const note of fansignScene(s)!.notes) seen.add(note.index); }
    expect(seen.size).toBe(24);
  });
  it('세 장을 건네면 의욕만 조금 오르고, 방식은 오늘 일정만 바뀜', () => {
    const s = signDay();
    setFansignApproach(s, 'video');
    expect(s.activity!.sched[s.day]!.pm!.approach).toBe('video');
    const before = s.members.map((m) => ({ ...m.state }));
    const money = s.company.balance;
    for (let i = 0; i < 3; i++) expect(giveNote(s, 'T01')?.line).toBeTruthy();
    expect(giveNote(s, 'T01')).toBeUndefined();
    const m = s.members[0]!;
    expect(m.state.motivation - before[0]!.motivation).toBeGreaterThanOrEqual(0);
    expect(m.state.motivation - before[0]!.motivation).toBeLessThanOrEqual(3 * R.activity.fansignNote.match);
    expect(m.state.stamina).toBe(before[0]!.stamina);
    expect(s.members[1]!.state).toEqual(before[1]);
    expect(s.company.balance).toBe(money);
    const loaded = deserialize(serialize(s));
    expect(fansignScene(loaded)!.given).toBe(3);
    closeFansign(loaded);
    expect(fansignScene(loaded)).toBeUndefined();
  });
  it('이미 치른 날 · 다른 날은 뜨지 않음', () => {
    const s = signDay();
    s.processed.push('fansign:ran:' + s.day);
    expect(fansignScene(s)).toBeUndefined();
    const t = signDay(); t.day++;
    expect(fansignScene(t)).toBeUndefined();
  });
});

describe('DEC-220 공개된 날', () => {
  it.each([[80, 'hit'], [45, 'solid'], [10, 'quiet']] as const)('점수 %i → %s 화면이 한 번', (score, tier) => {
    const s = base();
    queueRelease(s, 'advert', 'T01', score);
    s.day += 2;
    publishDue(s);
    const scene = releaseScene(s)!;
    expect(scene.tier).toBe(tier);
    expect(Number.isFinite(scene.fans)).toBe(true);
    seeRelease(s, scene.key);
    expect(releaseScene(deserialize(serialize(s)))).toBeUndefined();
  });
  it('지난 지 오래된 공개는 다시 안 띄움', () => {
    const s = base();
    queueRelease(s, 'advert', 'T01', 80);
    s.day += 2; publishDue(s); s.day += 3;
    expect(releaseScene(s)).toBeUndefined();
  });
});

describe('DEC-220 섭외 메일', () => {
  function monthEnd() {
    const s = base();
    buildMonthReport(s, R, []);
    const rep = s.reports!.at(-1)!;
    for (const x of rep.sheets!) x.done = true;
    if (rep.topics) rep.submit = {} as never;
    closeNotebook(s, R);
    return s;
  }
  it('보고를 덮은 뒤에도 메일로 받고, 마지막 참여일부터는 지나감', () => {
    const s = monthEnd(), mail = castingMail(s)!;
    const row = () => postRows(s, R).find((r) => r.kind === 'casting')!;
    expect(row().state).toBe('need');
    expect(row().unread).toBe(true);
    markRowRead(s, row());
    expect(row().unread).toBe(false);
    expect(bookProject(s, mail.rep.month, s.members[0]!.id, 10)).toBe(true);
    expect(row().state).toBe('booked');
    const late = monthEnd();
    late.day = mail.until + 1;
    expect(castingMail(late)!.open).toBe(false);
    expect(bookProject(late, mail.rep.month, late.members[0]!.id, 10)).toBe(false);
  });
});

describe('DEC-220 시상식', () => {
  const aw = (prizes: string[], nominee?: boolean) => ({ year: 1, day: 1, award: 'V 어워즈', prize: prizes[0] ?? null, prizes, seen: false, nominee });
  it('받은 상은 하나씩, 후보 없던 해는 짧게', () => {
    expect(awardEntries([aw(['신인상', '인기상']), aw([], true), aw([], false)]).map((e) => [e.prize, e.short]))
      .toEqual([['신인상', false], ['인기상', false], [null, false], [null, true]]);
  });
  it('옛 저장(후보 기록 없음)은 봉투 화면', () => {
    expect(awardEntries([aw([])])[0]!.short).toBe(false);
    expect(pendingActivity(base())).toBeNull();
  });
});
