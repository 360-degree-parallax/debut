// 툴에서 날을 옮길 수 있는 있던 이벤트(자리 표의 장면은 따로). 게임이 marks의 at을 읽는 곳이 확인된 것만 넣는다.
import na from './na.mjs';
import link from './link.mjs';
import pulse from './pulse.mjs';
import scene from './scene.mjs';

/** 종류 → 이벤트 id. 종류 'INC:x'의 이름은 'INC/이름', 앞머리가 없는 종류(':둘')는 이름이 곧 id */
export const KINDS = Object.fromEntries([na, link, pulse, scene].flatMap((file) =>
  Object.entries(file).map(([kind, names]) => [kind, names.trim().split(/\s+/).map((n) => (kind.split(':')[0] ? kind.split(':')[0] + '/' + n : n))])));
export const MOVE = Object.values(KINDS).flat();
