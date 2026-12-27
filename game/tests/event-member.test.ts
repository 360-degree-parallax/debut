// 이벤트 툴 「멤버」의 고정 설정: 원본에서 읽은 값이 맞고, 원본이 바뀌면 따라가고, 표가 사라지면 무엇이 없는지 알린다.
import { describe, expect, it } from 'vitest';
import { act, enterMain, F, newStoryGame } from '../src/game';
import { DB, read } from '../src/core/stat';
import { beginTutorialB } from '../src/core/tutorial-b';
// @ts-ignore 저장소 도구
import { memberSettings } from '../tools/event-tool/member-data.mjs';
import bible from '../../00-bible/02-character.md?raw';
import profileData from '../data/roster-profile.json';

const json = (_name: string) => JSON.parse(JSON.stringify(profileData));
const IDS = ['T01', 'T02', 'T03', 'T20'];

describe('멤버 고정 설정', () => {
  const now = memberSettings();
  it('네 명의 값이 원본과 같다', () => {
    expect(now.problems).toEqual([]);
    for (const id of IDS) {
      const got = now.members[id], p = json('roster-profile').members.find((m: { id: string }) => m.id === id);
      for (const k of ['birthday', 'hometown', 'likes', 'dislikes', 'hobbies', 'specialty', 'concept']) expect(got[k]).toEqual(p[k]);
      for (const k of ['family', 'training', 'path', 'survival', 'one', 'dream']) for (const s of got[k].split(/(?<=\.) /)) expect(bible.replaceAll('**', '')).toContain(s);
      expect(got.traits).toHaveLength(5);
      expect(got.calls).toHaveLength(3);
      expect(got.pairs).toHaveLength(3);
      expect(got.art.base).toBe(`roster/pixel/member/${id}-base-A0.webp`);
    }
    expect(IDS.map((id) => now.members[id].height)).toEqual([185, 188, 177, 181]);
  });
  it('작가에게 하는 말은 빠진다', () => {
    expect(now.members.T01.dream).not.toContain('유지한다');
    expect(now.members.T03.dream).not.toContain('구분한다');
  });
  it('게임 자료와 바이블의 키가 어긋나면 실패가 아니라 알림', () => {
    const profile = json('roster-profile');
    profile.members.find((m: { id: string }) => m.id === 'T20').height = 177;
    const r = memberSettings({ 'data/roster-profile.json': profile });
    expect(r.problems).toEqual([]);
    expect(r.notes.join()).toContain('안준희');
    expect(r.members.T20.height).toBe(181);
  });
  it('원본이 바뀌면 따라간다', () => {
    const r = memberSettings({ '00-bible/02-character.md': bible.replace('2년 8개월', '3년 1개월') });
    expect(r.members.T01.training).toBe('3년 1개월');
  });
  it('표나 칸이 사라지면 어느 값인지 알린다', () => {
    const gone = memberSettings({ '00-bible/02-character.md': bible.replace('누적 연습 기간', '연습') }).problems.join('\n');
    expect(gone).toContain('표승재 연습 기간');
    expect(gone).toContain('안준희 가족');
    const profile = json('roster-profile');
    delete profile.members[0].specialty;
    expect(memberSettings({ 'data/roster-profile.json': profile }).problems.join()).toContain('표승재 특기');
  });
});

/** 첫날(B)을 여는 새 게임. startValues가 여기서 처음 값을 넣는다 */
function fresh() {
  const s = newStoryGame(12345);
  act.tut.nameManager(s, '한결'); act.tut.gender(s, 'm');
  act.tut.choose(s, 'd1.pro-b', 'nerve'); act.tut.finishPrologue(s);
  beginTutorialB(s, F);
  return s;
}
it('툴에서 고친 처음 값은 새 게임에 들어가고, 하던 게임은 그대로다', () => {
  const was = DB.start as Record<string, Record<string, number>>, kept = { ...was };
  const before = fresh(), old = read(before, 'T01', 'rapport')!, other = read(before, 'T02', 'rapport');
  was.T01 = { ...was.T01, rapport: old + 9 };
  try {
    const after = fresh();
    expect(read(after, 'T01', 'rapport')).toBe(old + 9);
    expect(read(after, 'T02', 'rapport')).toBe(other);
    expect(read(before, 'T01', 'rapport')).toBe(old);
  } finally {
    for (const k of Object.keys(was)) delete was[k];
    Object.assign(was, kept);
  }
});
