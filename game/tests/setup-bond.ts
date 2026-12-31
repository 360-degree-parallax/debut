// 파일마다 모듈을 새로 읽지 않으므로(vitest.config.ts isolate: false) 이벤트 자료도 앞 시험 파일과 나눠 쓴다. 시험이 바꾼 자료가 다음 파일로 넘어가면
// 자동 진행 시뮬의 결과가 파일 순서에 따라 달라지므로, 이 파일이 시험 파일마다 먼저 돌아 처음 자료로 되돌린다.
// 팀 밖의 사람을 처음 만나는 것(stage 0)은 몇 주차인지가 조건이라 흐름을 흔들지 않고, 다른 이벤트의 조건이 가리키므로 남긴다.
import days from '../data/event-days.json';
import db from '../data/event-db.json';
import { restore } from './shared-data';

// 이벤트 맵에서 사람이 만든 관계 이벤트는 날짜가 없어 어느 밤에든 끼어든다. 단위 시험은 정해진 날의 흐름을 재므로 빼고 돌린다.
// 관계 이벤트가 나오는 규칙은 event-run.test.ts가, 적은 내용은 event-apply.mjs --check와 build.mjs --check가 본다.
function dropBonds() {
  const events = db.events as Record<string, { bond?: { who: string; stage: number } }>, scenes = days.scenes as Record<string, unknown>;
  for (const [id, e] of Object.entries(events)) if (e.bond && (e.bond.stage > 0 || ['T01', 'T02', 'T03', 'T20'].includes(e.bond.who))) { delete events[id]; delete scenes[id]; }
}
restore('event-db', db, dropBonds);
restore('event-days', days); // 위에서 함께 손질했다
