// 날을 정하면 어떻게 되는지 세 줄로: 언제 · 필요한 조건 · 결과. 자료에 적힌 것만 말하고, 모르면 확인이 필요하다고 적는다.
import { DATA } from './data.mjs';
import { h } from './dom.mjs';
import { dayText, spanText } from './model.mjs';
import { rows, textOf } from './text.mjs';

const UNKNOWN = '발생 조건 확인 필요', JOBS = /연습|합동|촬영|방송|업무|일정|미팅|녹화|동행/;
/** 정한 날에 꼭 보내는 종류인가(src/core/moved-send.ts). move의 NOTES에 적혀 있다 */
const sure = (id) => DATA.notes.some(([ids, texts]) => ids.includes(id) && texts.some((t) => t.includes('꼭 와요')));
function need(v) {
  const list = rows(v.cond).map(textOf).filter(Boolean);
  if (list.length) return list.join(v.cond.any ? ' 또는 ' : ' · ');
  return v.id.startsWith('JUNK/') ? '없어요' : UNKNOWN;
}
function result(v, at) {
  const last = dayText(at.until ?? at.day);
  if (v.id.startsWith('OFFER/')) return `${at.until > at.day ? '이 기간' : '이날'} 추첨 후보에 들어가요. 안 뽑히면 오지 않아요.`;
  if (!sure(v.id)) return need(v) === UNKNOWN ? '나올 수 있어요. 꼭 나오는지는 확인이 필요해요.' : '조건이 맞으면 나올 수 있어요. 꼭 나오지는 않아요.';
  const word = rows(v.cond).map(textOf).join(' '), text = v.id.startsWith('JUNK/') ? `늦어도 ${last}에 와요.` : `조건이 맞으면 늦어도 ${last}에 와요.`;
  if (v.id.startsWith('TALK/') && JOBS.test(word)) return `${text} 그날 일정에 그 일이 없으면 안 와요.`;
  return /^(CALL|CHAT\/calls)\//.test(v.id) ? `${text} 그 멤버의 LINK에 답할 것이 남아 있으면 답한 뒤에 와요.` : text;
}
/** at = { day, until? } → [[이름, 글]] */
const outlook = (v, at) => [['언제', at.until === undefined ? `${dayText(at.day)}부터` : spanText(at)], ['필요한 조건', need(v)], ['결과', result(v, at)]];
const outlookEl = (v, at) => h('dl.outlook', { 'aria-label': '이날 어떻게 되는지' }, outlook(v, at).map(([k, t]) => h('div', {}, h('dt', {}, k), h('dd' + (t.includes('확인') ? '.ask' : ''), {}, t))));

export { outlook, outlookEl };
