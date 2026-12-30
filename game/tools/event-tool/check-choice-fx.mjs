// node tools/event-tool/check-choice-fx.mjs · 현행 선택지의 원본 수치와 추가 설정을 대조한다.
import { DATA } from './build.mjs';
import { authoredAnswer, markKey } from './app/answer-fx.mjs';
const number = /(신뢰도|호감도|경계심|멘탈|체력|의욕|인기|팬덤|여론|경험|경험치|감성|신임|콤비|소통|예능|점수|자금|충성|크랙|배짱|머리|말발) [−+-]\d/;
let native = 0, configured = 0;
const errors = [];
for (const e of DATA.events.filter(e => !e.old)) for (const beat of e.beats) {
  const signatures = new Set();
  for (const o of beat.ask ?? []) {
    const key = markKey(e.id, beat.id);
    if (!authoredAnswer(e.id, o.id)) errors.push(key + '=' + o.id + ' 편집 불가');
    const sets = DATA.db.marks[key]?.fx?.[o.id] ?? [];
    const original = (o.fx ?? []).filter(x => number.test(x)).sort();
    const signature = JSON.stringify([original, sets]);
    if (!sets.length && !original.length) errors.push(key + '=' + o.id + ' 효과 없음');
    if (signatures.has(signature)) errors.push(key + '=' + o.id + ' 동일 효과');
    signatures.add(signature);
    if (sets.length) configured++; else native++;
  }
}
console.log({ native, configured, total: native + configured, errors: errors.length });
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
