// 원본의 값 하나만 자리로 찾아 바꾸는 부품(tools/source-edit.mjs)
import { expect, it } from 'vitest';
// @ts-ignore 저장소 도구
import { canEdit, code, codeFits, cook, moved, nearOf, pick, putSource, voiceFits } from '../tools/source-edit.mjs';
// @ts-ignore 저장소 도구
import { codeTexts } from '../tools/event-tool/source.mjs';
import { fix } from '../src/dev/mine';

const RAW = '{ "list": [\n  {"id": "a", "say": ["네.", "네."], "n": 1.50 },\n\t{"id":"b","say":["네."],"on":true} ],\n "말": "그대로\\u2026" }\n', O = JSON.parse(RAW);
const row = (at: (string | number)[], v: unknown) => ({ at, was: pick(O, at), v, near: nearOf(O, at) });
const put = (raw: string, file: string, ...rows: unknown[]) => putSource(raw, file, rows) as { text: string; bad: unknown[] };

it('똑같은 글이 여럿이어도 적힌 자리만 바꾸고 다른 글자는 그대로다', () => {
  const r = put(RAW, 'data/x.json', row(['list', 0, 'say', 1], '응.\n"좋아"'), row(['list', 1, 'on'], false), row(['list', 0, 'n'], 2));
  expect(r.bad).toEqual([]);
  expect(r.text).toBe(RAW.replace('"네."], "n": 1.50', '"응.\\n\\"좋아\\""], "n": 2').replace('true', 'false'));
  expect(put(r.text, 'data/x.json', row(['list', 0, 'say', 1], '응.\n"좋아"')).text).toBe(r.text); // 다시 넣어도 그대로
});
it('원본이 달라졌거나 차례가 밀렸거나 종류가 다르면 아무것도 넣지 않는다', () => {
  const at = ['list', 0, 'say', 1], one = row(at, '응.');
  for (const raw of [RAW.replace('"네."], "n"', '"아뇨."], "n"'), RAW.replace('["네.", "네."]', '["앞줄", "네.", "네."]'), RAW.replace('"id": "a"', '"id": "새 줄"')]) expect(put(raw, 'data/x.json', one)).toEqual({ text: raw, bad: [one] });
  for (const v of [3, null, ['네.'], undefined]) expect(put(RAW, 'data/x.json', row(at, v)).bad.length).toBe(1);
  expect(put(RAW, 'data/x.json', row(['list', 0, 'n'], NaN)).bad.length).toBe(1);
  // 하나라도 못 넣으면 그 파일은 그대로
  expect(put(RAW, 'data/x.json', row(['말'], '바뀜'), { ...one, was: '없는 글' }).text).toBe(RAW);
});
it('코드에 적힌 글은 따옴표 안에서만 바뀌고 코드로 새지 않는다', () => {
  const src = "const a = '네.', b = \"네.\", c = `${a} 안녕 ${b}하세요`;\nconst d = <p className=\"x\">그래 &amp; 응</p>, e = '네.';\nif (a === '네.') go();\n";
  const list = codeTexts('src/ui/x.tsx', src) as { raw: string; nth: number; of: number; text: string; cmp: boolean }[];
  expect(list.map((x) => [x.text, x.nth, x.of, x.cmp])).toEqual([['네.', 0, 3, false], ['네.', 0, 1, false], [' 안녕 ', 0, 1, false], ['하세요', 0, 1, false], ['그래 & 응', 0, 1, false], ['네.', 1, 3, false], ['네.', 2, 3, true]]);
  const nasty = "'\"`${x}\\<b>{y}&\n끝";
  for (const x of list) {
    const v = code(x.raw, nasty), r = put(src, 'src/ui/x.tsx', { at: [x.nth, x.of], was: x.raw, v });
    expect(r.bad).toEqual([]);
    const now = codeTexts('src/ui/x.tsx', r.text) as typeof list; // 다시 읽어도 글의 수가 같고 그 글만 다르다
    expect(now.length).toBe(list.length);
    expect(now.filter((y, i) => y.text !== list[i]!.text).map((y) => y.text.replace(/\s/g, ''))).toEqual([nasty.replace(/\s/g, '')]);
    expect(cook(code(x.raw, x.text))).toBe(x.text);
  }
  for (const v of ["'a'+go()+'b'", "'a", '네.', "'a\nb'"]) expect(codeFits("'네.'", v)).toBe(false);
  for (const v of ['`${go()} 안녕 ${', '} `+go()+` ${']) expect(codeFits('} 안녕 ${', v)).toBe(false);
  expect(codeFits('>그래<', '>그래{go()}<')).toBe(false);
});
it('고칠 수 있는 파일은 자료 · 설정 · 게임 코드뿐이다', () => {
  for (const f of ['data/feed.json', 'config/rules.json', 'src/core/feed.ts', 'src/ui/week/A.tsx']) expect(canEdit(f)).toBe(true);
  for (const f of ['data/event-db.json', 'data/event-days.json', 'data/../package.json', 'src/../tools/x.ts', 'src/a/../../x.ts', 'package.json', 'tools/verify.mjs', '/etc/x.json']) expect(canEdit(f)).toBe(false);
});
it('테스트 플레이에도 고친 자료 값이 덮인다', () => {
  const src = { 'data/x.json': [row(['list', 0, 'say', 1], '응.')], 'config/rules.json': [{ at: ['a', 'n'], was: 1, v: 2 }] };
  expect((fix({ src }, 'x.json', 'list', structuredClone(O.list)) as typeof O.list)[0].say).toEqual(['네.', '응.']);
  expect(fix({ src }, 'config/rules.json', 'a', { n: 1 })).toEqual({ n: 2 });
  expect(fix({ src }, 'config/rules.json', 'a', { n: 5 })).toEqual({ n: 5 });
});
it('이름표도 그 칸 이름만 바뀌고, 이미 있는 이름으로는 못 바꾼다', () => {
  const raw = '{ "글 하나": ["글 하나"],\n "안": {"글 하나" : 1, "둘":2} }\n', key = (at: string[], v: string) => ({ key: true, at, was: at.at(-1), v });
  const r = put(raw, 'data/x.json', key(['글 하나'], '새 "글"'), key(['안', '글 하나'], '셋'));
  expect(r).toEqual({ text: raw.replace('{ "글 하나"', '{ "새 \\"글\\""').replace('{"글 하나" :', '{"셋" :'), bad: [] });
  expect(put(r.text, 'data/x.json', key(['글 하나'], '새 "글"')).text).toBe(r.text);
  for (const k of [key(['안', '글 하나'], '둘'), key(['안', '없음'], '셋'), key(['글 하나'], ' ')]) expect(put(raw, 'data/x.json', k).bad.length).toBe(1);
  expect(Object.entries(fix({ src: { 'data/x.json': [key(['안', '글 하나'], '셋')] } }, 'x.json', '안', { '글 하나': 1, 둘: 2 }) as object)).toEqual([['셋', 1], ['둘', 2]]);
});
it('글의 일부를 붙잡은 곳은 바뀐 만큼 따라간다', () => {
  const at = (was: string, v: string, part: string, cut?: boolean) => moved(was, v, was.indexOf(part), was.indexOf(part) + part.length, cut);
  expect(at('「돈 넣겠다는 데가 있어.」', '「돈 넣겠다는 곳이 있어.」', '돈 넣겠다는 데가 있어.')).toBe('돈 넣겠다는 곳이 있어.');
  expect(at('>변경 확정 · 인사<', '>새 글이에요<', '변경 확정', true)).toBe('새 글이에');
  expect(at('나 앞\n승 가운데 글\n나 뒤', '나 새 앞\n승 새 글\n나 새 뒤', '가운데 글')).toBe('새 글');
  expect(at('앞은 그대로 뒤만 바뀜', '앞은 그대로 끝', '앞은 그대로')).toBe('앞은 그대로');
});
it('말하는 사람 표시가 빠진 톡은 알아본다', () => {
  expect(voiceFits('승 네\n나 응', '승 아니요\n도 왜요')).toBe(true);
  for (const v of ['아니요', '승 네\n그래', '승 ']) expect(voiceFits('승 네\n나 응', v)).toBe(false);
  expect(voiceFits('29:승 네', '승 네')).toBe(false);
  expect(voiceFits('나 저 왔어요\n실 왜', '나 저예요\n실 응')).toBe(true);
  expect(voiceFits('나 저 왔어요\n실 왜', '새 글이에요\n실 응')).toBe(false);
  expect(voiceFits('3:_ @유자　나도', '3:_ 나도')).toBe(false);
  expect(voiceFits('3:_ @유자　나도', '3:_ @유자　너도')).toBe(true);
  for (const was of ['안 돼요', '나 먼저 갈게', '네']) expect(voiceFits(was, '그래')).toBe(true);
});
