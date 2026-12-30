// 활동 카드 그림 대응표(data/activity-art.json) + 주간표 일정 변경 손실 미리 보기(core/studio-loss.ts).
import { describe, expect, it } from 'vitest';
import table from '../data/activity-art.json';
import manifest from '../public/activity-cards/manifest.json';
import { activityArt } from '../src/core/activity-art';
import { cardArtPath } from '../src/core/cardboard';
import { artList, hasArt } from '../src/art';
import { act, newStoryGame, R } from '../src/game';
import { ensureHand } from '../src/core/hand';
import { changeLoss } from '../src/core/studio-loss';
import { draft, routine, rest, solo } from '../src/core/studio';
import { taskDef, TASKS, FIXED_TASKS, ACT_TASKS } from '../src/core/tasks';

const FILES = Object.keys(import.meta.glob(['../public/activity-cards/*.webp', '!../public/activity-cards/*.sm.webp'])).map((f) => f.replace('../public/', ''));
const all = hasArt;

describe('활동 카드 그림 대응표', () => {
  it('그림 87장 + 대응표의 번호가 실제 파일 · 이름표(manifest)와 맞음', () => {
    const codes = new Set(manifest.map((m) => m.code));
    expect(codes.size).toBe(87);
    expect(FILES.length).toBe(87);
    const small = import.meta.glob('../public/activity-cards/*.sm.webp');
    for (const m of manifest) {
      expect(FILES).toContain(table.dir + '/' + m.src);
      expect(small).toHaveProperty(['../public/activity-cards/' + m.code + '.sm.webp']);
    }
    for (const e of table.entries) {
      expect(codes.has(e.code), e.code).toBe(true);
      expect(FILES.includes(`${table.dir}/${e.code}.webp`), e.code).toBe(true);
    }
  });
  it('대응된 업무 · 방식은 실제 업무 틀에 있음, 같은 줄 중복 금지 · 표정 · 파트 · 합동 연습과 리허설만 그림 공유', () => {
    const seen = new Set<string>(), codes = new Set<string>();
    for (const e of table.entries as { code: string; task: string; approach?: string }[]) {
      const t = taskDef(e.task);
      expect(t, e.task).toBeTruthy();
      if (e.approach) expect(t!.approaches.some((a) => a.id === e.approach), `${e.task}:${e.approach}`).toBe(true);
      const key = e.task + ':' + (e.approach ?? '');
      expect(seen.has(key)).toBe(false); seen.add(key);
      if (e.task.startsWith('slot_')) continue; // 시간대별 행동은 기존 그림을 같이 쓴다. 짝은 아래 검사가 고정한다
      if (e.code !== 'T04' && e.code !== 'T08' && e.code !== 'T11' && e.code !== 'A04') expect(codes.has(e.code)).toBe(false);
      codes.add(e.code);
    }
  });
  it('일반 · 고정 · 활동기 업무의 모든 방식에 카드 그림이 연결된다', () => {
    for (const task of [...TASKS, ...FIXED_TASKS, ...ACT_TASKS]) {
      for (const a of task.approaches) expect(activityArt(task.id, a.id, all), task.id + ':' + a.id).toBeTruthy();
    }
  });
  it('시간대별 행동 22종은 제작 지시서가 정한 그림을 쓴다', () => {
    const pairs = { photo: 'C01', sound: 'S03', hello: 'D13', dance: 'C06', local: 'S10', sign: 'A12', edit: 'M03', review: 'S06', walk: 'S09', live: 'C08', extra: 'S07', talk: 'H01', out: 'D15', sleep: 'D14', radio: 'D06', audition: 'D08', film: 'D11', letter: 'D12', fit: 'D03', demo: 'D10', meal: 'D05', listen: 'D07' };
    for (const [id, code] of Object.entries(pairs)) expect(activityArt(`slot_${id}`, 'standard', all), id).toBe(`activity-cards/${code}.webp`);
    expect(table.entries.filter((e) => e.task.startsWith('slot_'))).toHaveLength(22);
  });
  it('방식 줄이 먼저, 없으면 업무 줄, 표에 없으면 null · 파일이 없으면 null', () => {
    expect(activityArt('train_solo', 'vocal', all)).toBe('activity-cards/T01.webp');
    expect(activityArt('train_solo', 'rap', all)).toBe('activity-cards/T03.webp');
    expect(activityArt('train_solo', 'weak', all)).toBe('activity-cards/T12.webp');
    expect(activityArt('care_clinic', 'phone', all)).toBe('activity-cards/H06.webp');
    expect(activityArt('lesson_ext', 'dance', all)).toBe('activity-cards/T13.webp');
    expect(activityArt('practice_group', 'routine', all)).toBe('activity-cards/T11.webp');
    expect(activityArt('pr_statement', 'apology', all)).toBe('activity-cards/M11.webp');
    expect(activityArt('train_team4', null, all)).toBe('activity-cards/T11.webp');
    expect(activityArt('lesson_ext', 'vocal', all)).toBe('activity-cards/T10.webp');
    expect(activityArt('pr_fan', 'letter', all)).toBe('activity-cards/C09.webp');
    expect(activityArt('pr_fan', null, all)).toBe('activity-cards/C08.webp');
    expect(activityArt('unknown', null, all)).toBeNull();
    expect(activityArt('train_solo', 'vocal', () => false)).toBeNull();
  });
  it('카드판 그림 길: 표 그림 → 없으면 예전 길(업무 그림 → 영역 그림 → null)', () => {
    expect(cardArtPath('train_solo', '실력', all, 'dance')).toBe('activity-cards/T02.webp');
    expect(cardArtPath('train_solo', '실력', (p) => p === 'cards/area-skill.png', 'weak')).toBe('cards/area-skill.png');
    expect(cardArtPath('ext_fee', '대외', () => false, 'accept')).toBeNull();
  });
  it('그림 폴더가 그림 목록(virtual:art 같은 규칙)에 들어감', () => {
    expect(artList().filter((p) => p.startsWith('activity-cards/')).length).toBe(87);
  });
});

