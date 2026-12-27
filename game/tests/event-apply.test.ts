// 이벤트 툴에서 저장한 파일을 게임 자료에 넣기(tools/event-apply.mjs). 임시 폴더에 작은 저장소를 만들어 넣어 본다.
import { afterEach, beforeEach, expect, it } from 'vitest';
// @ts-ignore 저장소 도구
import { apply, format, oldIds, open, swap, titleOf } from '../tools/event-apply.mjs';
import { fix } from '../src/dev/mine';
import db from '../data/event-db.json';
import plan from './fixtures/event-plan.json';

type Any = any;
const load = (name: string): Promise<Any> => import(/* @vite-ignore */ name); // tsconfig에 node 형식이 없어 이름을 변수로
const { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } = await load('node:fs');
const { join } = await load('node:path'), { tmpdir } = await load('node:os'), { gzipSync } = await load('node:zlib');
/** 이야기가 바뀌어도 이 시험은 그대로이게 정해 둔 자료를 쓴다. 글 자료의 줄 모양은 게임 파일과 같다 */
const FILES: Record<string, string> = {
  'event-db.json': format(Object.fromEntries(Object.entries(db).map(([k, v]) => [k, k === '_about' ? v : {}]))), 'event-days.json': format({ _about: '배치', scenes: plan.scenes }),
  'link-events.json': '{\n "events": [\n  {\n   "id": "rice",\n   "lines": [\n      [\n       "T20",\n       "태건 형이 아침 해 준대요 드실 분"\n      ],\n      [\n       "T03",\n       "저요"\n      ]\n   ]\n  }\n ]\n}\n',
  'series-80.json': '[\n {\n  "id": "PP80-S01",\n  "text": "오늘 연습 영상 가져왔어요\\n뒤에 태건이 형 자는 거 아니에요\\n제가 확인했어요",\n  "comments": ["태건　저 안 잤어요", "저요"]\n }\n]',
};
let root = '', was: Record<string, string> = {};
const inbox = (name = '') => join(root, '04-scenario/event-inbox', name), data = (name: string): string => readFileSync(join(root, 'game/data', name), 'utf8');
const put = (part: Any, name = '2026-12-27-1530-승재의-첫-녹음.json') => { writeFileSync(inbox(name), typeof part === 'string' ? part : JSON.stringify(part)); return inbox(name); };
const now = () => Object.fromEntries(Object.keys(FILES).map((n) => [n, data(n)]));
/** 넣고 난 뒤 달라진 줄: -뺀 줄 · +더한 줄(쉼표는 빼고 본다) */
function diff(name: string) {
  const [a, b] = [was[name]!, data(name)].map((t) => t.split('\n').map((l) => l.replace(/,$/, '')));
  return [...a!.filter((l) => !b!.includes(l)).map((l) => '-' + l.trim()), ...b!.filter((l) => !a!.includes(l)).map((l) => '+' + l.trim())];
}
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'event-apply-'));
  mkdirSync(inbox(), { recursive: true }); mkdirSync(join(root, 'game/data'), { recursive: true });
  writeFileSync(inbox('README.md'), '설명');
  for (const [name, text] of Object.entries(FILES)) writeFileSync(join(root, 'game/data', name), text);
  was = now();
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

const say = { c: 'say', who: 'T01', text: '준비됐어요' };
const stats = { 'v.a1': { name: '녹음 결과', who: 'team', type: 'num', init: 0, min: 0, max: 100 } };
const events = { 'e.k1': { title: '첫 녹음', kind: '장면', who: ['T01'], cmds: [say, { c: 'set', stat: 'v.a1', who: 'team', op: '=', a: { rand: [1, 100] } }] } };
const days = { 'e.k1': { map: 'm.p2', lane: '첫째 주', order: 10, spot: 'night' } };
const mine = { stats, maps: { 'm.p2': { name: '일본 활동', lanes: ['첫째 주'] } }, events, days, start: { T01: { vocal: 40 } }, marks: { 'INC/sick#main': { if: { stat: 'v.a1', who: 'team', min: 5 } } }, lines: { 'd1.greet': [{ at: '표승재　안녕하세요', add: ['표승재　안녕'] }] }, texts: {} };
const reasons = (r: Any) => r.failed.flatMap((x: Any) => x.bad.map((b: Any) => b.text)).join('\n');

