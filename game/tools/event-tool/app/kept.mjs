// 편집기의 관리 기록(검수 · 지난 확인 · 작업)을 이 브라우저에 남긴다. 게임 저장과 다른 이름을 쓰고, 게임 자료에는 들어가지 않는다.
// 짧은 것은 localStorage, 비교에 쓰는 원문은 양이 많아 IndexedDB. 원문을 못 읽어도 달라졌다는 것은 식별값으로 안다.
import { DATA } from './data.mjs';

const TAG = DATA.branch && DATA.branch !== 'main' ? ':' + DATA.branch : ''; // 다른 가지에서 만든 것과 섞지 않는다
export const KEYS = ['base', 'review', 'issues', 'quality'].map((k) => `debut.tool.${k}${TAG}`);
const keyOf = (name) => `debut.tool.${name}${TAG}`;
export const getLocal = (name) => { try { return JSON.parse(localStorage.getItem(keyOf(name))); } catch { return null; } };
/** 못 남기면 false */
export const putLocal = (name, x) => { try { localStorage.setItem(keyOf(name), JSON.stringify(x)); return true; } catch { return false; } };
export const onLocal = (name, fn) => addEventListener('storage', (ev) => { if (ev.key === keyOf(name)) fn(); });

let opened = null;
const db = () => (opened ??= new Promise((ok, no) => { const r = indexedDB.open('debut.tool' + TAG, 1); r.onupgradeneeded = () => r.result.createObjectStore('text'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
const run = async (mode, fn) => { const t = (await db()).transaction('text', mode), r = fn(t.objectStore('text')); return new Promise((ok, no) => { t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); };
/** 원문: 'ok:이벤트' = 승인한 때의 줄, 'base' = 지난 확인 때의 줄 { 이벤트: 줄 } */
export const getText = (key) => run('readonly', (s) => s.get(key)).catch(() => undefined);
export const putTexts = (list) => run('readwrite', (s) => { for (const [k, v] of list) s.put(v, k); }).then(() => true, () => false);
export const allTexts = async () => { const keys = await run('readonly', (s) => s.getAllKeys()).catch(() => []), vals = await run('readonly', (s) => s.getAll()).catch(() => []); return keys.map((k, i) => [k, vals[i]]); };