function setup(day = 7) {
  const s = newStoryGame(3);
  act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
  s.day = day; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning'; ensureHand(s, R);
  return s;
}

describe('일정 바꾸기 전 잃는 것 미리 보기', () => {
  it('개인 연습을 빼면: 예정 · 성장 · 낸 돈 없음 · 같은 일정 횟수가 실제 달력에서', () => {
    const s = setup(7); // 2주차 첫날
    const w = draft(s, R);
    const a = solo('T01'), b = solo('T02');
    w.calendar[3] = a; w.calendar[4] = { ...a };
    const v = changeLoss(s, w, R, a, null, 3);
    const ids = v.lines.map((l) => l.id);
    expect(ids).toContain('gone'); expect(ids).toContain('paid'); expect(ids).toContain('same');
    expect(v.lines.find((l) => l.id === 'same')!.vars).toEqual({ A: 2, B: 1 });
    expect(v.lines.find((l) => l.id === 'gone')!.vars.대상).toBe(s.members.find((m) => m.id === 'T01')!.name);
    expect(v.any).toBe(true);
    // 같은 업무 · 같은 방식으로 바꾸면 횟수는 그대로
    expect(changeLoss(s, w, R, a, { ...b, approach: a.approach, members: ['T02'] }, 3).lines.some((l) => l.id === 'same')).toBe(false);
  });
  it('새 일정이 비용을 들이면 알림 줄이 붙고, 기력 알림 줄은 없음(값은 jobCost)', () => {
    const s = setup(7);
    const w = draft(s, R);
    w.calendar[4] = routine();
    const lines = changeLoss(s, w, R, routine(), { task: 'care_clinic', approach: 'together', members: ['T01'] }, 4).lines;
    expect(lines.find((l) => l.id === 'costNew')?.vars.n).toBe(R.support.clinic.cost);
    expect(lines.some((l) => (l.id as string) === 'energyNew')).toBe(false);
  });
  it('휴식을 둘에서 하나로 줄이면 「이번 주 목표」 줄이 뜸(회복 목표)', () => {
    const s = setup(7);
    const w = draft(s, R, 2);
    w.goal = 2; w.calendar = { 3: rest(), 5: rest() };
    expect(changeLoss(s, w, R, rest(), routine(), 5).lines.some((l) => l.id === 'goal')).toBe(true);
    w.calendar = { 3: rest(), 5: rest(), 6: rest() };
    expect(changeLoss(s, w, R, rest(), routine(), 5).lines.some((l) => l.id === 'goal')).toBe(false);
  });
  it('오늘 일정(칸 없음)은 같은 일정 · 목표 줄이 없음', () => {
    const s = setup(7);
    const w = draft(s, R);
    const ids = changeLoss(s, w, R, w.jobs[0]!, null).lines.map((l) => l.id);
    expect(ids).not.toContain('same'); expect(ids).not.toContain('goal');
  });
});