it('지표 · 맵 · 이벤트 · 배치 · 고친 줄이 한 줄씩 들어가고 받은 파일은 없어진다', () => {
  const first = was, r = apply(root, [put(mine)]);
  expect(r.failed).toEqual([]);
  expect(diff('event-days.json')).toEqual(['+"e.k1": ' + JSON.stringify(days['e.k1'])]);
  expect(diff('event-db.json').filter((l) => l.startsWith('+"') && !l.endsWith('{'))).toEqual([['v.a1', stats['v.a1']], ['m.p2', mine.maps['m.p2']], ['e.k1', events['e.k1']], ['T01', mine.start.T01], ['INC/sick#main', mine.marks['INC/sick#main']], ['d1.greet', mine.lines['d1.greet']]].map(([k, v]) => `+${JSON.stringify(k)}: ${JSON.stringify(v)}`));
  expect(readdirSync(inbox())).toEqual(['README.md']);
  expect(r.done[0].rows).toContain('이벤트: 첫 녹음');
  // 다시 넣어도 그대로
  const once = now(); apply(root, [put(mine)]);
  expect(now()).toEqual(once);
  // 이어서 하나만 고치면 그 줄만 바뀌고, null이면 그 줄만 없어진다
  was = once;
  apply(root, [put({ stats: { 'v.a1': { ...stats['v.a1'], max: 50 } } })]);
  expect(diff('event-db.json')).toEqual([`-"v.a1": ${JSON.stringify(stats['v.a1'])}`, `+"v.a1": ${JSON.stringify({ ...stats['v.a1'], max: 50 })}`]);
  apply(root, [put(Object.fromEntries(Object.entries(mine).map(([k, v]) => [k, Object.fromEntries(Object.keys(v).map((id) => [id, null]))])))]);
  expect(now()).toEqual(first);
});

it('있던 장면을 옮기면 그 줄만 제자리에서 바뀐다', () => {
  const row = { day: 7, spot: 'end', time: '17:00', title: '저 오늘 달라진 거 없어요?' };
  expect(apply(root, [put({ days: { 'w2.brow': row } })]).failed).toEqual([]);
  expect(diff('event-days.json')).toHaveLength(2);
  expect(Object.keys(JSON.parse(data('event-days.json')).scenes)).toEqual(Object.keys(JSON.parse(was['event-days.json']!).scenes));
  expect(data('event-db.json')).toBe(was['event-db.json']);
});

it('본편이 아닌 글은 그 글자만 바뀐다', () => {
  const texts = { 'link-events.json': [['태건 형이 아침 해 준대요 드실 분', '형이 "아침" 해 준대요\t드실 분?']], 'series-80.json': [['뒤에 태건이 형 자는 거 아니에요', '뒤에 태건이 형 있어요'], ['저 안 잤어요', '저 잤어요']] };
  expect(apply(root, [put({ texts })]).failed).toEqual([]);
  expect(diff('link-events.json')).toEqual(['-"태건 형이 아침 해 준대요 드실 분"', '+"형이 \\"아침\\" 해 준대요\\t드실 분?"']);
  expect(data('series-80.json')).toBe(was['series-80.json']!.replace('뒤에 태건이 형 자는 거 아니에요', '뒤에 태건이 형 있어요').replace('저 안 잤어요', '저 잤어요'));
  for (const [name, pairs] of Object.entries(texts)) expect(JSON.parse(data(name)), '테스트 플레이에서 본 것과 같다').toEqual(fix({ texts: { [name]: pairs as [string, string][] } }, name, '', JSON.parse(was[name]!)));
  const once = now(); apply(root, [put({ texts })]);
  expect(now()).toEqual(once);
  expect(reasons(apply(root, [put({ texts: { 'link-events.json': [['게임에 없는 글', '새 글']] } })]))).toContain('고칠 글을 찾지 못했어요');
});

it('글을 찾을 때 적힌 모양을 그대로 지킨다', () => {
  const raw = '{ "가" : ["\\uac00\\u2026 \\"나\\"\\/", "표승재\\u3000다|라",\n\t"마\\n바", "사", "사"], "아":"아" }';
  expect(swap(raw, '가… "나"/', '가\n나')).toBe(raw.replace('\\uac00\\u2026 \\"나\\"\\/', '가\\n나'));
  expect(swap(raw, '다', '다음')).toBe(raw.replace('다|라', '다음|라'));
  expect(swap(raw, '마', '$&')).toBe(raw.replace('마', () => '$&'));
  expect(swap(raw, '사', '새')).toBeNull(); // 두 번 나옴
  expect(swap(raw, '없음', '새')).toBeNull();
  expect(swap(raw, '없음', '라')).toBe(raw); // 이미 바뀜
  expect(swap(raw, '아', '자')).toBe(raw.replace('"아" }', '"자" }')); // 칸 이름은 두고 값만
  const twice = swap(raw, '바', '바\n바다')!; // 새 글 안에 옛 글이 들어 있어도 한 번만
  expect(swap(twice, '바', '바\n바다')).toBe(twice);
});

