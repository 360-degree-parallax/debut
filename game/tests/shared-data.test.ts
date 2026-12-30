// 앞 시험 파일이 바꾼 이벤트 자료가 다음 파일로 넘어가지 않는지 본다(setup-bond.ts · shared-data.ts).
import { expect, it } from 'vitest';
import days from '../data/event-days.json';
import { DB } from '../src/core/stat';
import { restore } from './shared-data';

it('지우거나 바꾸거나 통째로 갈아 끼운 이벤트 자료가 차례까지 처음대로 돌아온다', () => {
  const now = () => JSON.stringify([DB, days]), was = now(), lines = DB.lines, scenes = days.scenes as Record<string, unknown>;
  const keys = Object.keys(DB.marks), first = keys[0]!, mark = DB.marks[first]!;
  expect(keys.length).toBeGreaterThan(100);
  const back = () => { expect(now()).not.toBe(was); restore('event-db', DB); restore('event-days', days); expect(now()).toBe(was); };
  for (const k of keys) delete DB.marks[k];
  back();
  delete DB.marks[first]; DB.marks[first] = mark; // 값은 같고 차례만 뒤로
  back();
  DB.marks = { ...DB.marks, 'INC/x#main': {} };
  back();
  DB.marks[first]!.fx = { a: [] };
  back();
  for (const k of Object.keys(DB.lines)) delete DB.lines[k];
  for (const k of Object.keys(scenes)) delete scenes[k];
  back();
  // 자료를 들고 있는 모듈이 있어 묶음 객체는 그대로다
  expect(DB.lines).toBe(lines);
  expect(days.scenes).toBe(scenes);
});
