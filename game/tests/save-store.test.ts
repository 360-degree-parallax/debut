import { expect, it } from 'vitest';
import { newStoryGame } from '../src/game';
import { saveStore, blocked, failed, limited } from '../src/ui/save-store';

const main = 'debut-save', first = main + '-backup-1', second = main + '-backup-2';
function fixture() {
  const map = new Map<string, string>();
  const db = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => { map.set(k, v); },
    removeItem: (k: string) => { map.delete(k); },
  };
  const make = () => saveStore(() => db);
  const store = make();
  const save = (day: number) => store.write({ ...newStoryGame(42), day });
  const read = () => make().read(() => true);
  return { db, map, store, save, read, make };
}

it('빈 저장과 정상 진행, 직전 두 판을 구분한다', () => {
  const { read, save, map } = fixture();
  expect(read()).toEqual({ state: null, note: '' });
  save(1); save(2); save(3); save(4);
  expect(read().state?.day).toBe(4);
  expect([first, second].map(k => JSON.parse(map.get(k)!).day)).toEqual([3, 2]);
});
it('잘린 원본을 유효한 백업으로 고친다', () => {
  const { read, save, map } = fixture();
  save(1); save(2); map.set(main, '{');
  expect(read().state?.day).toBe(1);
  expect(read().note).toBe('');
});
it('최근 백업까지 손상되면 두 번째 백업을 사용한다', () => {
  const { make, save, map } = fixture();
  save(1); save(2); save(3);
  map.delete(main); map.set(first, '{"version":10}');
  const reload = make();
  expect(reload.read(() => true).state?.day).toBe(1);
  reload.write(newStoryGame(77));
  expect(JSON.parse(map.get(first)!).day).toBe(1);
  expect(JSON.parse(map.get(second)!).day).toBe(1);
});
it('모두 손상되면 쓰기를 차단한다', () => {
  const { store, save, map } = fixture();
  map.set(main, 'bad');
  expect(store.read(() => true).note).toBe(blocked);
  expect(save(1)).toBe(blocked);
  expect(map.get(main)).toBe('bad');
});
it('미래 버전 원본을 이전 판으로 덮지 않는다', () => {
  const { save, read, map } = fixture();
  save(1); save(2); map.set(main, '{"version":9999}');
  expect(read().note).toBe(blocked);
});
it('새 게임 또는 가져오기는 예전 백업만 비운다', () => {
  const { store, save, map } = fixture();
  map.set('debut-wallet', 'untouched');
  save(1); save(2); save(3); store.replace(); save(4);
  expect(map.has(first) || map.has(second)).toBe(false);
  expect(map.get('debut-wallet')).toBe('untouched');
});
it('쓰기 실패 후 원본 유지 및 재시도', () => {
  const { save, db, read } = fixture();
  save(1);
  const write = db.setItem;
  db.setItem = () => { throw Error(); };
  expect(save(2)).toBe(failed);
  expect(read().state?.day).toBe(1);
  db.setItem = write;
  expect(save(2)).toBe('');
  expect(read().state?.day).toBe(2);
});
it('공간 부족 시 백업보다 현재 저장 우선', () => {
  const { save, db, read, map } = fixture();
  save(1); save(2); save(3);
  const write = db.setItem;
  db.setItem = (k,v) => {
    if (map.has(second) || k !== main) throw new DOMException('', 'QuotaExceededError');
    write(k,v);
  };
  expect(save(4)).toBe(limited);
  expect(read().state?.day).toBe(4);
});
it('저장소 접근 거부 시 초기화 차단', () => {
  expect(saveStore(() => { throw Error(); }).read(() => true).note).toBe(blocked);
});
