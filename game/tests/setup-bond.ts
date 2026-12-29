// 이벤트 맵에서 사람이 만든 관계 이벤트는 날짜가 없어 어느 밤에든 끼어든다. 단위 시험은 정해진 날의 흐름을 재므로 빼고 돌린다.
// 관계 이벤트가 나오는 규칙은 event-run.test.ts가, 적은 내용은 event-apply.mjs --check와 build.mjs --check가 본다.
import days from '../data/event-days.json';
import db from '../data/event-db.json';

const events = db.events as Record<string, { bond?: unknown }>, scenes = days.scenes as Record<string, unknown>;
for (const [id, e] of Object.entries(events)) if (e.bond) { delete events[id]; delete scenes[id]; }
