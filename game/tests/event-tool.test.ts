// 이벤트 툴에 실리는 자료(tools/event-tool/build.mjs). 한 번 만들어 모든 시험이 함께 쓴다.
import { afterAll, expect, it } from 'vitest';
// @ts-ignore 저장소 도구
import { swap } from '../tools/event-apply.mjs';
// @ts-ignore 저장소 도구
import { LOCKED } from '../tools/event-lock.mjs';
// @ts-ignore 저장소 도구
import { check } from '../tools/event-tool/check-db.mjs';
import { contacts } from '../src/core/contact-book';
import { debutEpisode, debutRooms } from '../src/core/contact-debut';
import { monthEpisode, monthRooms } from '../src/core/contact-month';
import { sunday } from '../src/core/day7';
import { lineText, optionText } from '../src/core/event-edits';
import type { GameState } from '../src/core/model';
import { DB } from '../src/core/stat';
import { sceneScript, tutScene } from '../src/core/tutscene';
import { WEEK1_FLAG, WEEK4_FLAG, WEEK8_FLAG } from '../src/core/weekly-prologue';
import { monday } from './week1';

type Any = any;
const load = (name: string): Promise<Any> => import(/* @vite-ignore */ name); // tsconfig에 node 형식이 없어 이름을 변수로
const { execFileSync } = await load('node:child_process'), { readFileSync } = await load('node:fs');
type At = string | number | undefined;
type Row = [who: string, text: string, only?: string, at?: At];
interface Beat { id: string; lines: Row[]; ask?: { id: string; label: string; at?: At; lines?: Row[] }[]; after?: Row[] }
interface Ev { id: string; title: string; day?: [number, number]; old?: boolean; beats: Beat[] }
// 추출기는 게임을 따로 묶어 돌리므로 다른 프로그램으로 부른다
const made: { bad: string[]; html: string; script: string; styles: string[] } = JSON.parse(execFileSync('node', ['--input-type=module', '-e', "const b = await import('./tools/event-tool/build.mjs'); process.stdout.write(JSON.stringify({ bad: b.problems(), html: b.page(), script: b.SCRIPT, styles: b.STYLES }))"], { encoding: 'utf8', maxBuffer: 1e8 }));
const parts = made.html.split(/<script[^>]*>|<\/script>/), D: Any = JSON.parse(parts[1]!), events: Ev[] = D.events;
/** 툴이 보여 주는 차례대로 [글, 고칠 자리]. 답은 이름 다음에 딸린 줄 */
const rows = (e: Ev): [string, At][] => e.beats.flatMap((b) => [...b.lines, ...(b.ask ?? []).flatMap((o): Row[] => [['', o.label, '', o.at], ...(o.lines ?? [])]), ...(b.after ?? [])]).map((l) => [l[1], l[3]]);

const was = structuredClone(DB.lines), put = (lines: typeof was) => { for (const id of Object.keys(DB.lines)) delete DB.lines[id]; Object.assign(DB.lines, lines); };
afterAll(() => put(was));