it('줄여서 보낸 파일도 읽는다', () => {
  const zip = gzipSync(JSON.stringify(mine)).toString('base64url');
  expect(zip.startsWith('H4sI')).toBe(true);
  expect(open(zip.replace(/(.{80})/g, '$1\n') + '\n')).toEqual(mine);
  expect(apply(root, [put(zip)]).failed).toEqual([]);
  expect(JSON.parse(data('event-db.json')).events).toEqual(events);
});

it('문제가 있는 파일만 두고 나머지를 넣는다', () => {
  const bad = put({ ...mine, events: { 'e.k1': { ...events['e.k1'], cond: { stat: 'v.gone', who: 'team', min: 1 } } } }, '1.json'), good = put(mine, '2.json'), more = put({ stats: { 'v.a1': null } }, '3.json');
  const r = apply(root, [bad, good, more]);
  expect(r.failed.map((x: Any) => [x.file, x.bad.map((b: Any) => b.name)])).toEqual([[bad, ['첫 녹음']], [more, ['첫 녹음', 'INC/sick#main']]]); // 앞에서 넣은 파일이 쓰는 지표는 못 지운다
  expect(readdirSync(inbox()).sort()).toEqual(['1.json', '3.json', 'README.md']);
  expect(JSON.parse(data('event-db.json')).events).toEqual(events);
});

it('게임에 없는 이벤트나 답을 가리키면 넣지 않는다', async () => {
  const old = await oldIds();
  const to = (cond: Any) => put({ stats, events: { 'e.k1': { ...events['e.k1'], cond } } });
  expect(reasons(apply(root, [to({ ev: 'INC/없는것' })], old))).toContain('지운 이벤트를 가리키고');
  expect(reasons(apply(root, [to({ ev: 'WEEKEND/invite', ans: '없는답' })], old))).toContain('지운 답을 가리키고');
  expect(now()).toEqual(was);
  expect(apply(root, [to({ ev: 'WEEKEND/invite', ans: 'yes' })], old).failed).toEqual([]);
});

it('모르는 모양과 다른 파일을 가리키는 것은 받지 않는다', () => {
  writeFileSync(join(root, 'secret.json'), '{"a":"b"}');
  symlinkSync(join(root, 'secret.json'), inbox('link.json'));
  const text = [['b', 'c']];
  const cases: [Any, string][] = [['{', '읽지 못했어요'], ['H4sIxxxx', '읽지 못했어요'], [[], '저장한 파일이 아니에요'], ['null', '저장한 파일이 아니에요'], [{ a: {} }, '없는 칸'], [{ events: [] }, '없는 칸'],
    ['{"stats":{"__proto__":{"name":"x"}}}', '쓸 수 없는 이름'], ['{"__proto__":{}}', '없는 칸'], [{ events: { '../x': null } }, '쓸 수 없는 이름'], [{ texts: { '../../secret.json': text } }, '쓸 수 없는 이름'],
    [{ texts: { 'none.json': text } }, '고칠 수 없는 파일'], [{ texts: { 'event-db.json': text } }, '고칠 수 없는 파일'], [{ texts: { 'link-events.json': [['저요']] } }, '모양이 맞지 않아요'], [{ texts: { 'link-events.json': [['저요', '']] } }, '모양이 맞지 않아요'], [{ events: { 'e.k1': 1 } }, '모양이 맞지 않아요']];
  for (const [part, why] of cases) expect(reasons(apply(root, [put(part)])), JSON.stringify(part)).toContain(why);
  expect(reasons(apply(root, [inbox('link.json'), inbox('none.json')]))).toBe('파일을 읽지 못했어요. 이벤트 툴에서 다시 저장해 주세요.\n'.repeat(2).trim());
  expect(now()).toEqual(was);
  expect(readFileSync(join(root, 'secret.json'), 'utf8')).toBe('{"a":"b"}');
});

it('받는 곳 밖에 있는 파일은 넣고도 지우지 않는다', () => {
  const file = join(root, 'mine.json');
  writeFileSync(file, JSON.stringify(mine));
  expect(apply(root, [file]).done).toHaveLength(1);
  expect(existsSync(file)).toBe(true);
});

it('파일 이름에서 커밋 제목을 뽑는다', () => {
  expect(titleOf(['/a/2026-12-27-1530-승재의-첫-녹음.json'])).toBe('승재의 첫 녹음');
  expect(titleOf(['2026-12-27-1530-승재의-첫-녹음.json'.normalize('NFD'), 'b.json', 'c.json'])).toBe('승재의 첫 녹음 외 2개');
  expect(titleOf(['2026-12-27-1530.json'])).toBe('고친 내용');
  expect(titleOf(['a\n::add-mask::"$(x)" @b.json'])).toBe('a add mask x b');
});
