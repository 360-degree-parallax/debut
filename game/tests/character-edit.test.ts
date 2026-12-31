// 인물 변경 묶음(character-edits/v1): 규칙 · 충돌 · 전부 아니면 전무 · 두 번 넣기 · 되돌리기 · 재빌드 실패 복구.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import RAW from '../data/roster-profile.json?raw';
import SEEDS from '../data/roster-seeds.json?raw';
import BONDS from '../data/bonds.json';
import { ORIGINS, PROFILES, checkProfile } from '../src/core/profile';
// @ts-ignore 저장소 도구
import { apply } from '../tools/character-apply.mjs';
// @ts-ignore 저장소 도구
import { flip, plan, shape } from '../tools/character/bundle.mjs';
// @ts-ignore 저장소 도구
import { LANGUAGES, MEMBER, ORIGINS as ROADS, pairRule } from '../tools/character/fields.mjs';
// @ts-ignore 저장소 도구
import { put, rowOf } from '../tools/character/json-edit.mjs';
// @ts-ignore 저장소 도구
import { lockReader, settled } from '../tools/character/locks.mjs';
// @ts-ignore 저장소 도구
import { bibleFacts, people } from '../tools/character/people.mjs';
import bible from '../../00-bible/02-character.md?raw';

const load = (name: string): Promise<any> => import(/* @vite-ignore */ name); // tsconfig에 node 형식이 없어 이름을 변수로
const { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = await load('node:fs'), { tmpdir } = await load('node:os'), { join } = await load('node:path');
type Change = { entity: string; id: string; field: string; before: unknown; after: unknown };
const BASE = 'a'.repeat(40), P = JSON.parse(RAW) as { members: Record<string, unknown>[]; giftTags: string[] };
const N = JSON.parse(SEEDS) as { members: Record<string, unknown>[] }, inSeeds = (k: string) => MEMBER[k].file === 'roster-seeds.json', rawOf = (k: string) => (inSeeds(k) ? SEEDS : RAW);
const was = (id: string, field: string) => (inSeeds(field) ? N : P).members.find((m) => m.id === id)![field];
const edit = (id: string, field: string, after: unknown, before = was(id, field)): Change => ({ entity: 'member', id, field, before, after });
const pack = (...changes: Change[]) => ({ format: 'character-edits/v1', base: BASE, changes });
const rule = (k: string, v: unknown) => MEMBER[k].rule(v, P);

describe('칸의 규칙', () => {
  it('지금 원본 24명은 모두 통과한다', () => {
    for (const m of P.members) {
      for (const k of Object.keys(MEMBER)) expect([m.id, k, rule(k, was(m.id as string, k))]).toEqual([m.id, k, null]);
      expect(pairRule('member', m, P.members)).toEqual([]);
    }
    for (const m of N.members) expect(pairRule('member', m, N.members)).toEqual([]);
  });
  it('없는 날짜 · 빈 글 · 목록 밖 낱말을 막고, 활동명 해제(null)는 받는다', () => {
    for (const v of ['02-30', '04-31', '13-01', '00-10', '1-2', '', null]) expect(rule('birthday', v)).toBeTruthy();
    expect(rule('birthday', '02-29')).toBeNull();
    for (const v of ['', '  ', null, 3, ' 부산', '두\n줄', '가'.repeat(41)]) expect(rule('hometown', v)).toBeTruthy();
    expect(rule('stageName', null)).toBeNull();
    expect(rule('stageName', '')).toBeTruthy(); // 빈칸은 해제가 아니다
    for (const v of [[], '책', ['책', '책'], [''], [null]]) expect(rule('hobbies', v)).toBeTruthy();
    expect(rule('likes', ['없는 낱말'])).toBeTruthy();
  });
  it('이름 · 나이 · 키 · 잠재력은 정해진 범위만 받고, 비워 둔 값(null)은 지킨다', () => {
    for (const [k, bad, good] of [['age', [13, 46, 22.5, '22'], [14, 45, null]], ['height', [149, 201, '180'], [150, 200, null]], ['position', ['', '가'.repeat(11)], [null, '리드보컬']], ['name', ['', null, '가'.repeat(11)], ['강우']],
      ['nationality', ['kr', 'KOR', null], ['KR']], ['languages', [[], ['xx'], ['ko', 'ko']], [null, ['ja', 'ko']]], ['origin', ['로또', null], ['오디션']], ['concept', [['하나'], ['하나', ''], ['하나', '가'.repeat(11)]], [['맑은', '막내']]],
      ['seed', [{ vocal: 6, dance: 1, rap: 1, charm: 1 }, { vocal: 1, dance: 1, rap: 1 }, null], [{ vocal: 5, dance: 1, rap: 1, charm: 1 }]]] as [string, unknown[], unknown[]][]) {
      for (const v of bad) expect([k, v, rule(k, v)]).not.toEqual([k, v, null]);
      for (const v of good) expect([k, v, rule(k, v)]).toEqual([k, v, null]);
    }
  });
  it('고르는 낱말이 게임의 프로필 규칙과 같다', () => {
    expect(ROADS).toEqual(ORIGINS);
    expect(LANGUAGES).toEqual(BONDS.languages);
  });
  it('좋아함과 싫어함, 다른 사람의 생일과 겹치면 막는다', () => {
    const like = (was('T05', 'likes') as string[])[0];
    expect(plan(pack(edit('T05', 'dislikes', [like])), () => RAW).bad).toHaveLength(1);
    expect(plan(pack(edit('T05', 'birthday', was('T04', 'birthday'))), () => RAW).bad[0].text).toContain('T04');
    // 서로 바꾸는 것은 두 칸을 함께 보고 통과한다
    expect(plan(pack(edit('T05', 'likes', was('T05', 'dislikes')), edit('T05', 'dislikes', was('T05', 'likes'))), () => RAW).bad).toEqual([]);
  });
});

describe('묶음의 모양', () => {
  it('외부 경로 · 임의 칸 · 겹친 대상 · 모르는 ID를 거부한다', () => {
    const c = edit('T05', 'specialty', '예시');
    for (const x of [null, [], {}, { ...pack(c), more: 1 }, { ...pack(c), format: 'x' }, { ...pack(c), base: 'main' }, pack()]) expect(shape(x).length).toBeGreaterThan(0);
    const bad = [{ ...c, entity: '__proto__' }, { ...c, entity: 'constructor' }, { ...c, field: '__proto__' }, { ...c, field: 'toString' }, { ...c, field: 'portrait' }, { ...c, field: 'id' }, { ...c, id: '../T05' }, { ...c, file: 'x.json' }, { entity: 'member', id: 'T05', field: 'specialty', after: '예시' }];
    for (const x of bad) expect(shape(pack(x as Change)).length).toBe(1);
    expect(shape(pack(c, c))).toHaveLength(1);
    expect(shape(JSON.parse(`{"format":"character-edits/v1","base":"${BASE}","changes":[{"entity":"member","id":"T05","field":"specialty","before":"즉석 MC","after":"예시","__proto__":{}}]}`))).toHaveLength(1);
    expect(plan(pack(edit('T99', 'specialty', '예시', '없음')), () => RAW).bad[0].text).toContain('없는 ID');
  });
});

describe('글에서 값 하나만 바꾸기', () => {
  const put1 = (id: string, k: string, v: unknown) => put(rawOf(k), rowOf(rawOf(k), id), k, v) as string;
  const lines = (a: string, b: string) => { const A = a.split('\n'), B = b.split('\n'); return A.filter((x, i) => x !== B[i]).length + Math.abs(A.length - B.length); };
  it('다시 넣으면 한 글자도 다르지 않다', () => {
    for (const m of P.members) for (const k of Object.keys(MEMBER)) expect(put1(m.id as string, k, was(m.id as string, k))).toBe(rawOf(k));
  });
  it('바꾼 줄 말고는 그대로다', () => {
    expect(lines(RAW, put1('T05', 'specialty', '예시'))).toBe(1);
    expect(lines(RAW, put1('T05', 'hobbies', [...(was('T05', 'hobbies') as string[])].reverse()))).toBe(2);
    expect(JSON.parse(put1('T05', 'stageName', 'Jae "J"')).members.find((m: { id: string }) => m.id === 'T05').stageName).toBe('Jae "J"');
  });
  it('들여쓰기가 섞인 파일과 한 줄짜리 목록도 모양을 지킨다', () => {
    const raw = '{"members": [\n  { "id": "T01", "a": ["x", "y"], "b": 1 },\n  {\n    "id": "T02",\n    "a": [\n      "x"\n    ]\n  }\n]}';
    expect(put(raw, rowOf(raw, 'T01'), 'a', ['y', 'x'])).toBe(raw.replace('["x", "y"]', '["y","x"]'));
    expect(put(raw, rowOf(raw, 'T02'), 'a', ['y', 'x'])).toBe(raw.replace('      "x"\n', '      "y",\n      "x"\n'));
    expect(rowOf(raw.replace('"T02"', '"T01"'), 'T01')).toBeNull(); // 겹친 ID에는 쓰지 않는다
  });
});

describe('원본에 넣기', () => {
  let root = '';
  const seeds = () => join(root, 'game/data/roster-seeds.json'), file = () => join(root, 'game/data/roster-profile.json'), now = () => readFileSync(file(), 'utf8'), at = (id: string, k: string) => JSON.parse(now()).members.find((m: { id: string }) => m.id === id)[k];
  beforeEach(() => { root = mkdtempSync(join(tmpdir(), 'chr-')); mkdirSync(join(root, 'game/data'), { recursive: true }); writeFileSync(file(), RAW); writeFileSync(seeds(), SEEDS); });
  afterEach(() => rmSync(root, { recursive: true, force: true }));
  const two = () => pack(edit('T05', 'specialty', '진행 연습용 예시'), edit('T01', 'hobbies', [...(was('T01', 'hobbies') as string[])].reverse()));

  it('넣고, 다시 넣으면 차이가 없고, 뒤집으면 처음 글로 돌아온다', () => {
    expect(apply(root, two()).ok).toBe(true);
    expect(at('T05', 'specialty')).toBe('진행 연습용 예시');
    expect(at('T01', 'hobbies')).toEqual([...(was('T01', 'hobbies') as string[])].reverse());
    const once = now(), again = apply(root, two());
    expect([again.ok, again.done.length, again.kept.length, now() === once]).toEqual([true, 0, 2, true]);
    expect(apply(root, flip(two())).ok).toBe(true);
    expect(now()).toBe(RAW);
  });
  it('한 칸이라도 충돌하면 둘 다 넣지 않고 세 값을 알린다. 풀면 다시 넣을 수 있다', () => {
    const theirs = RAW.replace('"즉석 MC"', '"다른 사람이 고침"'); writeFileSync(file(), theirs);
    const r = apply(root, two());
    expect(r.ok).toBe(false);
    expect(r.bad[0]).toMatchObject({ conflict: true, now: '다른 사람이 고침' });
    for (const t of ['즉석 MC', '다른 사람이 고침', '진행 연습용 예시']) expect(r.bad[0].text).toContain(t);
    expect(now()).toBe(theirs);
    const solved = two(); solved.changes[0]!.before = '다른 사람이 고침';
    expect(apply(root, solved).ok).toBe(true);
    expect(at('T05', 'specialty')).toBe('진행 연습용 예시');
  });
  it('기준 버전이 달라도 고치기 전 값이 같으면 넣고, 남이 고친 다른 칸은 지킨다', () => {
    writeFileSync(file(), RAW.replace('"인천"', '"수원"'));
    expect(apply(root, { ...two(), base: 'b'.repeat(40) }).ok).toBe(true);
    expect(now()).toContain('"수원"');
  });
  it('두 원본에 걸친 묶음도 한 칸이 충돌하면 둘 다 그대로 두고, 풀면 둘 다 들어간다', () => {
    const seed = { ...(was('T05', 'seed') as object), rap: 5 }, both = pack(edit('T05', 'specialty', '예시', '다른 값'), edit('T05', 'seed', seed), edit('T05', 'position', '리드보컬'));
    expect(apply(root, both).ok).toBe(false);
    expect([now(), readFileSync(seeds(), 'utf8')]).toEqual([RAW, SEEDS]);
    both.changes[0]!.before = '즉석 MC';
    expect(apply(root, both).ok).toBe(true);
    const row = JSON.parse(readFileSync(seeds(), 'utf8')).members.find((m: { id: string }) => m.id === 'T05');
    expect([row.seed, row.position, at('T05', 'specialty')]).toEqual([seed, '리드보컬', '예시']);
    expect(apply(root, flip(both)).ok).toBe(true);
    expect(readFileSync(seeds(), 'utf8')).toBe(SEEDS);
  });
  it('글에 적힌 이름과 바이블이 정한 첫 팀의 키 · 나이는 막고, 바이블 값으로 맞추는 것만 받는다', () => {
    mkdirSync(join(root, 'game/src'), { recursive: true }); mkdirSync(join(root, '00-bible')); writeFileSync(join(root, 'game/src/x.ts'), "'지강우가 왔다'"); writeFileSync(join(root, '00-bible/02-character.md'), bible);
    expect(apply(root, pack(edit('T05', 'name', '강우진'))).bad[0].text).toContain('2개');
    const tall = settled(bible).T01.height as number;
    expect(tall).toBe(was('T01', 'height'));
    expect(apply(root, pack(edit('T01', 'height', tall + 1))).bad[0].text).toContain('바이블');
    writeFileSync(file(), put(RAW, rowOf(RAW, 'T01'), 'height', tall + 3) as string);
    expect(apply(root, pack(edit('T01', 'height', tall, tall + 3))).ok).toBe(true);
    expect(now()).toBe(RAW);
    expect(lockReader(root)('T05')).not.toHaveProperty('height'); // 바이블에 없는 사람은 막지 않는다
  });
  it('--dry는 쓰지 않는다', () => { expect(apply(root, two(), { dry: true }).ok).toBe(true); expect(now()).toBe(RAW); });
  it('재빌드가 실패하면 되돌리고, 그사이 남이 고친 것은 남긴다', () => {
    const r = apply(root, two(), { rebuild: () => '빌드 실패' });
    expect([r.ok, now() === RAW]).toEqual([false, true]);
    expect(r.bad[0].text).toContain('빌드 실패');
    apply(root, two(), { rebuild: () => { writeFileSync(file(), now().replace('"인천"', '"수원"')); throw new Error('빌드 실패'); } });
    expect(now()).toBe(RAW.replace('"인천"', '"수원"'));
  });
});

describe('인물 명부 자료', () => {
  it('24명을 ID로 합치고 첫 팀 4명과 그 외 20명으로 나눈다', () => {
    const r = people();
    expect(r.problems).toEqual([]);
    expect(r.rows).toHaveLength(24);
    expect(r.rows.filter((x: { first: boolean }) => x.first).map((x: { id: string }) => x.id)).toEqual(['T01', 'T02', 'T03', 'T20']);
    for (const x of r.rows) for (const k of Object.keys(MEMBER)) expect(x.values[k]).toEqual(was(x.id, k));
    expect(PROFILES.flatMap(checkProfile)).toEqual([]);
  });
  it('안 적힌 칸은 비워 두고 멈추지 않는다', () => {
    const profile = JSON.parse(RAW); delete profile.members[4].specialty;
    const r = people({ 'roster-profile': profile });
    expect(r.problems).toEqual([]);
    expect(r.rows[4].missing).toEqual(['specialty']);
    expect('specialty' in r.rows[4].values).toBe(false);
    expect(r.notes.join()).toContain('특기');
  });
  it('첫 팀의 바이블 값이 게임과 다르면 알린다', () => {
    expect(Object.keys(bibleFacts(bible))).toHaveLength(4);
    expect(bibleFacts(bible)['안준희']).toEqual({ birthday: '02-14', hometown: '충남 천안', specialty: '즉석 별명 짓기', hobbies: ['청소', '일기'] });
    const r = people({ bible: bible.replace('즉석 별명 짓기', '성대모사') });
    expect(r.rows.find((x: { id: string }) => x.id === 'T20').bible).toEqual({ specialty: '성대모사' });
    expect(people().rows.some((x: { bible?: object }) => x.bible)).toBe(false);
  });
  it('명부끼리 ID가 어긋나면 막는다', () => {
    const seeds = JSON.parse(SEEDS); seeds.members.pop();
    expect(people({ 'roster-seeds': seeds }).problems.join()).toContain('T24');
  });
});
