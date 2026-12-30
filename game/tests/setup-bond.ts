// 이벤트 맵에서 사람이 만든 관계 이벤트는 날짜가 없어 어느 밤에든 끼어든다. 단위 시험은 정해진 날의 흐름을 재므로 빼고 돌린다.
// 관계 이벤트가 나오는 규칙은 event-run.test.ts가, 적은 내용은 event-apply.mjs --check와 build.mjs --check가 본다.
// 팀 밖의 사람을 처음 만나는 것(stage 0)은 몇 주차인지가 조건이라 흐름을 흔들지 않고, 다른 이벤트의 조건이 가리키므로 남긴다.
import days from '../data/event-days.json';
import db from '../data/event-db.json';

type Rec = Record<string, unknown>;
const events = db.events as Rec, scenes = days.scenes as Rec, keep = globalThis as { firstEvents?: { events: Rec; scenes: Rec } };
// 시험 파일들이 모듈을 함께 쓴다(isolate: false). 앞 파일이 지우거나 바꾼 이벤트를 파일마다 처음 자료로 되돌린다
const first = (keep.firstEvents ??= structuredClone({ events, scenes }));
for (const [now, was] of [[events, first.events], [scenes, first.scenes]] as const) { for (const k of Object.keys(now)) delete now[k]; Object.assign(now, structuredClone(was)); }
for (const [id, e] of Object.entries(events) as [string, { bond?: { who: string; stage: number } }][]) if (e.bond && (e.bond.stage > 0 || ['T01', 'T02', 'T03', 'T20'].includes(e.bond.who))) { delete events[id]; delete scenes[id]; }
