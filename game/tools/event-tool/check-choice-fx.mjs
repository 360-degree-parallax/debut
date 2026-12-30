// node tools/event-tool/check-choice-fx.mjs · 현행 선택지의 원본 수치와 추가 설정을 대조한다.
import { DATA } from './build.mjs';
import { authoredAnswer, markKey } from './app/answer-fx.mjs';
const number = /(신뢰도|호감도|경계심|멘탈|체력|의욕|인기|팬덤|여론|경험|경험치|감성|신임|콤비|소통|예능|점수|자금|충성|크랙|배짱|머리|말발) [−+-](?:[1-9]|0\.\d*[1-9])/;
let native = 0, configured = 0;
const errors = [];
for (const e of DATA.events.filter(e => !e.old)) for (const beat of e.beats) {
  const signatures = new Set();
  for (const o of beat.ask ?? []) {
    const key = markKey(e.id, beat.id);
    if (!authoredAnswer(e.id, o.id)) errors.push(key + '=' + o.id + ' 편집 불가');
    const sets = DATA.db.marks[key]?.fx?.[o.id] ?? [];
    if (new Set(sets.map(f => f.who + ':' + f.stat)).size !== sets.length) errors.push(key + '=' + o.id + ' 추가 지표 중복');
    const original = (o.fx ?? []).filter(x => number.test(x)).sort();
    const signature = JSON.stringify([original, sets]);
    if (!sets.some(f => ['+','-'].includes(f.op) && Number.isFinite(f.a) && f.a !== 0) && !original.length) errors.push(key + '=' + o.id + ' 효과 없음');
    if (signatures.has(signature)) errors.push(key + '=' + o.id + ' 동일 효과');
    signatures.add(signature);
    if (sets.length) configured++; else native++;
  }
}
// 이벤트맵에서 새로 쓴 원고는 기존 원고의 beat가 아니라 cmds에 저장된다.
let direct = 0;
for (const [id,ev] of Object.entries(DATA.db.events)) for (const cmd of ev.cmds) {
  if (cmd.c !== 'ask') continue;
  const signatures = new Set();
  for (const o of cmd.opts) {
    direct++;
    const fx = o.fx ?? [];
    const key = id + '=' + o.id;
    if (!fx.some(f => ['+','-'].includes(f.op) && Number.isFinite(f.a) && f.a !== 0)) errors.push(key + ' 증감 없음');
    const fields = fx.map(f => f.who + ':' + f.stat);
    if (new Set(fields).size !== fields.length || DATA.db.marks[markKey(id)]?.fx?.[o.id]?.some(f => fields.includes(f.who + ':' + f.stat))) errors.push(key + ' 중복 지급');
    const sig = JSON.stringify(fx.map(f => [f.who,f.stat,f.op,f.a]).sort());
    if (signatures.has(sig)) errors.push(key + ' 동일 효과');
    signatures.add(sig);
  }
}
console.log({ native, configured, direct, total: native + configured + direct, errors: errors.length });
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
