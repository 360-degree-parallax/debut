// 컴백 준비의 녹음 · 안무를 마친 날 밤에 채택할 버전을 고르는 장면(#381 P3). 원고는 album-take
import { data } from './load.mjs';
import { NAME, IDS, T } from './names.mjs';
import { put, who, txt } from './talk-lib.mjs';

const x = data('album-take'), V = { A: '한 멤버', B: '다른 멤버' };
const names = (key, kind) => (kind === 'rec' && /^T\d+-T\d+$/.test(key) ? { A: NAME[key.split('-')[0]], B: NAME[key.split('-')[1]] } : V);
const TITLE = { rec: { 'T20-T02': '준희 다음에 태건이 부르는 녹음', 'T02-T20': '태건 다음에 준희가 부르는 녹음', pair: '둘이 이어 부르는 녹음', solo: '혼자 부르는 녹음' }, dance: { 'T01-T03': '승재가 앞에 서는 안무', any: '마지막 안무 확인' } };
const COND = { rec: { pair: '후렴 직전을 다른 두 사람이 이어 부름', solo: '후렴 직전을 한 사람이 부름' }, dance: { 'T01-T03': '타이틀곡 센터가 표승재', any: '타이틀곡 센터가 다른 멤버' } };
let order = 0;
for (const kind of ['rec', 'dance']) for (const [key, s] of Object.entries(x[kind])) {
  const n = names(key, kind), pair = key.split('-').filter((id) => IDS.includes(id));
  const line = (t) => { const f = /^(\S+): (.*)$/s.exec(t); return f ? [f[1] === '매니저' ? '나' : who(IDS.find((id) => NAME[id].slice(1) === f[1]) ?? f[1]), txt(f[2], n)] : ['', txt(t, n)]; };
  put({ id: `RECORD/${kind}-${key}`, area: '활동', lane: '컴백 준비', sub: '녹음 · 안무', order: order++, kind: '장면', src: 'game/data/album-take.json', who: pair.length ? pair : IDS, title: TITLE[kind][key] ?? key,
    when: `데뷔 뒤 컴백 준비에서 ${kind === 'rec' ? '녹음' : '안무 연습'}을 마친 날 밤 · 앨범마다 한 번 · 한 주에 하나`,
    cond: T(COND[kind][key] ?? `후렴 직전이 ${n.A} → ${n.B}`),
    beats: [{ id: 'main', lines: s.lines.map(line), ask: Object.entries(s.options).map(([id, o]) => ({ id, label: txt(o.label, n), lines: [...o.reply.map(line), ['기록', txt(id === 'both' ? x.ui.undecided : x.memo[id], n)]] })) }] });
}
