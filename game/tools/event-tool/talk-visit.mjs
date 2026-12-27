// 관계 단계가 오른 밤의 톡 · 연습을 보러 간 날 곁에서 본 일(practice-lines.json, 화면은 src/ui/practice-live.ts)
import { src, data, core } from './load.mjs';
import { NAME, IDS, jo, given, T, all } from './names.mjs';
import { put, R, txt } from './talk-lib.mjs';

const SP = data('chat').profiles.stagePush, from = R.linkStory.stagePush.fromDay;
for (const [i, m] of IDS.entries()) put({ id: 'CLOSER/' + m, area: 'LINK', lane: NAME[m], sub: '가까워진 날', order: i, title: `${jo(given(m), '과/와')} 가까워진 날`, kind: 'LINK', when: '관계 단계가 처음 오른 날, 단계마다 한 번', day: [from - 1, null], who: [m], src: 'game/data/chat.json',
  beats: Object.entries(SP[m]).map(([n, x]) => ({ id: 's' + n, cond: T(`${jo(given(m), '과/와')} 관계가 ${n}단계로 오름`), lines: txt(x.text).split('|').map((l) => [NAME[m], l]) })) });
// ── 연습을 보러 간 날
const B = data('practice-lines'), C = data('morning-card'), used = new Set(), LANE = '연습을 보러 간 날', nth = ['처음 보러 간 날', '두 번째로 보러 간 날', '세 번째로 보러 간 날'];
const rows = (l) => l.map((s) => { const m = /^(T\d+):(.+)$/s.exec(s); return m ? [NAME[m[1]], txt(m[2])] : ['', txt(s)]; });
const beats = (key, pre, label, turn) => { used.add(key); return B[key].map((v, i) => ({ id: pre + i, cond: all([label && T(label), B[key].length > 1 && T(turn ? nth[i] : '날마다 돌아가며 하나')]), lines: rows(v) })); };
let o = 0; const add = (id, sub, title, who, cond, bs, when = '그 연습을 보러 간 날, 하루가 끝난 뒤') => put({ id: 'VISIT/' + id, area: '관계', lane: LANE, sub, order: o++, title, kind: '장면', when, who, cond, beats: bs, src: 'game/data/practice-lines.json' });
const FOC = core.week_blocks.FOCUS_LABEL;
for (const m of IDS) { const s = C.say[m], k = `${m}:${s.name}`; add(m, '한 사람', `${given(m)} · ${s.name}`, [m], T(`${jo(given(m), '이/가')} 「${s.name}」 연습을 하는 방에 감`), beats(k, 'v', '', true)); }
for (const [ids, s] of Object.entries(C.sayPair)) { const [a, b] = ids.split('|'), k = `${a}+${b}:${s.name}`; add(`${a}-${b}`, '둘이', `${given(a)} · ${given(b)} · ${s.name}`, [a, b], T(`${jo(given(a), '과/와')} ${jo(given(b), '이/가')} 둘이 「${s.name}」 연습을 하는 방에 감`), beats(k, 'v', '', true)); }
add('team', '넷이', '대형 맞추기', IDS.slice(), T('태건과 도하까지 셋 넘게 「대형 맞추기」를 하는 방에 감'), beats('team:대형 맞추기', 'v', '', true));
const ACT = Object.fromEntries([...src('core/week-blocks.ts').matchAll(/\{id:'(\w+)',cat:\d,(?:care:1,)?name:'([^']+)'/g)].map((m) => [m[1], m[2]]));
for (const k of [...new Set(Object.keys(B).filter((x) => x.startsWith('함께:')).map((x) => x.split(':')[1]))]) add('day-' + k, '함께하는 날', `${ACT[k]} · 곁에서 본 일`, IDS.slice(), T(`그날 「${ACT[k]}」 일정을 함`), ['am', 'pm'].flatMap((h) => beats(`함께:${k}:${h}`, h, h === 'am' ? '오전' : '오후')), '함께하는 날, 하루가 끝난 뒤');
const has = (n) => B[n] && !used.has(n);
for (const f of ['vocal', 'dance', 'rap', 'charm']) { const names = [...new Set([...(C.solo[f] ?? []).map((x) => x.name), ...(C.pair[f] ?? [])])].filter(has); add('way-' + f, '연습 방법마다', `${FOC[f]} 연습 곁에서`, IDS.slice(), T(`${FOC[f]} 연습을 하는 방에 감`), names.flatMap((n, i) => beats(n, `m${i}-`, `「${n}」을 할 때`.replace(/」을/, (/[가-힣]$/.test(n) && (n.charCodeAt(n.length - 1) - 0xac00) % 28 === 0) ? '」를' : '」을')))); }
{ const names = [...new Set([...C.team.all, ...C.team.rehearsal])].filter(has); add('way-team', '연습 방법마다', '넷이 하는 연습 곁에서', IDS.slice(), T('셋 넘게 모인 연습실에 감'), names.flatMap((n, i) => beats(n, `m${i}-`, `「${n}」 연습을 할 때`))); }
add('lesson', '그 밖의 날', '레슨 받은 날', IDS.slice(), T('외부 레슨을 받는 멤버에게 감'), [...beats('T02:lesson', 'late', '태건의 보컬 레슨 · 레슨이 끝날 무렵 태건이 LINK를 보냄'), ...beats('T02:lesson-usual', 'usual', '태건의 보컬 레슨 · 그 밖의 날'), ...beats('lesson', 'l', '다른 레슨')]);
add('dorm', '그 밖의 날', '숙소에서 쉰 날', IDS.slice(), T('숙소에서 쉬는 멤버에게 감'), beats('dorm', 'v'));
add('act', '그 밖의 날', '다른 일정에 따라간 날', IDS.slice(), T('연습이 아닌 일정에 따라감'), Object.keys(ACT).filter((k) => B[k] && !used.has(k)).flatMap((k) => beats(k, k, `「${ACT[k]}」 일정`)));
const rest = Object.keys(B).filter((k) => !used.has(k)); add('skill', '그 밖의 날', '그 밖의 연습을 본 날', IDS.slice(), T('연습 방법에 맞는 이야기가 없을 때'), rest.flatMap((k, i) => beats(k, `s${i}-`, k === '기본' ? '종목에도 맞는 이야기가 없을 때' : `「${k}」 능력이 오르는 일정`)));