it('겹친 id · 끊어진 조건 · 빈 글 · 빠진 이벤트가 없다', () => {
  expect(made.bad).toEqual([]);
  expect(events.length).toBeGreaterThan(2600);
  expect(events.filter((e) => !/^[\p{L}\d][\p{L}\d+./:_|#-]*$/u.test(e.id)).map((e) => e.id)).toEqual([]); // event-apply가 받는 이름
  expect(check(D.db, D.days)).toEqual([]);
});

it('한 파일로 열린다: 자료의 글이 화면 코드를 끊지 않는다', () => {
  expect(parts).toHaveLength(7); // 이벤트 자료 하나, 원본 하나, 코드 하나
  expect(made.html).toContain(made.script); // 묶은 화면 코드가 통째로 들어간다
  expect(made.script).toContain('window.TOOL');
  expect(made.styles[0]).toBe('app.css');
  for (const f of made.styles) expect(made.html).toContain(readFileSync(`tools/event-tool/${f}`, 'utf8'));
});

it('시작값은 새 게임의 값이다', () => {
  const s = monday(), of = (id: string) => D.members.find((m: Any) => m.id === id).start;
  expect([of('T01').vocal, of('T01').stamina]).toEqual([37, 100]);
  for (const m of s.members) expect(of(m.id)).toMatchObject(m.skills);
  expect(D.stats.find((x: Any) => x.id === 'balance').init).toBe(s.company.balance);
});

it('옮기거나 조건을 걸 수 없는 까닭은 해요체 한 문장이다', () => {
  expect(Object.values<string>(D.lock).filter((t) => !/^[^.]+요\.$/.test(t))).toEqual([]);
});

it('번호가 붙은 글은 그 자료 파일에서 정말 바꿀 수 있다', () => {
  const by = new Map<number, Set<string>>(), raw: string[] = D.files.map((f: string) => readFileSync('data/' + f, 'utf8'));
  for (const e of events) for (const [t, at] of rows(e)) if (typeof at === 'number') by.set(at, (by.get(at) ?? new Set()).add(t));
  expect(by.size).toBe(D.files.length);
  const bad: string[] = [];
  for (const [i, set] of by) {
    const list = [...set];
    for (const t of new Set([list[0]!, list[list.length >> 1]!, list.at(-1)!])) {
      const next = swap(raw[i]!, t, '고친 글');
      if (!next || next === raw[i] || next.length !== raw[i]!.length - JSON.stringify(t).length + JSON.stringify('고친 글').length) bad.push(`${D.files[i]} ${t}`);
    }
  }
  expect(bad).toEqual([]);
});

/** 앞에서 한 일에 따라 글이 달라지는 장면: 그 판을 만드는 법 */
const talk = (id: string, room: string, chosen: string[], text: string) => (s: GameState) => { (s.chat ??= { threads: [] } as never).threads.push({ id, tpl: '', room, kind: 'member', members: [room], at: 0, lines: [{ from: room, kind: 'photo', text, at: 0 }], turn: -1, status: 'done', chosen, vars: {}, read: true } as never); };
const answered = (a: 'yes' | 'no') => (s: GameState) => { s.firstWeek08!.practiceAnswer = a; }, both = [answered('yes'), answered('no')];
const OTHER: Record<string, ((s: GameState) => void)[]> = {
  'w2.brow': both, 'w02.lesson': both, 'w02.monitor': both, 'd1.greet': [(s) => { delete s.opening!.t4!.flags!['s:w1.wrong']; }], 'd4.first-T01': [(s) => { s.opening!.t4!.flags!['s:d3.files'] = '1'; }],
  w08: ['seat', 'check'].map((a) => talk('intro:d7.ticket', 'T20', [a], sunday.photo)), w09: [talk('x', 'T02', [], '그만둔 사람들은')],
};
it('이어지는 긴 이야기의 답은 게임이 적는 대목에 있다', () => {
  // 게임은 묻는 자리의 번호로 적는다(story-mark.ts threadKey). 툴의 대목 이름이 다르면 「이 답을 고름」 조건과 더한 지표가 안 먹는다
  const books: [string, Record<string, string>[]][] = [...Object.keys(contacts), ...Object.keys(monthRooms)].map((id) => [id, [{}]]);
  for (const id of Object.keys(debutRooms)) books.push([id, [{}, { full: '1' }, { prerec: '1' }, { replay: '1' }]]);
  for (const [id, vars] of books) for (const v of vars) {
    const { parts } = debutRooms[id] ? debutEpisode(id, v) : monthRooms[id] ? monthEpisode(id, v) : contacts[id]!, beats = events.find((e) => e.id === 'CONTACT/' + id)!.beats;
    parts.forEach((p, k) => { if (p.answers) expect(beats.find((b) => b.id === 'p' + k)?.ask?.map((o) => o.id), `${id} ${k}`).toEqual(p.answers.map((_, i) => 'a' + i)); });
  }
});

it('본편 장면은 툴에 나온 줄을 모두 고칠 수 있고, 고친 글이 게임에 나온다', () => {
  const bad: string[] = []; let scenes = 0, lines = 0;
  for (const e of events) {
    const id = e.id.slice(4), sc = e.id.startsWith('TUT/') && !e.old && tutScene(id), all = rows(e).filter(([, at]) => typeof at === 'string') as [string, string][];
    if (!sc || !all.length) continue;
    // 툴(app/data.mjs의 baseView)과 똑같이 차례를 세고, 같은 줄이 여럿이면 뒤에서부터 넣는다
    const seen = new Map<string, number>(), edits = all.map(([, at], i) => { const n = seen.get(at) ?? 0; seen.set(at, n + 1); return { at, n, add: [(at.startsWith('▸') ? '▸ ' : '') + `고친 글 ${i}`] }; });
    put({ [id]: edits.sort((a, b) => b.n - a.n) });
    const now = new Set([() => {}, ...(OTHER[id] ?? [])].flatMap((change: (s: GameState) => void) => {
      const s = monday(); s.day = e.day![0]; s.phase = 'night';
      Object.assign(s.opening!.t4!.flags!, { [WEEK1_FLAG]: '1', [WEEK4_FLAG]: '1', [WEEK8_FLAG]: '1', 's:w1.wrong': '1' });
      change(s);
      const v = sceneScript(s, sc), mailed = id === 'w09'; // 물음 앞의 34줄과 뒤의 줄은 메일로 간다(STORY/interview · drive · shoes)
      return [...v.lines.slice(mailed ? 34 : 0).map(lineText), ...(v.choice?.options ?? []).flatMap((o) => [optionText(o), ...(o.lines ?? []).map(lineText)]), ...(mailed ? [] : v.after ?? []).map(lineText)];
    }));
    for (const [i, [t]] of all.entries()) if (!now.delete(`고친 글 ${i}`) && !now.delete(`▸ 고친 글 ${i}`)) bad.push(`${e.id} 안 바뀜: ${t}`);
    // 남은 줄: 빈 줄 · 그날의 기록 · 옛 저장에서만 나오는 줄 · 보여 주기만 하는 줄
    for (const t of now) if (t.trim() && !/^〔f:d3\.shoot=go〕|\(오늘 기록\)$/.test(t) && !rows(e).some(([x]) => t.endsWith(x))) bad.push(`${e.id} 툴에 없는 줄: ${t}`);
    scenes++; lines += all.length;
  }
  expect(bad).toEqual([]);
  expect(scenes).toBeGreaterThan(80);
  expect(lines).toBeGreaterThan(3000);
});

it('툴이 글을 고치는 자료는 잠그거나, 화면 글 · 설정이라 열어 둔 것으로 적는다', () => {
  // 숫자 설정이나 화면 이름표가 함께 있어 툴 밖의 일로도 고치는 자료
  const open = `tasks songs concepts activity month-report hand dorm idol-types weekly-missions review-sources post-ui pulse-ui notebook budget shoot-partner raising
    album-aim album-spots album-take stage-day pressure signpost team-ui road recognition bonds edition-ui meeting-room support report-ui team-care world-story world-memo world-ask world-invite world-place weekend-own world-rival world-work world-pair`.split(/\s+/);
  const left = (D.files as string[]).map((f) => f.replace('.json', '')).filter((n) => !LOCKED.includes(`game/data/${n}.json`));
  expect(left.sort()).toEqual(open.sort());
});
