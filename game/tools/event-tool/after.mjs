// 돌발 · 활동 · 데뷔 뒤 · 결산 갈래. 글과 숫자는 모두 원본에서 읽고, 여기에는 조건을 읽는 말과 자리(갈래)만 둔다
import { core, data, rules, src as code } from './load.mjs';
import { vn, it, peel, v, when } from './val.mjs';
import { NAME, IDS, NTH, ID, SHORT, SKILL, APT, STAT, T, N, at, all, any, bag, clip, effects, fill, jo, num as sg, quote as cut, uniq, won } from './names.mjs';

const { have, put } = bag(), val = (x) => (x && typeof x === 'object' && 'value' in x && 'status' in x ? x.value : x);
const quote = (s, n = 26) => cut(s, n);
/** 돌발의 성장은 그 멤버의 가장 약한 실력에 붙는다 */
const weak = (list) => effects(list).map((t) => t.replace('고른 실력', '가장 약한 실력'));
const PERSON = { ...NAME, manager: '나', ceo: '대표', senior: '선배 매니저', trainer: '트레이너', photographer: '사진작가', system: '알림', '': '' };
const lines = (who, t) => String(t).split(/\n/).filter((x) => x.trim()).map((x) => [who, x]);
const talk = (who, t) => String(t).split(/[|\n]/).filter((x) => x.trim()).map((x) => [who, x.trim()]);
/** 「이름　글」 한 줄 */
const joined = (l, self) => { const m = /^([^　]{1,14})　([\s\S]*)$/.exec(l); return m ? [SHORT[m[1]] ?? m[1], m[2]] : ['', l]; };
const obj = (l, member) => [l.name ?? (l.who === 'member' ? member : PERSON[l.who] ?? l.who), l.text];
const cast = (...ls) => { const s = new Set(); for (const l of ls.flat()) { const id = ID[l[0]]; if (id) s.add(id); } return IDS.filter((x) => s.has(x)); };
const D = (f) => `game/data/${f}.json`, C = (f) => `game/src/core/${f}.ts`;

// ═════════ 데뷔 뒤: 앨범 · 대화 · 공백기 이야기 350편 (series-154 + conditional-276)
const S1 = data('series-154'), S2 = data('conditional-276').episodes, byId = new Map([...S1, ...S2].map((e) => [e.id, e]));
const sid = (id) => 'SERIES/' + id;
const ep = (id) => `「${byId.get(id)?.title ?? id}」`;
const ep을 = (id) => jo(ep(id), '을/를');
// 조건 낱말: series.ts · conditional.ts를 그대로 옮긴 표(엔진과 350만 번 맞춰 본 것)
const K = {
  본뒤: (id, n) => T(ep을(id) + (+n ? ` 읽고 ${n}일 지남` : ' 읽음'), at(sid(id))),
  답: (id, n) => T(`${ep(id)}에서 ${quote(byId.get(id).options[n - 1].label)} 고름`, at(sid(id), String(n - 1))),
  글올린뒤: (id) => T('이 멤버 글이 PULSE에 올라가고 하루 지남', at(sid(id))),
  시기: (k) => T({ 준비기: '지금 컴백 준비 중', 활동중: '지금 활동기', 공백기: '지금 공백기' }[k]),
  신뢰도: (m, n) => T(`${NAME[m]} 신뢰도 ${n} 이상`), 신뢰도합: (a, b, n) => T(`${NAME[a]} · ${NAME[b]} 신뢰도 합 ${n} 이상`),
  한적: (t) => T({ 녹음: '녹음해 봄', 촬영: '촬영해 봄', 공연: '공연해 봄', 팬미팅: '팬미팅을 해 봄' }[t]),
  최근연습: (n) => T(`지난 ${n}일 안에 연습함`), 음방경험: () => T('음악방송에 나가 봄'), 이번음방: () => T('이번 활동에서 음악방송에 나감'), 공연기록: () => T('공연을 마친 적 있음', at('SHOW/night')),
  팬싸: (n) => T(n > 1 ? `팬사인회를 모두 ${n}번 이상 함` : '팬사인회를 해 봄'), 방송됨: (k) => T(k === '사녹' ? '사전 녹화가 방송됨' : '생방송 무대가 나감'), 오늘방송: (k) => T(k === '사녹' ? '오늘 사전 녹화가 방송됨' : '오늘 생방송 무대가 나감'),
  재녹화: () => T('무대를 다시 녹화한 적 있음'), 라디오: () => T('이번 활동에서 남도하 라디오가 나감'),
  앨범: (n) => T(`앨범을 ${n}장 이상 냄`), 앨범테마: (v) => T(`이번 앨범 콘셉트가 「${v}」`), 앨범사운드: (v) => T(`이번 앨범 사운드가 「${v.replace(/_/g, ' ')}」`),
  지난센터: (m) => T(`지난 앨범 센터가 ${NAME[m]}`, at('TEAM/roles', m, 'center')), 이번센터: (m, no) => m === '있음' ? T('이번 앨범 센터가 정해짐', at('TEAM/roles', null, 'center')) : no ? N(`이번 앨범 센터가 ${NAME[m]} 아님`, at('TEAM/roles', m, 'center')) : any(T(`이번 앨범 센터가 ${NAME[m]}`, at('TEAM/roles', m, 'center')), T(`콘셉트 회의에서 센터를 ${NAME[m]}${m === 'T02' ? '으로' : '로'} 바꿈`, at('SHOW/meeting', 'change', 'center'))), 수록곡: () => T('이번 앨범에 수록곡이 있음'), 이번앨범나옴: () => T('이번 앨범이 나옴'),
  결산: (n) => T(n > 1 ? `활동 결산을 ${n}번 이상 함` : '활동 결산을 한 번 이상 함'), 최근결산: (n) => T(`활동 결산한 지 ${n}일 안`), 지난여론: (v) => T(`지난 활동에서 여론이 ${v === '오름' ? '오름' : '내림'}`),
  코어늘거나1위: () => T('코어 팬이 늘었거나 1위를 한 활동이 있음'), 이번1위: () => T('이번 활동에서 1위를 함', at('STAGE/rank', null, 'win')), 지난앨범계획: () => T('지난 활동에 앨범 제작안이 있음'), 지난앨범판매: () => T('지난 활동에 앨범이 팔림'),
  컴백계획: () => T('이번 컴백 제작안을 정함', at('SHOW/meeting')), 콘셉트다시: () => T('같은 콘셉트를 또 고름', at('SHOW/meeting')), 팀세트: () => T('팀 조합 효과가 있음'),
  월말보고: (n) => T(`월말 보고를 ${n}번 이상 받음`), 흑자보고: (n) => T(`흑자로 끝난 달이 ${n}번 이상`), 정산받음: (m) => T(`${NAME[m]}에게 정산금이 나간 적 있음`, at('MILE/deposit', null, m)), 잔고마이너스: () => T('회사 잔고가 마이너스'), 리더: (m) => T(`리더가 ${NAME[m]}`, at('TEAM/roles', m, 'leader')),
  개인작업: (m) => T(m === '아무나' ? '누군가 개인 작업을 마침' : `${NAME[m]}의 개인 작업을 마침`, WORK[m]), 개인앨범: () => T('멤버 개인 앨범이 나옴'),
  불합격봄: () => T('데뷔 평가에서 떨어진 결과를 봄'), 첫불합격: () => T('데뷔 평가에서 떨어진 것이 한 번뿐'), 실력합격: (_, no) => (no ? N : T)(no ? '실력이 기준에 못 미침' : '실력은 기준을 넘음'), 인기합격: () => T('인기는 기준을 넘음'), 인기미달: () => T('인기가 기준에 못 미침'),
  평가다음날: () => T('떨어진 다음 날부터'), 평가뒤데뷔: () => T('떨어진 뒤에 데뷔함'), 첫영상올림: () => T('첫 영상을 올리기로 함', FIRST_VIDEO), 기회카드: () => T('기회 카드가 손에 있음'), 데뷔전: () => T('아직 데뷔 전'), 데뷔함: () => T('데뷔함'),
  한곡만요: (k, no) => { if (k === '끝') return no ? N('2주년 공연 「한 곡만요」를 아직 안 함', SONG) : T('2주년 공연 「한 곡만요」를 마침', SONG);
    const [s, beat, ans] = { 자리: ['「한 곡만요」에서 볼 자리를 정함', 'turn'], 소극장: ['2주년 공연을 작은 공연장에서 함', 'small'], 대형: ['2주년 공연을 큰 공연장에서 함', 'large'], 첫연습기억: [`첫날 연습실에서 ${quote(DAY1.yes[0].slice(2))} 고름`, 'room-yes'], 기억못함: [`첫날 연습실에서 ${quote(DAY1.no[0].slice(2))} 고름`, 'room-no'], 모르겠다: ['첫날 연습실에서 안준희한테 고른 답이 남아 있지 않음', 'room-unknown'], 객석: ['「한 곡만요」를 객석에서 봄', 'turn', 'seat'], 무대옆: ['「한 곡만요」를 무대 옆에서 봄', 'turn', 'wing'] }[k];
    return T(s, { ...SONG, beat, ...(ans ? { ans } : {}) }); },
};
const SONG = at('END/one-song');
const DAY1 = (() => { let hit; const w = (x) => { if (Array.isArray(x)) x.forEach(w); else if (x && typeof x === 'object') { if (Array.isArray(x.yes) && Array.isArray(x.no) && String(x.yes[0]).startsWith('나:') && String(x.no[0]).startsWith('나:')) hit ??= x; Object.values(x).forEach(w); } }; w(data('week1-review')); if (!hit) throw Error('첫날 연습 답을 못 찾음'); return hit; })();
const FIRST_VIDEO = at('TUT/d5.posted'), WORK = Object.fromEntries(['T01', 'T02', 'T03', 'T20'].map((m) => [m, at(`WORK/${m}/release`)]));
const word = (a) => { const no = a[0] === '!'; const [w, ...x] = (no ? a.slice(1) : a).split(' '); if (!K[w]) throw Error('조건 말 없음 ' + a); return K[w](...x, ...(no ? [true] : [])); };
const epCond = (list) => all(list.map((g) => { const l = g.replace(/^\((.*)\)$/, '$1').split(' | ').map(word); return l.length > 1 ? any(l) : l[0]; }));
const rows = {}; const row = (id, d, ...c) => { rows[id] = { d, c: c.flat().filter(Boolean) }; };
{ // 1차 154편(series.ts conditions)
  const E = { A: [0, 0, 0, 0, 0, 0, 133, 286, 0, 167, 317, 488, 152, 252, 362, 534, 0, 102, 271, 460, 1, 190, 372, 568, 0, 0, 0, 0, 8, 165, 380, 558], L: [4, 0, 0, 273, 462, 600, 0, 138, 250, 403, 523, 650, 24, 177, 320, 444, 587, 0, 61, 212, 338, 492, 556, 630], F: [0, 0, 68, 68, 157, 157, 234, 234, 322, 322, 427, 427, 550, 550, 644, 644], C: [10, 0, 98, 182, 0, 367, 504, 644] };
  const src = code('core/series.ts'); // 표가 바뀌면 여기서 멈춘다
  for (const [k, v] of Object.entries(E)) if (!src.replace(/\s+/g, '').includes(k + ':[' + v.join(',') + ']')) throw Error('series.ts 날짜표가 바뀜: ' + k);
  const pd = (n) => String(n).padStart(2, '0'), rec = '(한적 녹음 | 앨범 1)', sh = '(한적 촬영 | 앨범 1)', st = '(한적 공연 | 한적 팬미팅 | 음방경험)';
  for (let n = 1; n <= 32; n++) row('A' + pd(n), E.A[n - 1], n <= 4 ? [[], ['앨범테마 첫사랑'], ['지난센터 T01', '이번센터 T20'], ['앨범테마 편지'], ['앨범테마 우정']][n] : n <= 8 ? [rec, n === 5 && '앨범사운드 댄스_팝', n === 6 && '앨범사운드 팝록'] : n <= 16 ? [sh, n === 9 && '앨범 2'] : n === 17 ? ['음방경험', '방송됨 사녹'] : n === 18 ? ['음방경험', '(방송됨 본방 | 방송됨 사녹)'] : n === 19 ? ['오늘방송 사녹'] : n === 20 ? ['(오늘방송 본방 | 오늘방송 사녹)'] : n <= 24 ? ['팬싸 1'] : n <= 28 ? ['결산 1', n === 25 && '앨범 2', n === 25 && '음방경험', n === 27 && '지난여론 오름', n === 28 && '지난여론 내림'] : ['시기 공백기', '결산 1']);
  for (let n = 1; n <= 24; n++) {
    const id = 'L' + pd(n), m = IDS[Math.floor((n - 1) / 6)], d = Math.max(E.L[n - 1], ((n - 1) % 6) * 24 + Math.floor((n - 1) / 6) * 4);
    if (n === 2) row(id, 'DAY21'); else if (n === 18) row(id, 0, '본뒤 L13 7'); else if (n === 3) row(id, 0, '지난센터 T01', '이번센터 있음', '!이번센터 T01');
    else row(id, d, n === 7 && '리더 T02', n === 7 && '월말보고 1', [6, 21].includes(n) && st, n === 15 && '팬싸 1', n === 13 ? '신뢰도 T03 25' : n % 6 === 0 && `신뢰도 ${m} 40`);
  }
  for (let n = 1; n <= 24; n++) row('H' + pd(n), n === 24 ? 578 : n === 23 ? 570 : 12 + (n - 1) * 26, '시기 공백기', n === 3 && '정산받음 T02');
  for (let n = 1; n <= 16; n++) row('F' + pd(n), E.F[n - 1], n % 2 === 0 && `본뒤 F${pd(n - 1)} 1`, n <= 2 ? '팬싸 ' + n : n <= 4 ? st : n <= 6 ? ['음방경험', '방송됨 사녹'] : n === 10 ? ['음방경험', '방송됨 본방'] : n === 16 && '한곡만요 끝');
  row('E01', null, '불합격봄', '데뷔전', '실력합격', '인기미달', '첫영상올림'); row('E02', null, '불합격봄', '데뷔전', '!실력합격', '인기합격'); row('E03', null, '데뷔전', '불합격봄', '첫불합격'); row('E04', null, '불합격봄', '데뷔전', '인기미달', '기회카드'); row('E05', null, '불합격봄', '데뷔전', '본뒤 L02 0'); row('E06', null, '불합격봄', '데뷔전', '평가다음날'); row('E07', null, '불합격봄', '데뷔전', '기회카드'); row('E08', 0, '불합격봄', '평가뒤데뷔');
  [-1, 34, 379, 0, 84, 412, -1, 151, 481, -1, 210, 525, -1, 264, 579, -1, 313, 623].forEach((a, i) => { const n = i + 1; row('R' + pd(n), a < 0 ? 'DAY' + (10 + i * 4) : a, n === 2 && st, n === 4 && '한적 촬영', n === 12 && '음방경험'); });
  for (let n = 1; n <= 16; n++) row('G' + pd(n), 336 + ((n - 1) % 4) * 84 + Math.floor((n - 1) / 4) * 21, n === 2 && '앨범 2', n === 6 && '재녹화', n === 13 && rec);
  row('C01', 10); row('C02', 0, '잔고마이너스'); row('C03', 98); row('C04', 182); row('C05', 0, '(개인작업 아무나 | 개인앨범)'); row('C06', 367); row('C07', 504, '흑자보고 2'); row('C08', 644);
  ['자리', '소극장', '대형', '첫연습기억', '기억못함', '모르겠다', '객석', '무대옆'].forEach((k, i) => row('Z' + pd(i + 1), null, '한곡만요 ' + k));
  // 2차 196편(conditional.ts eligibleStories)
  const st2 = '(음방경험 | 공연기록)';
  for (const e of S2) {
    const id = e.id, k = id[0], n = +id.slice(3), i = (n - 1) % 4, r = Math.floor((n - 1) / 4), c = [];
    if (e.ref) c.push(e.ref === 'F2-03' || e.ref === 'Z2-04' ? `답 ${e.ref} 1` : e.ref[0] === 'P' ? '글올린뒤 ' + e.ref : `본뒤 ${e.ref} 1`);
    if (k === 'L') c.push([n !== 3 && st2, '팀세트', '최근연습 3', st2, '(앨범 1 | 최근연습 3)', '최근결산 28', '시기 공백기', '팬싸 1', '개인작업 ' + IDS[i], st2, '결산 1', '결산 1'][r], `신뢰도 ${IDS[i]} ${r >= 9 ? 35 : 12}`);
    if (k === 'R') { const [a, b] = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]][Math.floor((n - 1) / 6)], p = (n - 1) % 6; if (!e.ref) c.push(p === 0 ? '최근연습 3' : p === 2 ? st2 : '시기 공백기'); c.push(`신뢰도합 ${IDS[a]} ${IDS[b]} 30`); }
    if (k === 'A') c.push(...(n === 28 ? ['이번음방', '라디오'] : n === 26 ? ['시기 활동중', '이번1위'] : n === 24 ? ['시기 활동중', '수록곡'] : n === 32 ? ['최근결산 28', '지난앨범계획'] : n === 29 ? ['최근결산 28', '지난앨범판매'] : n === 1 ? ['시기 준비기', '콘셉트다시'] : [n === 8 && '팀세트', ...(r < 4 ? ['시기 준비기', '컴백계획'] : r === 4 ? ['시기 활동중', '이번앨범나옴'] : r === 5 ? ['시기 활동중', '음방경험'] : r === 6 ? ['이번음방'] : ['최근결산 28', '앨범 1'])]));
    if (k === 'F') { if (n === 5) c.push('음방경험', '방송됨 사녹'); else if (i === 0) c.push(['음방경험', '음방경험', '음방경험', null, '공연기록', '팬싸 1'][r]); }
    if (k === 'H') c.push('시기 공백기', n === 1 && '리더 T02', n === 13 && '본뒤 L2-16 0', n === 14 && '답 L2-20 1', n === 15 && '답 L2-20 2', n === 19 && '본뒤 L2-06 0');
    if (k === 'C') c.push(['코어늘거나1위', '(잔고마이너스 | 지난여론 내림)', '월말보고 1', '결산 1'][r]);
    if (k === 'Z') c.push('결산 1', '!한곡만요 끝');
    row(id, e.after, c);
  }
}
const STAGES = ['콘셉트 회의', '녹음', '화보와 뮤직비디오', '음악방송', '팬사인회', '활동 결산', '공백기'];
const A1 = (n) => STAGES[n <= 4 ? 0 : n <= 8 ? 1 : n <= 16 ? 2 : n <= 20 ? 3 : n <= 24 ? 4 : n <= 28 ? 5 : 6];
const A2 = (n) => n <= 4 ? '콘셉트 회의' : n <= 16 ? '컴백 준비' : n <= 20 ? '앨범이 나온 뒤' : n <= 28 ? '음악방송' : '활동 결산';
const PAIRS = [['T01', 'T02'], ['T01', 'T03'], ['T01', 'T20'], ['T02', 'T03'], ['T02', 'T20'], ['T03', 'T20']], pn = (a, b) => NAME[a] + ' · ' + NAME[b];
const half = (d) => (typeof d !== 'number' ? '데뷔 전부터' : d < 168 ? '데뷔 첫 반년' : d < 336 ? '첫 1년' : d < 504 ? '2년 차 앞' : '2년 차 뒤');
const LANE = { A: '앨범 이야기', L: '개인 대화', R: '둘의 이야기', H: '공백기', F: '팬 이야기', C: '회사', G: '2년 차', Z: '2주년 공연', E: '떨어진 뒤' };
function series(e) {
  const k = e.id[0], two = e.id[2] === '-', n = +e.id.slice(two ? 3 : 1), { d, c } = rows[e.id], own = cast(e.lines, e.end, ...e.options.map((o) => o.lines));
  const base = d === null ? null : typeof d === 'string' ? `DAY ${d.slice(3)}부터` : d === 0 ? '데뷔한 날부터' : `데뷔 ${d}일 뒤부터`;
  const till = k === 'H' && two ? d + 151 : k === 'Z' && two ? [644, 660, 668, 672][Math.floor((n - 1) / 4)] : e.id === 'C08' ? 672 : null;
  let sub, who = own;
  if (k === 'A') sub = two ? A2(n) : A1(n);
  if (k === 'L') { const m = two ? IDS[(n - 1) % 4] : IDS[Math.floor((n - 1) / 6)]; sub = NAME[m]; who = uniq([m, ...own]); }
  if (k === 'R') { const p = two ? PAIRS[Math.floor((n - 1) / 6)] : PAIRS[Math.floor((n - 1) / 3)]; sub = pn(...p); who = uniq([...p, ...own]); }
  if (k === 'H') sub = half(d);
  if (k === 'F' || k === 'C') sub = half(d === 0 && k === 'C' ? 0 : d);
  if (k === 'G') sub = d < 504 ? '2년 차 앞' : '2년 차 뒤';
  if (k === 'Z') sub = two ? '공연을 준비하는 동안' : '공연을 마친 뒤';
  if (k === 'H' && two) who = uniq([IDS[(n - 1) % 4], ...own]);
  const c0 = epCond([...c]), cond = all(...(c0?.all ?? [c0]), T('첫 팀 네 명이 다 있음'), k === 'H' ? T('지난 공백기 이야기에서 5일 지남') : undefined);
  const rest = two && k === 'A' ? N('이번 제작 단계에서 같은 묶음 이야기가 아직 안 열림') : undefined;
  put({ id: sid(e.id), area: k === 'E' ? '결산' : '데뷔 뒤', lane: k === 'E' ? '데뷔 평가' : LANE[k], sub, order: typeof d === 'number' ? d + n / 100 : n / 100 - 1, title: e.title, kind: k === 'L' ? 'LINK' : k === 'F' ? 'PULSE' : '장면',
    when: (k === 'E' ? (e.id === 'E08' ? '떨어진 뒤 데뷔한 날부터' : '데뷔 평가에서 떨어진 뒤') : k === 'Z' && !two ? '2주년 공연 뒤' : (k === 'H' ? '공백기 · ' : '') + (till ? `데뷔 ${d}~${till - 1}일 뒤` : base)) + (two ? ' · 나흘에 한 편(데뷔 616일 뒤부터는 이틀에 한 편)' : ''),
    who, cond: rest ? all(...(cond?.all ?? [cond]), rest) : cond,
    beats: [{ id: 'main', lines: e.lines, ask: e.options.map((o, i) => ({ id: String(i), label: o.label, lines: o.lines })), after: e.end }], src: D(two ? 'conditional-276' : 'series-154') });
}

// ═════════ 돌발: 사건 51개(incidents.json + incidents.ts TRIGGERS)
const INC = data('incidents'), LIM = val(rules.incidents.limits), LIVE = val(rules.team.liveMiss), ACT = val(rules.activity.incidents);
const pct = (p) => +(p * 100).toFixed(2) + '%';
const TR = { // 누가 / 꼭 열림 / 가끔 열림 / 고르는 법. 숫자는 원본 t에서
  sick: ['멤버', '체력 H 이하'], late_night: ['멤버', '멘탈 H 이하', '멘탈 S 미만'], skip_practice: ['멤버', '의욕 H 이하', '의욕 S 미만'], guard_check: ['멤버', '경계심 H 이상', '경계심 S 이상'], settle_q: ['멤버', , ''], night_practice: ['멤버', '의욕 H 이상이면서 체력 C 이하', '의욕 S 이상이면서 체력 C15 이하'], family_call: ['멤버', , '멘탈 S 미만'], compare_post: ['그룹', , '그룹 인기 S 이상', '본업 실력이 가장 낮은 멤버'],
  group_silence: ['둘', '둘의 크랙 H 이상', '둘의 크랙 S 이상'], part_dispute: ['둘', , '둘의 배틀 S 이상', '방송 반응이 엇갈린 두 사람 먼저'], duo_request: ['둘', , '둘의 콤비 S 이상'], ceo_order: ['그룹', , ''], budget_cut: ['그룹', '회사 잔고 H원 미만', '대표 신임 S 미만'], fan_letter: ['그룹', , '팬덤 S 이상'], sasaeng: ['그룹', , '팬덤 S 이상'], live_slip: ['멤버', , '소통 S 미만'], opinion_drop: ['그룹', '여론 H 이하', '그룹 인기 S 이상'], rumor_article: ['그룹', , '그룹 인기 S 이상'], good_review: ['그룹', , '그룹 인기 S 이상', '장악과 매혹이 가장 높은 멤버'],
  stage_mishap: ['그룹', , '방금 무대 일정을 마침', '무대에 선 멤버'], variety_offer: ['그룹', , '그룹 인기 S 이상', '요즘 뜨는 멤버'], ceo_extra_gig: ['그룹', , ''], ceo_push_one: ['그룹', , '멤버가 둘 이상', '장악과 매혹이 가장 높은 멤버'], ceo_private: ['그룹', , ''], ceo_sponsor: ['그룹', , ''], ceo_settle_delay: ['그룹', , ''], ceo_rest_order: ['그룹', , '누군가 체력 S 미만'], ceo_award_push: ['그룹', , '누군가 체력 S 미만', '체력이 가장 낮은 멤버'], ceo_trainee_warn: ['그룹', , '멤버가 둘 이상', '본업 실력이 가장 낮은 멤버'],
  alone_practice: ['멤버', , '의욕 S 이상'], eval_eve: ['그룹', , '그 달 25일째부터(월말 평가가 다가올 때)', '본업 실력이 가장 낮은 멤버'], parent_call: ['그룹', , ''], dorm_snack: ['둘', , '둘의 콤비 S 이상'], skip_meal: ['멤버', , '체력 S 미만'], hair_shop: ['멤버', , '체력 S 미만'], after_stage: ['그룹', , '방금 무대 일정을 마침', '무대에 선 멤버'], name_search: ['멤버', , '멘탈 S 미만'],
  ceo_fansign_more: ['그룹', , '지금 활동기'], ceo_prerec_streak: ['그룹', , `지금 활동기이고 최근 사흘에 사전 녹화 ${ACT.prerecStreak}번 이상`], ceo_diet_order: ['그룹', , '지금 컴백 준비 중이거나 활동기', '장악과 매혹이 가장 높은 멤버'], ceo_overseas_add: ['그룹', , '지금 활동기'], act_sasaeng_cam: ['그룹', , `지금 활동기이고 코어 팬 ${ACT.sasaengCore}명 이상`], act_schedule_cancel: ['멤버', `지금 활동기이고 체력 ${ACT.cancelStamina} 이하`], act_fan_obsess: ['멤버', , `지금 활동기이고 멘탈 ${ACT.obsessMental} 미만`],
};
const LANE_I = (d) => d.family === '대표 지시' ? '대표 지시' : d.id.startsWith('live_mistake') || ['stage_mishap', 'after_stage', 'hair_shop', 'act_schedule_cancel', 'shoot_two_left', 'sports_injury', 'variety_offer'].includes(d.id) ? '현장' : d.side === '쌍' ? '둘 사이' : d.side === '팬' || d.side === '기사' ? '팬과 기사' : d.side === '회사' ? '회사' : '멤버';
const SUB_I = { '대표 지시': (d) => ['ceo_order', 'ceo_extra_gig', 'ceo_award_push', 'ceo_sponsor', 'ceo_fansign_more', 'ceo_prerec_streak', 'ceo_overseas_add'].includes(d.id) ? '일을 더 잡을 때' : '멤버를 두고 하는 지시', 멤버: (d) => ['sick', 'late_night', 'skip_meal', 'act_fan_obsess', 'name_search'].includes(d.id) ? '몸과 마음' : ['skip_practice', 'night_practice', 'alone_practice', 'eval_eve'].includes(d.id) ? '연습' : '생활' };
function incident(d) {
  const t = d.t ?? {}, r = TR[d.id], c = [], num = (s) => s.replace('C15', (t.stamina ?? 0) + 15).replace(/\bH\b|H(?=원)/, (t.hard ?? 0).toLocaleString('ko')).replace(/\bS\b/, t.soft).replace(/\bC\b/, t.stamina);
  if (t.period) c.push(T(t.period === 'post' ? '데뷔한 뒤' : '데뷔하기 전'));
  if (t.day) c.push(T(`DAY ${t.day + 1}부터`)); if (t.from) c.push(T(`DAY ${t.from + 1}부터`));
  if (t.ceo) c.push(T('대표 성향에 따라 잦기가 다름: ' + Object.entries(t.ceo).map(([k, v]) => v ? `${k} ×${v}` : `${k} 안 나옴`).join(' · ')));
  if (r) {
    const [, hard, soft, sel] = r, h = hard && T(num(hard)), s = soft !== undefined ? T([soft && num(soft), t.p !== undefined && `확률 ${pct(t.p)}`].filter(Boolean).join(' · ')) : undefined;
    c.push(h && s ? any(h, s) : h ?? s); if (sel) c.push(T('대상: ' + sel));
  } else if (d.id.startsWith('live_mistake')) c.push(T('지금 활동기'), T(`${{ vocal: '메인보컬', dance: '메인댄서', rap: '메인래퍼' }[d.id.slice(13)]} 실력이 나머지 멤버 평균보다 ${LIVE.gap} 이상 낮음`, at('TEAM/roles', null, 'main-' + d.id.slice(13))), T(`확률 ${pct(LIVE.p)} · 한 번 나오면 ${LIVE.restDays}일 쉼`));
  else if (d.id === 'birthday') c.push(T('멤버 생일 아침'), N('자정에 축하 인사를 안 보냄'));
  else if (d.id === 'sports_injury') c.push(T('운동대회에서 멤버가 넘어짐', at('LIFE/sports')));
  else if (d.id === 'exit_after') c.push(T('면담 끝에 멤버가 팀을 떠남', at('LIFE/exit')));
  else if (d.id === 'shoot_two_left') c.push(T('메일로 잡은 화보 촬영이 끝나기 20분 전', SHOOT));
  if (['sick', 'good_review', 'live_slip'].includes(d.id)) c.push(N('처음 여덟 주가 아님'));
  if (d.family) c.push(T(`다른 ${d.family}가 ${INC.familyGap[d.family]}일 안에 없었음`));
  const rest = LIM.restById[d.id]; if (rest) c.push(T(`누구에게든 온 지 ${rest}일 지남` + (d.id === 'settle_q' ? '(공백기에는 28일)' : '')));
  const mail = /^(대표|트레이너|경영지원팀|[^:：]{2,10}): /.exec(d.text), generic = d.side === '멤버' || /\{이름/.test(d.text) || d.channel === 'dm';
  const speaker = mail ? mail[1] : d.channel === 'dm' ? '멤버' : d.channel === 'news' ? '기사' : '', body = mail ? d.text.slice(mail[0].length) : d.text;
  const def = d.default, how = (id) => 'fixed' in def ? def.fixed === id && ['답하지 않으면 이 답으로 끝남'] : [def.high === id && `답하지 않으면 ${core.labels.TEMPER_LABEL[def.by]} 50 이상인 멤버는 이 답`, def.low === id && `답하지 않으면 ${core.labels.TEMPER_LABEL[def.by]} 50 미만인 멤버는 이 답`].filter(Boolean);
  const opts = (rep = {}) => d.options.map((o) => {
    const ck = o.check, reply = rep[o.id] ?? o.reply;
    return { id: o.id, label: o.label, fx: [...weak(o.effects), ...(ck ? [`판정 ${SKILL[ck.skill]} · ${APT[ck.apt]}${ck.mod ? ' ' + sg(ck.mod) : ''}`, ...weak(o.success).map((x) => when('성공하면 ', 'ok', x)), ...weak(o.fail).map((x) => when('실패하면 ', 'bad', x)), vn(`나 ${SKILL[ck.skill]} 경험 +1(크게 성공하면 +2)`, '', ck.skill, 1)] : []), ...(how(o.id) || [])],
      lines: [...(o.after ?? []).map((l) => obj(l)), ...(reply ? talk(rep.__who ?? '멤버', reply) : [])], cond: all([...Object.entries(o.need ?? {}).map(([k, v]) => T(`${SKILL[k]} ${v}단계 이상`)), o.extend && T('뒤 일정 · 대관 · 잔고가 될 때')]) };
  });
  const beats = [{ id: 'main', lines: [...lines(speaker, fill(body)), ...(d.scene ?? []).map((l) => obj(l))], ask: opts() }, ...(STORY[d.id]?.(d, opts) ?? []), ...TEAMFX(d)];
  put({ id: 'INC/' + d.id, area: '돌발', lane: LANE_I(d), sub: SUB_I[LANE_I(d)]?.(d), title: d.title.replace(/^(대표 메일|경영지원팀 메일|트레이너 메일|모니터링|기사 알림|현장)[: ·]+\s*/, '') || d.title,
    kind: { dm: 'LINK', group: '단톡', mail: '메일', news: '알림', system: '장면' }[d.channel],
    when: [d.id === 'birthday' ? '생일 아침' : ['sports_injury', 'exit_after', 'shoot_two_left'].includes(d.id) ? '그 일이 있는 날' : r?.[1] && r[2] === undefined ? '조건이 맞는 날' : '조건이 맞는 날 가끔', d.deadline >= 1440 ? `${Math.round(d.deadline / 1440)}일 안에 답` : d.deadline % 60 ? `${d.deadline}분 안에 답` : `${d.deadline / 60}시간 안에 답`].join(' · ') + (r ? ` · 다시 오기까지 ${d.cooldown}일` : ''),
    who: d.id === 'shoot_two_left' ? IDS : generic || ['멤버', '쌍', '현장'].includes(d.side) ? IDS : [], cond: all(c), beats, src: D('incidents') });
}
// 첫 여덟 주에는 같은 사건이 멤버마다 다른 글로 온다(first-team-stories.ts)
const FTS = core.first_team_stories, EIGHT = T('처음 여덟 주(첫 팀 네 명)');
const perMember = (key) => (d, opts) => IDS.map((m) => { const x = FTS.$rows[key][m]; return { id: m, cond: all(EIGHT, T(NAME[m] + '일 때')), lines: x.ask && key !== 'skip_practice' ? talk(NAME[m], x.ask) : [], ask: opts({ ...x, __who: NAME[m] }) }; });
const STORY = {
  act_fan_obsess: () => {
    const script = data('taegeon-search');
    const scene = rows => rows.map(text => ['', text]);
    return [{ id: 'T02', cond: T('첫 팀 진태건 · 어제 라이브 첫 선택 전'), lines: scene(script.intro) },
      ...['phone','together','leave'].map(id => {
        const { label, after, later } = script[id];
        return { id: 'T02-' + id, cond: T('진태건 · ' + label, at('INC/act_fan_obsess', id, 'main')),
          lines: scene([label, ...after, ...later]) };
      })];
  },
  family_call: perMember('family_call'), settle_q: perMember('settle_q'),
  skip_practice: (d, opts) => IDS.map((m) => ({ id: m, cond: all(EIGHT, T(NAME[m] + '일 때')), lines: [['트레이너', `트레이너입니다. ${NAME[m]} 씨 첫 시간 출석 칸이 비어 있습니다. 늦게 들어왔는지 그날 못 왔는지 본인에게도 확인 부탁드립니다.`]], ask: opts({ ...FTS.$rows.skip_practice[m], __who: NAME[m] }) })),
  birthday: (d, opts) => IDS.map((m) => ({ id: m, cond: all(EIGHT, T(NAME[m] + ' 생일')), lines: [['', `오늘은 ${NAME[m]} 생일이다. 단체방에 축하한다고 쓰다가 전송 버튼 앞에서 손을 멈췄다. 여기다 쓰면 케이크는 언제 꺼내지.`]], ask: opts({ ...FTS.$rows.birthday[m], __who: NAME[m] }) })),
};
const SHOOT = at('SHOOT/offer', 'yes');
// 판정이 실패하면 다른 말이 온다(storyReply를 그대로 부른다)
const reply8 = (story, id, ok) => { const i = { story: { ...story }, members: [], id: '' }; const r = FTS.storyReply(i, id, ok); return r ?? i.story.outcome; };
const twoWay = (list, id, who, ok, no) => list.map((o) => (o.id !== id ? o : { ...o, lines: [...talk(who, ok).map((l) => [...l, '성공하면']), ...talk(who, no).map((l) => [...l, '실패하면'])] }));
for (const [key, id] of [['settle_q', 'audit'], ['skip_practice', 'ask']]) { const f = STORY[key]; STORY[key] = (d, opts) => f(d, opts).map((b) => ({ ...b, ask: twoWay(b.ask, id, NAME[b.id], FTS.$rows[key][b.id][id], reply8({}, id, false)) })); }
STORY.duo_request = (d, opts) => Object.entries(FTS.pitches).flatMap(([p, x]) => {
  const [a, b] = p.split('|'), door = p === 'T01|T03', who = NAME[x.from], q = (k) => quote(d.options.find((o) => o.id === k).label), ev = (ans) => (at('INC/duo_request', ans, p)), fan = d.options.find((o) => o.id === 'plan').success['group.fandom'];
  const ask = twoWay(opts({ pass_up: door ? reply8({ pair: p, door: {} }, 'pass_up', true) : x.ready, plan: x.ready, later: x.later, __who: who }), 'plan', who, x.ready, reply8({ pair: p }, 'plan', false)).map((o) => (o.id !== 'plan' ? o : { ...o, fx: o.fx.map((t) => (peel(t).text === `성공하면 그룹 팬덤 ${sg(fan)}` ? vn(`둘이 찍은 영상이 올라가면 그룹 팬덤 ${sg(fan)}`, '', 'fandom', fan, 'if') : t)) }));
  return [{ id: p, cond: all(EIGHT, T(pn(a, b)), door ? T('DAY 15부터 DAY 42까지') : undefined), lines: talk(who, x.ask), ask, after: door ? [['', '「여덟번째 레인 보셨어요?」 장면으로 열림']] : undefined },
    { id: p + '-again', cond: all(EIGHT, T(pn(a, b)), any(T(`첫 부탁에 ${q('later')} 고름`, ev('later')), T(`첫 부탁에 ${q('plan')} 골랐는데 실패함`, ev('plan'))), N('둘이 찍은 영상이 아직 없음'), T('같은 둘은 두 번까지')), lines: talk(who, x.again), ask }];
});
STORY.opinion_drop = (d, opts) => [['false', false], ['true', true]].map(([id, truth]) => {
  const i = { id: 'opinion_drop', members: [] }, st = { firstWeek08: { free: true }, day: 14, members: IDS.map((m) => ({ id: m, name: NAME[m] })), incidents: [] };
  FTS.introduction(st, i, truth); const r = i.story.report, p = val(rules.life.press).truth.past;
  return { id, cond: all(EIGHT, truth ? T(`기사가 사실임 · 확률 ${pct(p)}`) : N(`기사가 사실이 아님 · 확률 ${pct(1 - p)}`)), lines: [['기사', r.title], ['기사', r.body], ...r.check.split('\n').map((l) => ['', l, '확인한 내용'])], ask: opts().map((o) => ({ ...o, lines: [[o.id === 'reveal' ? '공식 계정' : '', reply8({ report: r }, o.id, true)]] })) };
});
// 팀 역할이 사건에 보태는 일(team.ts leaderOnIncident · teamOnResolve)
const ROLE = data('concepts').roles, TMR = Object.fromEntries(Object.entries(rules.team).filter(([k]) => k[0] !== '_').map(([k, v]) => [k, val(v)]));
const HAS_LEAD = T('데뷔 역할 회의에서 리더를 정함', at('TEAM/roles', null, 'leader'));
const TEAMFX = (d) => d.family === '대표 지시' ? [{ id: 'leader', kind: 'LINK', wait: '메일이 온 바로 그때', cond: HAS_LEAD, lines: [['리더', ROLE.leaderOrder]], after: [['', `리더 멘탈 ${sg(-TMR.leader.ceoOrderMental)}`]] }]
  : TMR.leaderConflict.ids.includes(d.id) ? [{ id: 'leader', cond: all(HAS_LEAD, T('리더가 그 둘이 아님'), T('답하고 둘의 크랙이 줄었음', at('INC/' + d.id, null, 'main'))), lines: [['', fill(ROLE.leaderHelp, { 리더: '○○' })]], after: [['', '리더와 둘 사이가 좋을수록 둘의 크랙이 더 줄어듦']] }]
  : d.id.startsWith('live_mistake') ? [{ id: 'swapped', cond: all(T(`${quote(d.options.find((o) => o.id === 'swap').label)} 고름`, at('INC/' + d.id, 'swap', 'main')), T(`${ROLE.axes[d.id.slice(13)]} 실력이 더 좋은 멤버가 있음`)), lines: [['', fill(ROLE.liveSwap, { 축: ROLE.axes[d.id.slice(13)], 이름: '○○', 새이름: '△△' })]], after: [['', `새로 메인이 된 멤버 의욕 ${sg(TMR.parts.upMotivation)} · 멘탈 ${sg(-TMR.parts.upPressure)}`], ['', `메인을 내준 멤버 의욕 ${sg(-TMR.parts.downMotivation)}`]] }] : [];

// ═════════ 활동: 개인 활동(광고 · 연기 · 편집 · 작사 · 작곡)
const PC = data('project-casting'), PF = data('project-field'), PR = data('project-release'), PN = data('project-fandom'), FR = data('fandom-response'), CFG = rules.notebook.personalSettlement.value.casting;
const JOB = { advert: '광고', acting: '연기', editing: '편집', lyrics: '작사', music: '작곡' }, AXIS = { T01: '표승재' };
const REPLY = (m, k) => `REPLY/${m}/${k}`;
const NEXT_JOB = (/\(hit\?'\s*([^']+)'/.exec(code('core/personal-settlement.ts')) ?? (() => { throw Error('다음 일정 글이 바뀜'); })())[1];
for (const w of ['광고 계약 방식', '>단건<', "'전속'"]) if (!code('ui/Review.tsx').includes(w)) throw Error('광고 계약 글이 바뀜: ' + w);
const RENEW = /renew\?'([^']{30,})'/.exec(code('ui/Review.tsx'))[1];
function jobs() {
  const F = CFG.field, RL = CFG.release, FN = RL.fandom, RS = CFG.response;
  for (const [j, jn] of Object.entries(JOB)) {
    const c = PC[j], P = c.client, id = (k) => `JOB/${j}/${k}`;
    put({ id: id('cast'), area: '활동', lane: '개인 활동', sub: jn, title: `${jn} · 섭외`, kind: '메일', when: '그 달 정산서를 다 처리한 뒤 · 마지막 참여일 전날까지', who: IDS, cond: all(T('데뷔한 뒤'), T('이달 개인 활동 제안이 이 일로 옴')), src: D('project-casting'), beats: [
      { id: 'offer', lines: [[P, c.brief]] },
      { id: 'public', cond: T('대중에게 가장 알려진 멤버를 원함'), lines: [[P, c.publicReason]] }, { id: 'fan', cond: T('팬이 가장 많은 멤버를 원함'), lines: [[P, c.fanReason]] },
      ...(j === 'advert' ? [{ id: 'renew', cond: T(`이달에 끝나는 전속 계약이 있고 그 멤버 값이 ${CFG.brand.renewAt} 이상`, at(id('cast'), 'exclusive', 'contract')), lines: [[P, RENEW]] }] : []),
      { id: 'callback', cond: T('지난달 이 일의 성과가 크게 나 같은 멤버를 다시 찾음', at(id('release'), null, 'hit')), lines: [[P, c.callback]] },
      { id: 'pitch', cond: T(`${NAME[c.volunteer]}가 손을 듦`.replace('진태건가', '진태건이')), lines: [[NAME[c.volunteer], c.pitch]] },
      { id: 'pitch-swap', cond: T(`${NAME[c.volunteer]}를 원해서 ${NAME[c.request]}가 손을 듦`.replace('진태건를', '진태건을').replace('진태건가', '진태건이')), lines: [[NAME[c.request], c.alternatePitch]],
        ask: undefined },
      { id: 'assign', lines: [['', '누구에게 맡길지 고른다. 참여일은 ' + CFG.days.join('일과 ') + '일 가운데 하루.']], ask: IDS.map((m) => ({ id: m, label: NAME[m] + '에게 맡긴다', fx: [vn(`${NAME[m]} 신뢰도 ${sg(CFG.trust)}`, m, 'rapport', CFG.trust), v(`지난달이나 이달에 맡은 멤버를 또 고르면 못 간 멤버 신뢰도 ${sg(CFG.overlookedTrust)} · 둘 크랙 ${sg(CFG.tension)}(차이가 ${CFG.severeGap}번 이상이면 ${sg(CFG.severeTrust)} · ${sg(CFG.severeTension)})`, it('each', 'rapport', CFG.overlookedTrust, { when: 'if' }), it('two', 'crack', CFG.tension, { when: 'if' })), v(`다른 멤버가 이어받으면 둘 콤비 ${sg(CFG.cooperation)}, 전에 밀렸던 멤버면 둘 크랙도 ${sg(CFG.repair)}`, it('two', 'combi', CFG.cooperation, { when: 'if' }), it('two', 'crack', CFG.repair, { when: 'if' }))], cond: j === 'advert' ? T(`${NAME[m]}에게 다른 광고 계약이 없음`) : undefined })) },
      ...(j === 'advert' ? [{ id: 'contract', cond: all(T('맡길 멤버를 고름', at(id('cast'), null, 'assign')), T(`그 멤버의 매혹과 인지 · 팬으로 셈한 값 ${CFG.brand.tiers.at(-1).at} 이상`)), lines: [['', '광고 계약 방식']], ask: [{ id: 'single', label: '단건' }, { id: 'exclusive', label: '전속', fx: [...CFG.brand.tiers.map((x) => `값 ${x.at} 이상이면 ${x.months}달 · 계약금 ×${x.multiple}`), `이어서 다시 맺으면 계약금 +${Math.round(CFG.brand.renewBonus * 100)}%`, '계약이 끝날 때까지 그 멤버는 다른 광고를 못 맡음'] }] }] : []),
    ] });
    const f = PF[j], choices = ['take', 'learn', 'trust'], skill = STAT[CFG.performanceSkill[j]];
    const fx = { take: [`현장 점수 ${sg(F.take.score)}`, vn(`맡은 멤버 체력 ${sg(F.take.stamina)}`, 'each', 'stamina', F.take.stamina)], learn: [`현장 점수 ${sg(F.learn.score)}`, v(`맡은 멤버 ${skill} ${sg(F.learn.skill)}`, it('each', CFG.performanceSkill[j], F.learn.skill))], trust: [`현장 점수 ${sg(F.trust.score)}`, vn(`맡은 멤버 신뢰도 ${sg(F.trust.rapport)}`, 'each', 'rapport', F.trust.rapport)] };
    put({ id: id('field'), area: '활동', lane: '개인 활동', sub: jn, title: `${jn} · ${f.title}`, kind: '장면', when: '맡긴 멤버가 참여하는 날', who: IDS, src: D('project-field'), cond: T('이 일을 멤버에게 맡김', at(id('cast'))),
      beats: IDS.map((m) => ({ id: m, cond: T(`${NAME[m]}에게 맡김`, at(id('cast'), m, 'assign')), lines: [...f.lines.map((l) => joined(l)), [NAME[m], f.members[m].ask]], ask: choices.map((k) => ({ id: k, label: f.choices[k], fx: fx[k], lines: [[NAME[m], f.members[m][k]]], cond: k === 'take' ? T(`${NAME[m]} 체력 ${-F.take.stamina} 이상`) : undefined })) })).concat({ id: 'result', kind: 'LINK', wait: '그날 일을 마친 뒤', lines: [['맡은 멤버', c.result], ['맡은 멤버', NEXT_JOB, '성과가 크게 날 만큼 잘했을 때 이어서']] }) });
    const r = PR[j], TI = { quiet: ['조용히 지나감', `성과 ${RL.solidAt} 미만`], solid: ['꾸준한 반응', `성과 ${RL.solidAt} 이상`], hit: ['크게 터짐', `성과 ${CFG.performanceAt} 이상`] }, pw = CFG.publicWeight[j], n2 = (x) => sg(+x.toFixed(2));
    put({ id: id('release'), area: '활동', lane: '개인 활동', sub: jn, title: `${jn} · 공개`, kind: 'PULSE', when: `참여한 날에서 ${RL.delay[j]}일 뒤`, who: IDS, src: D('project-release'), cond: T('현장 일을 마침', at(id('field'))),
      beats: Object.entries(TI).map(([k, [n, t]]) => ({ id: k, cond: T(`${t} · ${n}`), lines: [['기사', fill(r[k].news)], [pulse(r[k].author), fill(r[k].text)], ...r[k].lines.map((l) => ['댓글', fill(l)]), ['BUZZ', fill(r[k].buzz)]], after: [['', `맡은 멤버 대중 인지 ${n2(RL[k].gain * pw)} · 코어 팬 ${n2(RL[k].gain * (1 - pw))}`], ['', `성과 = (${jo(skill, '과/와')} 그 일에 맞는 인지 · 팬의 평균) + 현장 점수`]] })) });
    const p = PN[j], RT = { team: ['팀 전체로 관심이 번짐', `다른 멤버보다 ${FN.lead} 이상 앞서지 않음`], solo: ['한 사람에게 관심이 쏠림', `다른 멤버보다 ${FN.lead} 이상 앞섬`], split: ['팬들이 갈라짐', `다른 멤버보다 ${FN.lead} 이상 앞서고 ${FN.recentDays}일 안에 또 같은 멤버가 공개됨`] };
    const tx = (o) => Object.entries(o).filter(([k, v]) => v && k !== 'likes').map(([k, v]) => (k === 'core' ? '맡은 멤버 코어 팬 ' : '그룹 ' + STAT[k] + ' ') + sg(v)).join(' · ');
    put({ id: id('fan'), area: '활동', lane: '개인 활동', sub: jn, title: `${jn} · 공개 뒤 팬 반응`, kind: 'PULSE', when: `공개하고 ${FN.delay}일 뒤`, who: IDS, src: D('project-fandom'), cond: all(T('공개 반응이 크게 터짐', at(id('release'), null, 'hit')), T('멤버가 둘 이상')),
      beats: Object.entries(RT).map(([k, [n, t]]) => ({ id: k, cond: T(`${t} · ${n}`), lines: [[pulse({ team: 'fan_all', solo: 'fan_light', split: 'fan_critic' }[k]), fill(p[k].text)], ...p[k].lines.map((l) => ['댓글', fill(l)]), ['BUZZ', fill(p[k].buzz)]], after: [['', tx(FN[k])]] })) });
    const tt = FR.topics[j], fxr = { notice: [vn(`그룹 여론 ${sg(RS.notice.opinion)}`, '', 'opinion', RS.notice.opinion)], team: [vn(`그룹 여론 ${sg(RS.team.opinion)}`, '', 'opinion', RS.team.opinion), vn(`그룹 팬덤 ${sg(RS.team.fandom)}`, '', 'fandom', RS.team.fandom), vn(`그 멤버와 나머지 콤비 ${sg(RS.team.combi)}`, 'two', 'combi', RS.team.combi)], protect: [vn(`그 멤버 신뢰도 ${sg(RS.protect.rapport)}`, 'each', 'rapport', RS.protect.rapport), vn(`그 멤버 멘탈 ${sg(RS.protect.mental)}`, 'each', 'mental', RS.protect.mental)], wait: [vn(`그 멤버 신뢰도 ${sg(RS.wait.rapport)}`, 'each', 'rapport', RS.wait.rapport)] };
    put({ id: id('reply'), area: '활동', lane: '개인 활동', sub: jn, title: `${jn} · 갈라진 팬들에게 답하기`, kind: '장면', when: '팬들이 갈라진 다음 날', who: IDS, src: D('fandom-response'), cond: T('팬들이 갈라짐', at(id('fan'), null, 'split')),
      beats: IDS.map((m) => ({ id: m, cond: T(`${NAME[m]}의 일`), lines: [[NAME[m], tt.ask[m]]], ask: ['notice', 'team', 'protect', 'wait'].map((k) => ({ id: k, label: FR.actions[k].label, fx: fxr[k], cond: k === 'notice' || k === 'team' ? T('공식 계정을 쓸 수 있음') : undefined,
        lines: [...(k === 'notice' ? [['공식 계정', tt.notice], ...FR.noticeLines.map((l) => ['댓글', l])] : k === 'team' ? [['공식 계정', FR.team.text], ...FR.team.lines.map((l) => ['댓글', l])] : []), ['', FR.actions[k].result], ['', FR.beats[m][k]], ...FR.replies[m][k].map((l) => [NAME[m], l])] })) })) });
  }
  // 섭외를 정하자마자 오는 연락
  const picked = (m) => Object.keys(JOB).map((j) => T(`${JOB[j]} 섭외에 ${jo(NAME[m], '을/를')} 고름`, at(`JOB/${j}/cast`, m, 'assign'))), others = (m) => any(IDS.filter((x) => x !== m).flatMap(picked));
  put({ id: 'CAST/reply', area: '활동', lane: '개인 활동', sub: '두 사람의 자리', title: '섭외를 정하고 나서 온 연락', kind: 'LINK', when: '섭외를 정한 바로 그때', who: IDS, src: D('project-casting'), beats: IDS.flatMap((m) => [
    { id: 'missed-' + m, cond: all(others(m), T(`같은 멤버가 잇달아 뽑혀 ${jo(NAME[m], '이/가')} 못 감`)), lines: [[NAME[m], PC.missed[m]]] },
    { id: 'severe-' + m, cond: all(others(m), T(`${jo(NAME[m], '이/가')} 맡은 횟수가 ${CFG.severeGap}번 이상 적음`)), lines: [[NAME[m], PC.severe[m]]] },
    { id: 'return-' + m, cond: all(any(picked(m)), T(`전에 밀렸던 ${NAME[m]}에게 차례가 돌아옴`, at('CAST/reply', null, 'missed-' + m))), lines: [[NAME[m], PC.return[m]]] }]) });
  // 잇달아 뽑혔을 때 두 사람이 부딪히는 장면
  const E = data('casting-pairs'), I = data('casting-interventions'), W = data('casting-followups'), V = CFG.intervention;
  for (const [k, [title, ...ls]] of Object.entries(E)) {
    const [a, b] = k.split(':');
    const vf = { peer: [vn(`${NAME[b]} 신뢰도 ${sg(V.trust)}`, b, 'rapport', V.trust)], lead: [vn(`${NAME[a]} 신뢰도 ${sg(V.trust)}`, a, 'rapport', V.trust)], bridge: [vn(`둘 콤비 ${sg(V.cooperation)}`, 'two', 'combi', V.cooperation), vn(`둘 크랙 ${sg(V.ease)}`, 'two', 'crack', V.ease)], rival: [vn(`둘 배틀 ${sg(V.rivalry)}`, 'two', 'battle', V.rivalry)], cold: [vn(`둘 크랙 ${sg(V.cold)}`, 'two', 'crack', V.cold)] };
    put({ id: 'CAST/' + k, area: '활동', lane: '개인 활동', sub: '두 사람의 자리', title: `${title} · ${NAME[a]}, ${NAME[b]}`, kind: '장면', when: '섭외를 정한 날부터 참여일 전까지', who: [a, b], src: D('casting-pairs'),
      cond: all(any(Object.keys(JOB).map((j) => T(`${JOB[j]}를 ${NAME[a]}에게 맡김`.replace(/(광고|연기)를/, '$1를').replace(/(편집|작곡)를/, '$1을'), at(`JOB/${j}/cast`, a, 'assign')))), T(`${NAME[a]}가 잇달아 뽑히고 ${NAME[b]}는 못 감`.replace('진태건가', '진태건이').replace('진태건는', '진태건은')), N('이 둘의 장면을 아직 안 봄')),
      beats: [{ id: 'main', lines: ls.map((l) => joined(l)), ask: I[k].map((o) => ({ id: o.id, label: o.label, fx: vf[o.id], lines: o.lines.map((l) => joined(l)) })) },
        ...I[k].filter((o) => W[k]?.[o.id]).map((o) => ({ id: 'after-' + o.id, kind: 'LINK', wait: '참여일이 지난 뒤', cond: T(`${quote(o.label)} 고름`, at('CAST/' + k, o.id, 'main')), lines: W[k][o.id].lines.map((l) => [NAME[W[k][o.id].sender], l]) }))] });
  }
}
const PULSE_NAME = Object.fromEntries(data('feed').fans.map((f) => [f.id, f.nick]));
const pulse = (a) => PULSE_NAME[a] ?? '팬';

for (const e of [...S1, ...S2]) series(e);
for (const d of INC.incidents) incident(d);
jobs();

// ═════════ 여기부터 화면마다 하나씩: 연습 · 앨범 · 무대 · 공연 · 회사 · 시상식 · 떠난 사람
const BIG = data('big-stage'), LIFE = data('life'), ACTD = data('activity'), REV = data('review'), LR = Object.fromEntries(Object.entries(rules.life).map(([k, v]) => [k, val(v)]));
const rv = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => k[0] !== '_').map(([k, v]) => [k, val(v)]));
const AR = rv(rules.activity), SR = rv(rules.song), CR = rv(rules.concert), BR = rv(rules.budget), CO = rv(rules.company), WR = rv(rules.memberWork), ALR = rv(rules.alumni), PRR = rv(rules.pressure), MC = rv(rules.managerCareer), SHO = val(rules.showOperations);
const V = (m) => ({ 이름: NAME[m] }), [이, 을, 은, 과] = ['이/가', '을/를', '은/는', '과/와'].map((p) => (n) => jo(n, p));
const NEWS = data('feed'), VAR = { 라이벌회사: NEWS.rivalCompany, 라이벌: '라이벌 팀', 출신: '우리 팀 출신', 회사: '우리 회사', 기자: '기자' };
/** 「이름: 말」이면 이름과 말로 나눈다 */
const said = (t, v) => String(t).split('\n').filter((x) => x.trim()).map((x) => { const y = fill(x, v), m = /^([^:「“]{1,12}): ([\s\S]*)$/.exec(y); return m ? [m[1], m[2]] : ['', y]; });
const sys = (t) => [['', t]], note = (...t) => t.flat().filter(Boolean).map((x) => ['', x]);
const paras = (a) => a.filter((x) => x.trim()).map((x) => { const m = /^“([\s\S]*)”$/.exec(x); return ['', x]; });
const man = (n) => (n >= 10000 ? (n / 10000).toLocaleString('ko') + '만원' : n + '원');
const P = (p) => Math.round(p * 100) + '%';
const act = (lane, sub) => ({ area: '활동', lane, sub }), after = (lane, sub) => ({ area: '데뷔 뒤', lane, sub });

// ── 연습: 멤버마다 처음 남긴 기록 · 둘이 정한 연습 · 멤버가 고른 연습 · 오전과 오후
const TK = data('first-takes');
for (const m of IDS) { const [title, scene, line, again] = TK[m]; put({ id: 'TAKE/' + m, ...act('연습', '처음 남긴 기록'), title, kind: '장면', when: `${NAME[m]}의 첫 기록을 여는 날`, who: [m], cond: T(`${NAME[m]}의 연습 · 무대 · 홍보 기록이 처음 생김`), beats: [{ id: 'main', lines: [['', scene], [NAME[m], line]] }, { id: 'again', cond: T('사진첩에서 다시 봄', at('TAKE/' + m, null, 'main')), lines: [[NAME[m], again]] }], src: D('first-takes') }); }
put({ id: 'PHOTO/record:T01', ...act('연습', '처음 남긴 기록'), title: '첫 녹음', kind: '장면', when: '녹음을 처음 마친 날', who: ['T01'], cond: all(T('표승재가 팀에 있음'), T('컴백 준비 「녹음」을 마침', at('TASK/act_prep_record')), N('첫 녹음 사진을 아직 안 받음')), beats: [{ id: 'main', lines: [['', TK.T01[1]], ['표승재', TK.T01[2]]] }], src: C('first-takes') });
const FL = { vocal: '보컬', dance: '댄스', rap: '래핑', charm: '매혹' }, PPR = data('pair-practice'), PU = PPR.ui, MPR = data('member-practice'), MU = MPR.ui, MP = rv(rules.memberPractice);
for (const p of PPR.pairs) {
  const [a, b] = p.ids, id = 'TOGETHER/' + p.ids.join('+'), from = (beat, ans) => (at(id, ans, beat)), say = (l) => l.map(([w, t]) => [NAME[w], t]), miss = (l) => l.slice(1).map((t) => [NAME[l[0]], t]), to = Object.entries(p.memo.to ?? {});
  put({ id, ...act('연습', PU.label), title: `${pn(a, b)} · ${FL[p.focus]} 맞추기`, kind: '장면', when: `DAY ${MP.fromDay + 1}부터 월요일`, who: [a, b], src: D('pair-practice'),
    cond: all(T(`둘이 ${FL[p.focus]} 연습을 서로 다른 날 ${MP.needDays}번 함(지난 ${MP.pairDays}일)`), T(`같은 말은 ${MP.lineDays}일 지나야 다시 나옴`)),
    beats: [
      { id: 'first', cond: T('둘이 맞추는 것을 곁에서 처음 봄'), lines: say(p.first) },
      { id: 'plan', wait: '월요일', lines: sys(`${pn(a, b)} · ${FL[p.focus]} · ${PU.label}`), ask: [{ id: 'see', label: PU.see }, { id: 'mine', label: PU.mine, fx: ['내가 짠 주간표 그대로 감'] }] },
      { id: 'morning', wait: '그날 아침', cond: T(`${quote(PU.see)} 고름`, from('plan', 'see')), lines: sys(`오늘 ${pn(a, b)} ${FL[p.focus]} 연습`), ask: [{ id: 'own', label: PU.own }, { id: 'check', label: PU.check }] },
      { id: 'own', cond: all(T(`${quote(PU.own)} 고름`, from('morning', 'own')), T('연습을 곁에서 봄')), lines: say(p.own) },
      ...(p.ownSeen ? [{ id: 'ownSeen', cond: all(T(`${quote(PU.own)} 고름`, from('morning', 'own')), T('전에 둘이 처음 맞추는 것을 본 적 있음', from('first'))), lines: say(Array.isArray(p.ownSeen[0]) ? p.ownSeen : [p.ownSeen]) }] : []),
      ...(p.ownChecked ? [{ id: 'ownChecked', cond: all(T(`이번에는 ${quote(PU.own)} 고름`, from('morning', 'own')), T(`바로 앞 연습에서는 ${quote(PU.check)} 고름`, from('morning', 'check')), T('연습을 곁에서 봄')), lines: say(Array.isArray(p.ownChecked[0]) ? p.ownChecked : [p.ownChecked]) }] : []),
      { id: 'check', cond: all(T(`${quote(PU.check)} 고름`, from('morning', 'check')), T('연습을 곁에서 봄')), lines: sys(p.memo.name) },
      { id: 'missedOwn', kind: 'LINK', wait: '그날 밤', cond: all(T(`${quote(PU.own)} 고름`, from('morning', 'own')), N('연습을 곁에서 못 봄')), lines: miss(p.missedOwn) },
      { id: 'missedCheck', kind: 'LINK', wait: '그날 밤', cond: all(T(`${quote(PU.check)} 고름`, from('morning', 'check')), N('연습을 곁에서 못 봄')), lines: miss(p.missedCheck) },
      { id: 'again', wait: '다음 주', cond: all(T('지난주에 둘이 정한 대로 함', from('morning', 'own')), T(`${quote(fill(PU.load ?? MU.loadPair, { 이름A: NAME[a], 이름B: NAME[b], 종목: FL[p.focus] }), 40)}로 빈 날에 다시 넣음`), T('연습을 곁에서 봄')), lines: say(p.again) },
      { id: 'memo', wait: '다음 주', cond: all(T('지난주에 점검할 곳을 고름', from('morning', 'check')), T(`${이(NAME[p.memo.who])} 이번에는 다른 멤버와 ${FL[p.focus]} 연습을 함`), T('연습을 곁에서 봄')), lines: [['', `적어 둔 것: ${p.memo.name}`], [NAME[p.memo.who], p.memo.say], ...to.map(([w, t]) => [NAME[p.memo.who], t, `${과(NAME[w])} 맞출 때`])] },
    ] });
}
for (const [m, x] of Object.entries(MPR.members)) {
  const id = 'CHOICE/' + m, f = FL[x.focus], from = (ans) => (at(id, ans, 'ask')), v = { 이름: '○○' };
  put({ id, ...act('연습', MU.label), title: `${NAME[m]} · ${f} 연습 부탁`, kind: '장면', when: `DAY ${MP.fromDay + 1}부터 월요일`, who: [m], src: D('member-practice'),
    cond: all(T(`${이(NAME[m])} ${f} 연습을 서로 다른 날 ${MP.needDays}번 함(지난 ${MP.windowDays}일)`), T(`같은 말은 ${MP.lineDays}일 지나야 다시 나옴`), N('답을 기다리는 다른 멤버 부탁이 없음'), N('이번 주에 둘이 정한 연습이 없음')),
    beats: [
      { id: 'ask', lines: [[NAME[m], x.ask]], ask: [{ id: 'solo', label: MU.solo }, { id: 'pair', label: MU.pair, cond: T('둘이 같이 쓸 시간이 있음') }, { id: 'keep', label: MU.keep, fx: ['이번 주는 내가 짠 그대로 감', '이 멤버는 두 주 뒤부터, 그 사이 같은 연습을 더 했을 때 다시 물어봄'] }] },
      { id: 'solo', kind: 'LINK', wait: '그날 밤', cond: T(`${quote(MU.solo)} 고름`, from('solo')), lines: x.solo.map((t) => [NAME[m], t]), after: sys(fill(MU.didSolo, { 종목: f })) },
      { id: 'seen', cond: all(T(`${quote(MU.pair)} 고름`, from('pair')), T('연습을 곁에서 봄')), lines: [[NAME[m], fill(x.seen, v)], ...Object.entries(x.seenWith ?? {}).map(([w, t]) => [NAME[m], t, `${과(NAME[w])} 맞출 때`])], after: sys(fill(MU.didPair, { 종목: f, 이름: '○○' })) },
      { id: 'missed', kind: 'LINK', wait: '그날 밤', cond: all(T(`${quote(MU.pair)} 고름`, from('pair')), N('연습을 곁에서 못 봄')), lines: x.missed.map((t) => [NAME[m], fill(t, v)]) },
      { id: 'changed', cond: all(any(T(`${quote(MU.solo)} 고름`, from('solo')), T(`${quote(MU.pair)} 고름`, from('pair'))), T('그날 일정을 다른 것으로 바꿈')), lines: sys(fill(MU.changed, { 이름: NAME[m], 종목: f })) },
    ] });
}
{ const F = data('duo-practice').ui.full, DP = rv(rules.duoPractice);
  put({ id: 'DUET/full', ...act('연습', '둘이 연습'), title: '둘의 호흡이 가득 찬 날', kind: '결과', when: '둘이 연습을 마친 날', who: IDS, cond: all(T('네 명이 다 있음'), T(`같은 둘이 맞춘 호흡 ${DP.max}칸이 다 참`)), beats: [{ id: 'main', lines: note(fill(F.title, { A: '○○', B: '△△' }), F.new, F.duet), after: note(`그날 실력 성장 ×${DP.burstMult}`, `둘의 듀엣 영상 · 듀엣 무대가 열림`) }], src: D('duo-practice') });
  const X = data('raising'), c = Object.fromEntries((val(rules.raising.combo).pairs ?? []).map((p) => [p.id, p])), tt = { vocal_stage: ['오전에 보컬을 혼자 연습하고 오후에 카메라 앞에서 예능 연습을 함'], practice_rest: ['오전에 연습하고 오후에 쉼'], variety_fan: ['오전에 예능 연습이나 촬영을 하고 오후에 팬 소통 방송을 함'], talk_practice: ['오전에 면담하거나 같이 밥을 먹고 오후에 연습함'], report_meeting: ['오전에 대표에게 보고하고 오후에 미팅이나 의뢰 협상을 함'] };
  put({ id: 'COMBO/day', ...act('연습', '하루 짜기'), title: '오전과 오후가 이어진 날', kind: '결과', when: '하루가 끝날 때', who: IDS, beats: Object.entries(X.combo).map(([k, v]) => ({ id: k, cond: T(tt[k][0]), lines: said(v.text), after: note(effects(c[k]?.bonus).join(' · ')) })), src: D('raising') });
  put({ id: 'COMBO/repeat', ...act('연습', '하루 짜기'), title: '같은 일정을 되풀이한 날', kind: '결과', when: '일정을 짤 때', who: IDS, beats: Object.entries(X.familiar).filter(([k]) => +k).map(([k, v]) => ({ id: 'r' + k, cond: T(`같은 일정을 ${+k + 1}번째 잇달아 넣음`), lines: sys(v.text) })), src: D('raising') });
  const E1 = data('poster-photo').eval1;
  put({ id: 'PHOTO/poster', ...act('연습', '처음 남긴 기록'), title: '골라 온 사진 한 장', kind: 'LINK', when: '저녁 · 하루에 한 명', who: IDS, cond: T('그 멤버 실력이 첫 월말 평가 기준에 닿음'), beats: IDS.flatMap((m) => { const p = E1.photos[m]; return [{ id: m, cond: T(NAME[m] + '일 때'), lines: [['', E1.note], ['', `(사진) ${p.alt}`], ...p.lines.map((t) => [NAME[m], t])], ask: p.replies.map((r, i) => ({ id: String(i), label: r.text, lines: r.back.map((t) => [NAME[m], t]) })) }]; }), src: D('poster-photo') }); }

// ── 앨범 준비: 데뷔곡 → 콘셉트 회의 → 수록곡과 파트 → 공개 일정
{ const S = data('songs'), U = S.ui, SO = S.songs, id = 'SONG/demo', from = (beat, ans) => (at(id, ans, beat)), pr = U.producer, of = (s) => T(`「${s.title}」로 데뷔하기로 함`, from('demo', s.id)), title = (s) => `「${s.title}」`;
  const talkS = (l) => l.map((x) => [PERSON[x.who] && x.who !== 'producer' ? PERSON[x.who] : pr, x.text]);
  put({ id, ...act('앨범 준비', '데뷔곡'), title: '데뷔곡 만들기', kind: '장면', when: '9주 월부터 네 주 · 월요일마다 한 단계', day: [SR.openDay, null], who: IDS, src: D('songs'), cond: all(T('아직 데뷔 전'), T('첫 팀 네 명이 다 있음')),
    beats: [
      { id: 'demo', lines: [...U.demo.intro.map((t) => [pr, t]), ...SO.flatMap((s) => [['', `${title(s)} ${s.line}`], [pr, s.good, title(s)], ['', `${U.demo.burdenHead}: ${s.caution}`, title(s)]])], ask: SO.map((s) => ({ id: s.id, label: `${title(s)} · ${U.demo.pick}` })) },
      ...SO.map((s) => ({ id: 'arrange-' + s.id, wait: '다음 월요일', cond: of(s), lines: [...talkS(s.talk), ['', `${U.arrange.originalHead}: ${s.originalNote}`], ['', `${U.arrange.reviseHead}: ${s.reviseNote}`]], ask: [{ id: 'original', label: U.arrange.pickOriginal, fx: [vn(`엔딩을 맡은 멤버 멘탈 ${sg(-SR.pressure.original)}`, 'each', 'mental', -SR.pressure.original)] }, { id: 'revise', label: U.arrange.pickRevise, fx: [vn(`엔딩을 맡은 멤버${s.reviseNeedsExtra ? '와 화음을 맡은 멤버' : ''} 멘탈 ${sg(-SR.pressure.split)}`, 'each', 'mental', -SR.pressure.split), `공개 무대 계산 ${sg(SR.land.reviseBonus)}`, s.reviseNeedsExtra ? U.parts.extraHint : '', vn('평가 전날까지 수정안 리허설을 안 하면 엔딩 멤버 멘탈 −2 더', 'each', 'mental', -2, 'if')].filter(Boolean), cond: T(`데뷔 평가까지 ${SR.reviseMinDays}일 이상 남음`) }] })),
      { id: 'parts', wait: '다음 월요일', cond: any(SO.map((x) => T(`${title(x)} 편곡을 정함`, from('arrange-' + x.id)))), lines: note(U.roles.wait, U.parts.intro, U.parts.same), ask: IDS.map((m) => ({ id: m, label: `${NAME[m]}에게 ${U.parts.firstVerse}이나 ${U.parts.ending}를 맡긴다`, fx: [vn(`${NAME[m]} 의욕 ${sg(SR.pick.motivation)}`, m, 'motivation', SR.pick.motivation)] })) },
      { id: 'take', wait: '다음 월요일', cond: T('곡 파트를 정함', from('parts')), lines: [...talkS(U.take.lines), ['', U.take.centerNote]], ask: [{ id: 'keep', label: U.take.keepHead }, { id: 'retake', label: U.take.retakeHead, fx: [vn(`엔딩 멤버 체력 ${sg(-SR.take.retakeStamina)}`, 'each', 'stamina', -SR.take.retakeStamina), `공개 무대 계산 ${sg(SR.take.retakeBonus)}`, U.take.retakeNote], cond: T(`데뷔 평가까지 ${SR.take.retakeMinDays}일 이상 남음`) }] },
    ] });
  put({ id: 'SONG/rehearsal', ...act('앨범 준비', '데뷔곡'), title: U.rehearsal.title, kind: '업무', when: '편곡을 고른 날부터 데뷔 평가 전날까지', who: IDS, src: D('songs'), cond: any(SO.map((s) => T(`${title(s)} 수정안을 고름`, from('arrange-' + s.id, 'revise')))), beats: [{ id: 'main', lines: note(U.rehearsal.reason, U.rehearsal.summaryNote), after: note(vn('안 하고 평가를 보면 엔딩을 맡은 멤버 멘탈 −2', 'each', 'mental', -2, 'if')) }] });
  const V2 = (s) => ({ 그룹: '우리 팀', 곡: s?.title ?? '데뷔곡' }), fan = (p, s) => [['팬', fill(p.post, V2(s)) + ''], ...p.lines.map((l) => ['댓글', l])];
  put({ id: 'SONG/release', ...act('앨범 준비', '데뷔곡'), title: '데뷔곡이 공개된 날', kind: 'PULSE', when: '데뷔한 뒤 첫 활동일', who: IDS, src: D('songs'), cond: all(T('데뷔곡 녹음까지 마침', from('take')), T('데뷔함')),
    beats: [{ id: 'official', lines: SO.flatMap((s) => [['공식 계정', fill(U.pulse.official.post, V2(s)), title(s)]]).concat(U.pulse.official.lines.map((l) => ['댓글', l])) },
      { id: 'landed', cond: T(`무대가 맞음 · 실력에 수정안 ${sg(SR.land.reviseBonus)}, 재녹음 ${sg(SR.take.retakeBonus)}를 더해 ${SR.land.bar} 이상`), lines: [...SO.flatMap((s) => [['팬', s.fan.revised, `${title(s)} 수정안`], ['팬', s.fan.original, `${title(s)} 원안`]]), ...U.pulse.landed.flatMap((p) => fan(p))] },
      { id: 'shaky', cond: T(`무대가 흔들림 · ${SR.land.bar} 미만`), lines: U.pulse.shaky.flatMap((p) => fan(p)) }] });
  put({ id: 'SONG/review', ...act('앨범 준비', '데뷔곡'), title: U.review.head, kind: '결과', when: '데뷔 활동 결산 날', who: IDS, src: D('songs'), cond: T('데뷔곡이 공개됨', at('SONG/release')),
    beats: [...[['steady', '무대가 맞음', 'landed', U.review.steady], ['shaky', '무대가 흔들림', 'shaky', U.review.shaky]].map(([k, t, b, h]) => ({ id: k, cond: T(t, at('SONG/release', null, b)), lines: [['', h], ...SO.flatMap((s) => [['', s[k].revised, `${title(s)} 수정안`], ['', s[k].original, `${title(s)} 원안`]])] })), { id: 'keep', lines: sys(U.review.keepHead), ask: Object.entries(U.review.keep).map(([k, l]) => ({ id: k, label: l, fx: ['다음 콘셉트 회의에서 먼저 꺼냄'] })) }] });

  // 콘셉트 회의(컴백마다)
  const TM = rv(rules.team), CP = data('concepts'), M = CP.meeting, RO = CP.roles, BU = data('budget'), RM = data('meeting-room').text, meet = 'SHOW/meeting', fm = (beat, ans) => (at(meet, ans, beat)), cv = { 콘셉트: '○○ 콘셉트' };
  const  styles = Object.keys(BU.ceo.approve), cr = { 실리: '실리를 따지는 대표', 인정: '정에 약한 대표', 명분: '명분을 보는 대표' };
  // 데뷔 역할 회의: 리더 · 센터 · 메인. 뒤의 사건과 이야기가 이 답을 읽는다
  const rolesId = 'TEAM/roles', hint = (k, only) => RO.hints[k].map((h) => [...said(h, { 이름: '○○' })[0], only]), roleSay = code('core/team.ts');
  for (const w of ['리더를 정해 주세요.', '센터를 정해 주세요.', ' 메인을 한 명 정해 주세요.']) if (!roleSay.includes(w)) throw Error('역할 회의 글이 바뀜: ' + w);
  put({ id: rolesId, ...act('앨범 준비', '데뷔곡'), title: '데뷔 역할 회의', kind: '장면', when: `데뷔곡을 고르고 ${SR.steps.roles}주 뒤 월요일 · 데뷔곡 작업이 없었으면 데뷔 평가를 통과한 다음 날 아침`, day: [SR.openDay + SR.steps.roles * 7, null], who: IDS, src: D('concepts'), cond: any(T('데뷔곡 편곡까지 정함', at(id, null, 'demo')), T('데뷔 평가를 통과함')),
    beats: [
      { id: 'hints', lines: [...sys(RO.open), ...hint('leader', '리더로 추천'), ...hint('center', '화면에 가장 잘 잡히는 멤버'), ...['vocal', 'dance', 'rap'].flatMap((k) => hint(k, `${RO.axes[k]} 실력이 가장 좋은 멤버`))] },
      { id: 'leader', lines: sys('리더를 정해 주세요.'), ask: IDS.map((m) => ({ id: m, label: NAME[m], fx: [vn('대표 지시를 먼저 받음 · 지시가 올 때마다 멘탈 ' + sg(-TM.leader.ceoOrderMental), 'each', 'mental', -TM.leader.ceoOrderMental, 'if'), '다른 둘의 다툼을 풀 때 거듦', '리더는 나중에 못 바꿈'] })) },
      { id: 'center', lines: sys('센터를 정해 주세요.'), ask: IDS.map((m) => ({ id: m, label: NAME[m], fx: ['무대에서 얻는 대중 인지가 커짐', vn(`더 돋보이던 다른 멤버와 크랙 ${sg(TM.center.jealousyCrack)}`, 'two', 'crack', TM.center.jealousyCrack), '센터는 다음 콘셉트 회의에서 바꿀 수 있음'] })) },
      ...['vocal', 'dance', 'rap'].map((k) => ({ id: 'main-' + k, lines: sys(`${RO.axes[k]} 메인을 한 명 정해 주세요.`), ask: IDS.map((m) => ({ id: m, label: NAME[m], fx: [`무대 판정에서 ${RO.axes[k]} 비중이 가장 커짐`, '실력이 모자라면 활동기에 라이브 실수가 날 수 있음'] })) })),
      { id: 'done', cond: all(T('리더를 정함', at(rolesId, null, 'leader')), T('센터를 정함', at(rolesId, null, 'center'))), lines: sys(fill(RO.done, { 리더: '○○', 센터: '△△' })) },
    ] });
  put({ id: meet, ...act('앨범 준비', '콘셉트 회의'), title: '콘셉트 회의', kind: '장면', when: '컴백 준비를 시작하는 날 아침', who: IDS, src: D('concepts'), cond: all(T('데뷔한 뒤'), T('다음 컴백 준비가 시작됨')),
    beats: [
      { id: 'center', lines: note(RO.open), ask: [{ id: 'keep', label: '센터를 그대로 둔다' }, { id: 'change', label: '센터를 바꾼다', fx: [v(`새 센터 의욕 ${sg(TM.center.pickMotivation)} · 멘탈 ${sg(-TM.center.pickPressure)}`, it('each', 'motivation', TM.center.pickMotivation), it('each', 'mental', -TM.center.pickPressure)), vn(`내려온 센터 의욕 ${sg(-TM.center.dropMotivation)}`, 'each', 'motivation', -TM.center.dropMotivation), v(`파트가 늘어난 멤버 의욕 ${sg(TM.parts.upMotivation)} · 멘탈 ${sg(-TM.parts.upPressure)}`, it('each', 'motivation', TM.parts.upMotivation, { when: 'if' }), it('each', 'mental', -TM.parts.upPressure, { when: 'if' })), vn(`파트가 줄어든 멤버 의욕 ${sg(-TM.parts.downMotivation)}`, 'each', 'motivation', -TM.parts.downMotivation, 'if')], lines: [...said(RO.centerNew), ...said(RO.centerOld, { 이름: '△△' }), ...said(RO.partUp), ...said(RO.partDown, { 이름: '△△' })] }] },
      { id: 'song', cond: T('데뷔곡 첫 결산에서 다음 회의 안건을 남김', at('SONG/review', null, 'keep')), lines: Object.entries(U.concept.keepLine).map(([k, t]) => [pr, t, `${quote(U.review.keep[k])} 고름`]) },
      { id: 'concept', lines: [['대표', M.ceoOpen], ['대표', fill(M.ceoPush, cv)], [pr, M.producer], ...M.want.map((t) => ['멤버', fill(t, cv)]), ...CP.concepts.map((c) => ['', `「${c.name}」 ${c.mood.join(' · ')} · ${c.song}. ${c.risk}`])],
        ask: [{ id: 'ceo', label: RM.ceoWay, fx: [vn('대표 신임 +1', '', 'boss', 1)], lines: [['대표', fill(M.ceoSelf, cv)]] }, { id: 'members', label: '멤버 뜻 전하기', fx: [vn('대표 신임 −2', '', 'boss', -2), vn('모두 신뢰도 +2', 'all', 'rapport', 2), '대표가 받아들일 확률 15~45%(대표 성향과 신임에 따라 다름)'], lines: [['', M.membersHappy, '받아들였을 때'], ['', M.membersTried, '거절했을 때']] }, { id: 'push', label: RM.mine, fx: [vn('대표 신임 −1', '', 'boss', -1), vn('그 콘셉트를 원하던 멤버 신뢰도 +1', 'each', 'rapport', 1, 'if'), '대표가 받아들일 확률 30~40%(대표 성향과 신임에 따라 다름)'], lines: [['대표', fill(M.ceoSame, cv), '대표가 밀던 것과 같을 때'], ['대표', fill(M.ceoAccept, cv), '받아들였을 때'], ['대표', fill(M.ceoKeep, cv), '거절했을 때']] }] },
      { id: 'budget', cond: T('콘셉트를 정함', fm('concept')), lines: note(BU.ui.head, BU.ui.intro), ask: Object.entries(BU.levels).map(([k, l]) => ({ id: k, label: `${l.name} · ${l.what}`, fx: k === 'basic' ? ['대표 결재 없음'] : [`제작비 ×${BR.levels[k].costMult}`, `무대 준비 ${sg(BR.levels[k].stage)}`, '보류면 다른 단계를 골라야 함', '반려면 한 단계 낮춰 다시 결재받음', ...(k === 'big' ? [`${BU.ui.extraTag}는 이 단계로 결재돼야 확정`] : [])], ...(k === 'basic' ? { lines: sys(BU.basic) } : { lines: styles.flatMap((s) => [['대표', said(BU.ceo.approve[s])[0][1], `${cr[s]} · 결재`], ['대표', said(BU.ceo.hold[s])[0][1], `${cr[s]} · 보류`], ['대표', said(BU.ceo.reject[s])[0][1], `${cr[s]} · 반려`]]).concat([['대표', BU.reason.money, '보류 · 반려 이유 · 잔고가 모자랄 때'], ['대표', BU.reason.months, '보류 · 반려 이유 · 남는 돈이 적을 때'], ['대표', BU.reason.trust, '보류 · 반려 이유 · 대표 신임가 낮을 때'], ['', BU.fall[k === 'big' ? 'normal' : 'basic'], '깎였을 때']]) }) })) },
      { id: 'title', cond: T('예산을 정함', fm('budget')), lines: sys(RM.titleSong), ask: CP.titles.map((t) => ({ id: t.id, label: `${t.name} · ${t.line}`, lines: [['', fill(M.titlePicked, { 타이틀: t.name, 곡: t.line })]] })) },
      { id: 'fit', cond: T('타이틀곡을 정함', fm('title')), lines: [['low', '멤버들과 안 맞음'], ['mid', '무난함'], ['high', '잘 맞음']].flatMap(([k, t]) => M.producerFit[k].map((l) => [pr, l, t])), after: note(`원하던 콘셉트가 된 멤버 의욕 ${sg(TM.concept.wantMotivation)}`, `멤버들과 안 맞으면 모두 체력 ${sg(-TM.concept.lowFitStamina)}`) },
    ] });
  put({ id: 'SHOW/teaser-post', ...act('앨범 준비', '콘셉트 회의'), title: '새 콘셉트 반응', kind: 'PULSE', when: '콘셉트 회의에서 타이틀곡을 고른 바로 그날', who: [], src: D('concepts'), cond: T('타이틀곡을 정함', fm('title')), beats: [['low', '멤버들과 안 맞음'], ['mid', '무난함'], ['high', '잘 맞음']].map(([k, t]) => ({ id: k, cond: T(`콘셉트가 ${t}`), lines: [['공식 계정', fill(M.teaser, cv)], ...M.teaserLines[k].map((l) => ['댓글', l]), ['댓글', M.teaserRepeat, '지난번과 같은 콘셉트일 때'], ['BUZZ', fill(M.buzz[k])]] })) });
  put({ id: 'SHOW/parts-talk', ...act('앨범 준비', '콘셉트 회의'), title: '분량이 적은 밤', kind: 'LINK', when: '활동기 밤 · 한 활동에 멤버마다 한 번', who: IDS, src: D('concepts'), cond: all(T('지금 활동기'), T('그 멤버가 보컬 · 댄스 · 랩에서 모두 서브', at(rolesId)), N('그 멤버가 리더가 아님', at(rolesId, null, 'leader')), N('그 멤버가 센터가 아님', at(rolesId, null, 'center')), T(`그 멤버 의욕 ${TM.sub.motivationBelow} 미만`), T(`밤마다 확률 ${P(TM.sub.chancePerNight)}`)), beats: RO.sub.map((l, i) => ({ id: String(i), lines: l.map((t) => ['멤버', t]), after: note(`그 멤버 의욕 ${sg(TM.sub.motivation)}`) })) });
  put({ id: 'SHOW/result', ...act('앨범 준비', '콘셉트 회의'), title: '콘셉트와 제작비 뒷이야기', kind: '결과', when: '활동 결산 날', who: [], src: D('concepts'), cond: T('콘셉트를 정함', fm('concept')), beats: [
    ...[['low', '멤버들과 안 맞음'], ['mid', '무난함'], ['high', '잘 맞음']].map(([k, t]) => ({ id: k, cond: T(`콘셉트가 ${t}`), lines: sys(CP.review[k]) })), { id: 'repeat', cond: T('지난번과 같은 콘셉트를 고름', fm('concept')), lines: sys(CP.review.repeat) }, { id: 'wanted', cond: T('멤버들이 원하던 콘셉트였음'), lines: sys(CP.review.wanted) },
    { id: 'good', cond: all(any(T('예산 「보통」을 고름', fm('budget', 'normal')), T('예산 「크게」를 고름', fm('budget', 'big'))), T('활동에서 1위나 1위 후보에 올랐거나 무대가 고르게 성공함')), lines: sys(BU.result.good), after: note(`대표 신임 ${sg(BR.result.trustGood.normal)}(보통) · ${sg(BR.result.trustGood.big)}(크게)`) },
    { id: 'bad', cond: all(any(T('예산 「보통」을 고름', fm('budget', 'normal')), T('예산 「크게」를 고름', fm('budget', 'big'))), T('1위 후보에도 못 들고 무대 성공이 적음')), lines: sys(BU.result.bad), after: note(`대표 신임 ${sg(BR.result.trustBad.normal)}(보통) · ${sg(BR.result.trustBad.big)}(크게)`) }] });

  const AI = data('album-aim'), AS = data('album-spots'), mv = (w) => (w === 'manager' ? '나' : NAME[w] ?? '');
  put({ id: 'ALBUM/tracks', ...act('앨범 준비', '수록곡과 공개 일정'), title: '앨범 제작 · 곡과 파트', kind: '장면', when: '콘셉트 회의 뒤부터 발매 전까지', who: ['T20', 'T02'], src: D('album-spots'), cond: all(T('콘셉트 회의를 마침', fm('title')), T('메인 파트가 정해짐', at('TEAM/roles'))),
    beats: [{ id: 'aim', wait: '콘셉트 회의에서 타이틀을 확정하기 전', lines: sys(AI.chip), ask: Object.entries(AI.options).filter(([k]) => !['firstPlain', 'fourAll'].includes(k)).map(([k, l]) => ({ id: k, label: l, cond: k === 'first' ? undefined : k === 'cost' ? all(T('데뷔곡 다음에 낸 앨범이 있음'), T('지난 제작비가 이번 기본 예산보다 많음')) : k === 'four' ? T('네 명이 다 있음') : undefined, fx: k === 'first' ? ['지난 앨범의 첫 소절을 맡은 멤버는 못 고름'] : undefined })) },
      { id: 'spots', cond: all(T('첫 소절을 안준희로 정함'), T('후렴 직전을 안준희에서 진태건으로 정함')), lines: AS.talk.map((x) => [mv(x.who), x.say]) }, { id: 'solo', cond: all(T('첫 소절을 안준희로 정함'), T('후렴 직전을 안준희 혼자로 정함')), lines: AS.solo.map((x) => [mv(x.who), x.say]) },
      { id: 'warn', cond: T('이번에 보여 줄 장면과 다르게 부를 사람을 바꿈', at('ALBUM/tracks', null, 'aim')), lines: note(fill(AS.warnFirst, { A: '○○' }), fill(AS.warnPair, { A: '○○', B: '△△' })) }, { id: 'done', lines: sys(AS.saved), after: note('파트 몫은 모두 100, 한 사람 10 이상, 센터 25 이상', '발매하면 더 바꿀 수 없음') }] });
  const ASKD = +/ASK_DAYS = (\d+)/.exec(code('core/album-aim.ts'))[1];
  const tt = AI.teaser, TD = val(rules.teasers.daysBefore), ft = (ans) => (at('ALBUM/teaser', ans, 'pick')), ta = (ans) => (at('ALBUM/tracks', ans, 'aim')), AB = { A: '○○', B: '△△', 결과: '□□' };
  put({ id: 'ALBUM/teaser', ...act('앨범 준비', '수록곡과 공개 일정'), title: '공개 일정과 영상 티저', kind: '장면', when: '콘셉트를 정한 날부터', who: ['T20', 'T02'], src: D('album-aim'), cond: T('콘셉트 회의를 마침', fm('title')),
    beats: [{ id: 'photo', wait: '콘셉트를 정한 바로 그날', lines: sys('콘셉트 포토') }, { id: 'tracklist', wait: `컴백 ${TD.tracklist}일 전`, lines: sys('트랙리스트') },
      { id: 'pick', wait: `컴백 ${TD.teaser + ASKD}일 전부터 ${TD.teaser + 1}일 전까지 밤`, lines: note(tt.label, tt.title), ask: ['first', 'pair', 'four', 'none'].map((k) => ({ id: k, label: tt[k], cond: k === 'pair' ? T('타이틀곡 후렴 직전을 두 사람이 나눠 부름') : k === 'four' ? T('네 명이 다 있음') : undefined })), after: note(`안 고르면 콘셉트 회의에서 정한 장면이 컴백 ${TD.teaser}일 전에 나감`) }, { id: 'mv', wait: `컴백 ${TD.mv}일 전`, cond: T('뮤직비디오를 따로 공개하기로 함'), lines: sys('뮤직비디오') },
      { id: 'talk', wait: '다음 앨범 콘셉트 회의에서', cond: T('지난 앨범 영상 티저가 안준희에서 진태건으로 이어 부르기였음', ft('pair')), lines: AI.talk.map((x) => [mv(x.who), x.say]) }] });
  put({ id: 'ALBUM/teaser-after', ...act('앨범 준비', '수록곡과 공개 일정'), title: '보여 주려던 장면이 나갔는지', kind: '결과', when: '활동 결산 날', who: [], src: D('album-aim'), cond: T('앨범 제작에서 보여 줄 장면을 정함', at('ALBUM/tracks', null, 'aim')), beats: [
    ...[['pair', '「둘이 이어 부르는 부분」을 정하고 그대로 내보냄', 'pair'], ['first', '「첫 소절」을 정하고 그대로 내보냄', 'first'], ['four', '「넷의 동선」을 정하고 그대로 내보냄', 'four']].map(([k, t, a]) => ({ id: k, cond: all(T(t.replace('정하고 그대로 내보냄', '정함'), ta(a)), any(T('영상 티저에도 같은 장면을 담음', ft(a)), N('영상 티저에 담을 장면을 따로 안 고름', at('ALBUM/teaser', null, 'pick')))), lines: sys(fill(AI.settle[k], AB)) })),
    { id: 'other', cond: T('영상 티저에 다른 장면을 담음', at('ALBUM/teaser', null, 'pick')), lines: sys(fill(AI.settle.other, AB)) }, { id: 'left', cond: T('영상 티저에 담지 않음', ft('none')), lines: sys(fill(AI.settle.left, AB)) }, { id: 'noTeaser', cond: T('영상 티저가 나가지 않음'), lines: sys(fill(AI.settle.noTeaser, AB)) },
    { id: 'only', cond: all(any(T('보여 줄 장면을 직접 정하기로 함', ta('self')), T('제작비를 줄이기로 함', ta('cost'))), T('영상 티저에 장면을 담음', at('ALBUM/teaser', null, 'pick'))), lines: sys(fill(AI.settle.only, AB)) }, { id: 'costDown', cond: all(T('제작비를 줄이기로 함', ta('cost')), T('실제로 줄었음')), lines: sys(fill(AI.settle.costDown, AB).replace('□□ ', '')) }, { id: 'costSame', cond: all(T('제작비를 줄이기로 함', ta('cost')), N('실제로 줄지 않음')), lines: sys(AI.settle.costSame) }] });
  const SH = AR.shift, L = ACTD.lines, dir = (d) => fill(L.shiftOk, { 방향: d });
  put({ id: 'SHOW/shift', ...act('앨범 준비', '수록곡과 공개 일정'), title: '컴백 날짜 옮기기', kind: '업무', when: `쇼케이스 ${SH.minDaysBeforeComeback}일 전까지 · 활동마다 ${SH.maxPerCycle}번`, who: [], src: C('activity'), cond: all(T('다음 컴백 날짜가 잡힘'), N('지금 활동기가 아님'), N('공연 예매와 겹치지 않음')),
    beats: [{ id: 'ask', lines: sys(fill(L.gapPlanned, {}).replace('{n}', '○').replace('{m}', '○')), ask: [{ id: 'pull', label: `${SH.days}일 당기기`, fx: [vn(`대표 신임 ${sg(-SH.trustCost.pull)}`, '', 'boss', -SH.trustCost.pull), '받아들일 확률 ' + Object.entries(SH.accept).map(([k, v]) => `${k} ${P(v.pull)}`).join(' · ')], lines: [['', dir('일주일 당기기로'), '받아들였을 때'], ...said(L.shiftNo).map((l) => [...l, '거절했을 때'])] }, { id: 'push', label: `${SH.days}일 미루기`, fx: [vn(`대표 신임 ${sg(-SH.trustCost.push)}`, '', 'boss', -SH.trustCost.push), '받아들일 확률 ' + Object.entries(SH.accept).map(([k, v]) => `${k} ${P(v.push)}`).join(' · '), `지친 멤버가 있으면 확률 +${P(SH.brokenPushBonus)}`], lines: [['', dir('일주일 미루기로'), '받아들였을 때'], ...said(L.shiftNo).map((l) => [...l, '거절했을 때'])] }] }] });
}

// ── 무대와 방송: 쇼케이스 라이브 → 엔딩 준비 → 대기실 → 엔딩 → 순위
const SDA = data('stage-day'), SU = SDA.ui, SDR = AR.stageDay;
{ const N1 = data('newsong-live'), F = data('activity-scenes').fansign, WANT = { vocal: '보컬', dance: '댄스', rap: '래핑', variety: '예능', visual: '매혹', talk: '소통' };
  put({ id: 'LIVE/newsong', ...act('무대와 방송', '쇼케이스'), title: '신곡 공개 전 라이브', kind: '장면', when: '쇼케이스 날 · 결과가 나오기 전', who: IDS, src: D('newsong-live'), cond: all(T('쇼케이스를 엶'), T('서로 다른 채팅 네 개 가운데 두 개를 골라 읽음')), beats: Object.entries(WANT).map(([w, n]) => ({ id: w, cond: T(`${n}을 바라는 채팅을 고름`.replace('래핑을', '래핑을').replace('댄스을', '댄스를')), lines: N1.notes.filter((i) => F.notes[i][0] === w).map((i) => ['팬', F.notes[i][1]]), after: IDS.map((m) => [NAME[m], F.react[m][N1.say[m]], `${NAME[m]}의 ${w === 'talk' ? '의욕' : n}이 가장 높을 때`.replace('댄스이', '댄스가')]).concat(note('두 번째 채팅에는 첫 번째에 답하지 않은 멤버가 답함')) })) });
  const R0 = ACTD.lines; 
  put({ id: 'SHOW/ending', ...act('무대와 방송', '엔딩 준비'), title: '방송 엔딩 준비', kind: '업무', when: '활동기 · 방송 전날까지 이번 주 안에', who: ['T20', 'T02'], src: C('ending'), cond: all(T('이번 주에 남은 음악방송이 있음'), T('안준희 · 진태건이 팀에 있음'), T('고정 일정이 없는 평일')), beats: [{ id: 'pick', lines: sys('현재 · 준희 단독 엔딩'), ask: [{ id: 'duo', label: '두 사람 엔딩을 요청해요.', fx: ['준희·태건 엔딩 리허설(합동 연습)'] }, { id: 'solo', label: '준희 단독 엔딩 · 태건의 댄스 연습 촬영', fx: ['태건 개인 영상 촬영(개인 연습)'] }] },
    { id: 'duo-ok', cond: all(T('두 사람 엔딩을 고름', at('SHOW/ending', 'duo', 'pick')), T('리허설 성공')), lines: sys('준희·태건 엔딩 리허설 완료 · 방송 대기') }, { id: 'solo-ok', cond: all(T('태건 개인 영상을 고름', at('SHOW/ending', 'solo', 'pick')), T('촬영 성공')), lines: sys('태건 개인 영상 촬영 완료 · PULSE 보관 중') },
    { id: 'fail', cond: T('준비 실패'), lines: [['', '준희·태건 엔딩 리허설 미완료', '두 사람 엔딩을 골랐을 때'], ['', '태건 개인 영상 촬영 미완료', '태건 개인 영상을 골랐을 때']] }] });
  const duo = T('둘의 엔딩 리허설이 성공함', at('SHOW/ending', null, 'duo-ok'));
  put({ id: 'STAGE/seat', ...act('무대와 방송', '무대 날'), title: '무대 전 대기실', kind: '장면', when: `음악방송 날 · 한 주에 ${['', '한', '두', '세'][SDR.lockerPerWeek]} 번`, who: ['T20', 'T02'], src: D('stage-day'), cond: all(duo, T('둘 가운데 한 명 체력이 낮음')), beats: [{ id: 'seat', lines: sys(SU.seatTitle), ask: [['T20'], ['T02']].map(([m]) => ({ id: m, label: `${NAME[m]} 옆에 앉는다`, lines: sys(SU.lowStamina) })).concat({ id: 'none', label: SU.toStage }) },
    { id: 'duo', cond: any(T('안준희 옆에 앉음', at('STAGE/seat', 'T20', 'seat')), T('진태건 옆에 앉음', at('STAGE/seat', 'T02', 'seat'))), lines: sys(SU.duoAsk), ask: [{ id: 'both', label: SU.duoBoth, lines: sys(SU.duoKept) }, { id: 'solo', label: SU.duoSolo, lines: sys(SU.duoDropped), fx: ['이번 방송의 두 사람 엔딩만 취소'] }] }] });
  const REA = SDA.reasons, one = (t) => t.replace(/\n/g, ' ');
  put({ id: 'STAGE/ending', ...act('무대와 방송', '무대 날'), title: '엔딩에 나올 멤버', kind: '장면', when: '음악방송 무대 날', who: IDS, src: D('stage-day'), beats: [{ id: 'pick', lines: [['', SU.pickTitle], ...[['practiced', '이번 활동에 엔딩 연습을 함'], ['skill', '오늘 무대 실력이 가장 높음'], ['fans', '코어 팬이 가장 많음'], ['fresh', '이번 활동에서 아직 엔딩에 안 잡힘'], ['stamina', `체력 ${SDR.plentyStamina} 이상`], ['duo', '두 사람 카드']].map(([k, t]) => ['', one(REA[k]), t]), ['', one(fill(REA.grew, { 실력: '○○' })), '이번 달에 가장 많이 는 실력이 있음'], ...REA.plain.map((x) => ['', one(x), '내세울 이유가 없을 때'])], ask: [...IDS.map((m) => ({ id: m, label: NAME[m], fx: [vn(`${NAME[m]} 의욕 ${sg(SDR.pickMotivation)}`, m, 'motivation', SDR.pickMotivation), vn(`이번 활동에서 처음이면 의욕 ${sg(SDR.firstPickMotivation)}`, 'each', 'motivation', SDR.firstPickMotivation, 'if')] })), { id: 'duo', label: SU.duoName, fx: [vn(`두 사람 의욕 ${sg(SDR.pickMotivation)}(처음이면 ${sg(SDR.firstPickMotivation)})`, 'two', 'motivation', SDR.pickMotivation)], cond: all(duo, T('무대 성공 이상'), N('대기실에서 준희 혼자 마치기로 안 함', at('STAGE/seat', 'solo', 'duo'))) }] }] });
  const W = SDR.win;
  put({ id: 'STAGE/rank', ...act('무대와 방송', '무대 날'), title: '이번 주 순위 발표', kind: '결과', when: '활동을 시작한 날부터 7일마다 밤', who: [], src: D('activity'), cond: T('지금 활동기'), beats: [{ id: 'news', lines: [['기사', `${R0.rankNews} 우리 팀 ○위.`], ['기사', `${R0.rankNews} 우리 팀 1위 — 1위!.`, '1위일 때'], ['기사', `${R0.rankNews} 우리 팀 ○위 — 1위 후보.`, '1위 후보일 때']], after: note(`1위면 그날 밤 모두 의욕 ${sg(W.motivation)} · 그룹 인기 ${sg(W.popularity)}`, `첫 1위면 모두 의욕 ${sg(W.firstMotivation)} · 그룹 인기 ${sg(W.firstPopularity)}`) }, { id: 'win', wait: '활동 결산 날', cond: T('이번 활동에서 1위를 함'), lines: sys(R0.win) }, { id: 'first-none', wait: '활동 결산 날', cond: T('데뷔 활동을 1위 없이 마침'), lines: said(R0.firstNoWin) }, { id: 'none', wait: '활동 결산 날', cond: T('이번 활동도 1위 없이 마침'), lines: sys(R0.noWin) }] });
  put({ id: 'ALBUM/producer', ...act('앨범 준비', '수록곡과 공개 일정'), title: '프로듀서가 앨범을 두고 한 말', kind: '결과', when: '컴백 준비와 활동기 동안 홈 화면 · 활동 결산 날', who: [], src: D('activity'), cond: T('다음 컴백 준비가 시작됨'), beats: [['low', `앨범 완성도 ${AR.prep.bands.low} 미만`], ['mid', `앨범 완성도 ${AR.prep.bands.low} 이상 ${AR.prep.bands.high} 미만`], ['high', `앨범 완성도 ${AR.prep.bands.high} 이상`]].map(([k, t]) => ({ id: k, cond: T(t), lines: ACTD.producer[k].map((x) => { const [w, y] = said(x)[0]; return [w, y, '둘 가운데 하나']; }) })) });
  put({ id: 'STAGE/next', ...act('무대와 방송', '무대 날'), title: '다음 컴백은 언제', kind: '업무', when: '활동 결산 날', who: [], src: D('activity'), cond: T('4주 활동이 끝남'), beats: [{ id: 'settle', lines: sys(R0.settleNews) }, { id: 'next', lines: said(R0.ceoNext.replace('{n}', '○')) }, { id: 'short', cond: T('회사 체급이 올라 간격이 짧아짐'), lines: said(R0.ceoNextShort.replace('{n}', '○')) }], });
  { const NV = data('first-cast').rivalPlan.groups.find((g) => g.id === 'nova'), RS = data('roster-seeds').members, day = rv(rules.opening).fixed4Schedule.novaDebutDay;
    put({ id: 'RIVAL/nova', ...act('무대와 방송', '라이벌'), title: `라이벌 ${NV.name} 먼저 데뷔`, kind: '알림', when: `DAY ${day + 1} 밤 · 우리 데뷔일과 상관없음`, day: [day, day], who: [], src: D('first-cast'), beats: [{ id: 'main', lines: [['기사', R0.novaDebut], ['', `${NV.fullName} · ${NV.concept}`], ['', NV.members.map((i) => RS.find((m) => m.id === i).name).join(' · ')]] }] }); }
  const FS = AR.fansignNote, signMul = /appr\.id === 'face' \? ([\d.]+) : ([\d.]+)/.exec(code('core/activity.ts')).slice(1);
  put({ id: 'FANSIGN/how', ...act('팬사인회'), title: '팬사인회 · 만나는 방법', kind: '장면', when: '팬사인회가 잡힌 날 아침', who: IDS, src: D('activity-scenes'), beats: [{ id: 'how', lines: sys(F.title), ask: [{ id: 'face', label: F.face, fx: [vn('모두 체력 −3', 'all', 'stamina', -3), `만난 팬이 코어 팬이 되는 양 ×${signMul[0]}`] }, { id: 'video', label: F.video, fx: [vn('모두 멘탈 −1', 'all', 'mental', -1), `만난 팬이 코어 팬이 되는 양 ×${signMul[1]}`] }] }] });
  Object.entries(WANT).forEach(([w, n]) => put({ id: 'FANSIGN/' + w, ...act('팬사인회'), title: `팬 쪽지 · ${{ vocal: '불러 주세요', dance: '춤 알려 주세요', rap: '랩 들려주세요', variety: '웃겨 주세요', visual: '표정 보여 주세요', talk: '말 걸어 주세요' }[w]}`, kind: '장면', when: '팬사인회 날 · 하루 세 장', who: IDS, src: D('activity-scenes'), cond: T('팬사인회 방법을 정함', at('FANSIGN/how')), beats: [{ id: 'note', lines: [...F.notes.filter((x) => x[0] === w).map((x) => ['팬 쪽지', x[1]]), ['', F.ask]], ask: IDS.map((m) => ({ id: m, label: NAME[m], fx: [vn(`${n} 실력이 가장 높으면 ${NAME[m]} 의욕 ${sg(FS.match)}`, m, 'motivation', FS.match, 'if'), vn(`아니면 의욕 ${sg(FS.other)}`, 'each', 'motivation', FS.other, 'if')], lines: [[NAME[m], F.react[m][0], '바라는 것과 맞을 때'], [NAME[m], F.react[m][1], '맞지 않을 때']] })) }] }));
}
{ // 방송 뒤 짧은 장면
  const AB = data('after-broadcast'), tt = { shop: '단골 가게에서', event: '행사장에서', music: '카페에서 들은 노래', prerec: '한쪽만 들린 인사', live: '모니터 한 대', radio: '웃은 사람', return: '한 줄 비워 주세요', revisit: '다시 찾은 방송국' };
  if (!Object.values(tt).every((t) => code('core/after-broadcast.ts').includes(`'${t}'`))) throw Error('방송 뒤 제목이 바뀜');
  const four = T('첫 팀 네 명이 다 있음'), gap = T('이런 장면을 본 지 14일 지남'), LV = [['low', '아직 안 알려짐'], ['mid', '조금 알려짐'], ['high', '널리 알려짐'], ['top', '누구나 앎']], v = { 팀: '우리 팀', 앨범: '우리 앨범', 쇼: '음악방송' };
  const where = { shop: '회식 · 팬사인회 · 화보 촬영을 마침', event: '팬미팅 · 공연 · 쇼케이스를 마침', music: '앨범이 나온 뒤 외부 동행 · 외출 · 공개 연습 · 곡 리허설을 함' }, txt = (t) => lines('', fill(t, v));
  ['shop', 'event', 'music'].forEach((k, i) => { const id = 'AFTER/' + k; put({ id, ...act('방송 뒤', '돌아오는 길'), title: tt[k], kind: '장면', when: '그 일을 마친 날', who: IDS, src: D('after-broadcast'), cond: all(T(where[k]), four, gap), beats: LV.flatMap(([l, t], n) => [{ id: l, cond: T(`팀이 ${t}`), lines: txt(AB[l][i]) }, { id: l + '-again', cond: all(T(`팀이 ${t}`), n ? T(`팀이 ${LV[n - 1][1].replace('짐', '졌을').replace('앎', '알')} 때 장면을 봄`.replace('안 알려졌을', '안 알려졌을'), at(id, null, LV[n - 1][0])) : T('이 장면을 본 지 14일 지남', at(id, null, 'low'))), lines: txt(AB[l + 'Again'][i]) }]) }); });
  const bc = T('다른 방송 장면을 본 지 28일 지남'), jl = (l) => l.map((t) => { const [w, x] = joined(fill(t, v)); return [w, x]; });
  const C2 = { prerec: T('사전 녹화를 마침'), live: T('생방송을 마침'), radio: T('안준희가 라디오에 나감'), return: all(T('전에 나갔던 바로 그 음악방송에 다시 나감'), any(T('사전 녹화를 하고 전에 사전 녹화 장면을 봄', at('AFTER/prerec')), T('생방송에 나가고 전에 생방송 장면을 봄', at('AFTER/live')))), revisit: all(T('장면을 봤던 바로 그 음악방송 생방송에 다시 나감', at('AFTER/live'))) };
  for (const k of ['prerec', 'live', 'radio', 'return', 'revisit']) put({ id: 'AFTER/' + k, ...act('방송 뒤', '방송국'), title: tt[k], kind: '장면', when: '방송에 나간 날', who: IDS, src: D('after-broadcast'), cond: all(C2[k], four, bc), beats: [{ id: 'main', lines: jl(AB.broadcast[k]), ask: k === 'prerec' ? AB.prerecChoices.map((c, i) => ({ id: String(i), label: c.text, lines: sys(c.result) })) : undefined }] });
}
{ // 화보 촬영 한 제작팀: 의뢰 → 촬영 끝 → 다음 의뢰
  const SP = data('shoot-partner'), q = (a) => (at('INC/shoot_two_left', a, 'main')), LB = Object.fromEntries(INC.incidents.find((i) => i.id === 'shoot_two_left').options.map((o) => [o.id, o.label])), FD = val(rules.post.partner).firstDay;
  put({ id: 'SHOOT/offer', ...act('화보'), title: '화보 촬영 의뢰', kind: '메일', when: `DAY ${FD + 1}부터`, who: IDS, src: D('shoot-partner'), cond: all(T('첫 팀 네 명이 다 있음'), T('화보 제작팀 제안이 손에 들어옴')), beats: [{ id: 'main', lines: sys(SP.reason), ask: [{ id: 'yes', label: '촬영을 잡는다' }, { id: 'no', label: '이번에는 넘긴다' }] }] });
  put({ id: 'SHOOT/done', ...act('화보'), title: '사진이 도착했어요', kind: '메일', when: '촬영을 마친 날', who: IDS, src: D('shoot-partner'), cond: T('잡아 둔 화보 촬영을 마침', at('SHOOT/offer', 'yes', 'main')), beats: [...['pair', 'solo', 'group'].map((k) => ({ id: k, cond: k === 'pair' ? T(`현장에서 ${quote(LB[k])} 고름`, q(k)) : any(T(`현장에서 ${quote(LB[k])} 고름`, q(k)), T(`미리 해 둔 준비가 「${SP.prep[k]}」`, at('SHOOT/next', 'prep', k))), lines: [['사진작가', SP.done[k]]] })), { id: 'pairPrep', cond: T('두 명씩 찍기로 미리 준비함', at('SHOOT/next', 'prep', 'pair')), lines: [['사진작가', SP.done.pairPrep]] }, { id: 'auto', cond: N('현장에서 묻는 일이 없었거나 답하지 않음'), lines: [['사진작가', SP.done.auto]] }] });
  const soloFx = [vn(`회사 잔고 ${won(INC.incidents.find((i) => i.id === 'shoot_two_left').options.find((o) => o.id === 'solo').effects['co.balance'])}(연장료)`, '', 'cash', INC.incidents.find((i) => i.id === 'shoot_two_left').options.find((o) => o.id === 'solo').effects['co.balance'] / 1e4), `촬영 ${val(rules.post.partner).extendMinutes}분 연장`];
  put({ id: 'SHOOT/next', ...act('화보'), title: '같은 제작팀의 다음 의뢰', kind: '메일', when: '다음 화보 제안이 올 때', who: IDS, src: D('shoot-partner'), cond: T('지난 촬영에서 직접 답함', at('INC/shoot_two_left')), beats: [['pair', SP.prep.pair], ['solo', SP.prep.solo], ['group', SP.prep.group]].map(([k, l]) => ({ id: k, cond: T(`지난번에 ${quote(LB[k])} 고름`, q(k)), lines: [['사진작가', SP.mail[k]]], ask: [{ id: 'prep', label: `${SP.prep.label} · ${l}`, fx: ['촬영 현장에서 다시 묻지 않음', ...(k === 'solo' ? soloFx : [])] }, { id: 'plain', label: '준비 없이 촬영을 잡는다' }] })) });
}

// ── 공연
{ const B = BIG.concert, TI = CR.tiers, HL = B.halls, HN = [...HL.slice(0, 4), '도시별 공연장'], PRC = CR.price, need = { small: '팬덤 55 이상 · 광고와 팬미팅이 열릴 만큼 알려짐', mid: '팬덤 70 이상 · 1위 후보', arena: '팬덤 85 이상 · 첫 1위 · 널리 알려짐', dome: '팬덤 95 이상 · 중소 회사 이상 · 누구나 앎', tour: '아레나 공연 성공 · 해외 활동' }, NM = { small: HL[0], mid: HL[1], arena: HL[2], dome: HL[3], tour: '도시별 공연' };
  const pl = (beat, ans) => (at('SHOW/plan', ans, beat)), cs = (o) => o, rs = CR.result, fl = CR.flop, st = CR.concertStamina, fm = CR.fanmeet;
  put({ id: 'SHOW/offer', ...act('공연'), title: '우리 공연을 잡아 볼까', kind: '메일', when: '새 공연장이 열린 날 · 공연장마다 한 번', who: [], src: D('big-stage'), cond: T('공연할 곡이 있음'), beats: TI.filter((t) => t.id !== 'tour').map((t) => ({ id: t.id, cond: T(need[t.id]), lines: [['대표', fill(B.offerText, { 무대: NM[t.id] })]] })) });
  put({ id: 'SHOW/plan', ...act('공연'), title: '콘서트 예약', kind: '장면', when: '데뷔한 뒤 · 준비 2~6주', who: IDS, src: D('big-stage'), cond: all(T('공연할 곡이 있음'), N('잡아 둔 공연이 없음')),
    beats: [{ id: 'hall', lines: sys(B.venueTitle), ask: TI.map((t) => ({ id: t.id, label: NM[t.id], fx: [t.seats ? `${t.seats.toLocaleString()}석` : '도시마다 한 번', `준비 ${t.prepWeeks}주`, vn(`준비 비용 ${man(t.prepCost)}`, '', 'cash', -t.prepCost / 1e4), vn(`다 팔리면 수입 ${man(t.revenue)}`, '', 'cash', t.revenue / 1e4, 'if')], cond: T(need[t.id]) })) },
      { id: 'kind', lines: sys(B.open), ask: [{ id: 'fanmeet', label: B.kind.fanmeet, fx: [vn(`모두 체력 ${sg(fm.stamina)}`, 'all', 'stamina', fm.stamina), `비용과 수입 ×${fm.cost}`, `늘어나는 팬덤 ×${fm.fandom}`], cond: N('도시별 공연이 아님') }, { id: 'concert', label: B.kind.concert, fx: [vn(`모두 체력 ${sg(st)}`, 'all', 'stamina', st)] }] },
      { id: 'price', lines: sys(B.expect), ask: ['cheap', 'normal', 'high'].map((k) => ({ id: k, label: B.price[k], fx: k === 'normal' ? [] : [`팔리는 자리 ${sg(PRC[k].sell * 100)}%`, `수입 ×${PRC[k].revenue}`] })) }] });
  put({ id: 'SHOW/rescue', ...act('공연'), title: '예매가 저조할 때', kind: '장면', when: '예매 중 · 공연마다 한 번', who: [], src: D('big-stage'), cond: all(T('공연을 예약함', at('SHOW/plan')), T('자리가 절반도 안 팔림')), beats: [{ id: 'pick', lines: note(B.flop, B.cheer.low), ask: [{ id: 'discount', label: B.rescue.discount, fx: [`팔리는 자리 +${fl.discount.sell * 100}%`, `수입 ×${fl.discount.revenue}`] }, { id: 'invite', label: B.rescue.invite, fx: [`자리 +${fl.invite.sell * 100}%`, vn(`그룹 여론 ${sg(fl.invite.opinion)}`, '', 'opinion', fl.invite.opinion)] }, { id: 'cancel', label: B.rescue.cancel, fx: ['준비 비용 절반을 잃음', vn(`그룹 여론 ${sg(fl.cancel.opinion)}`, '', 'opinion', fl.cancel.opinion)] }] }] });
  const lv = [['high', `자리 ${P(rs.high.min)} 이상`], ['mid', `자리 ${P(rs.mid.min)} 이상`], ['low', `자리 ${P(rs.mid.min)} 미만`]];
  put({ id: 'SHOW/night', ...act('공연'), title: '공연 날 밤', kind: '장면', when: '예약한 공연 날', who: IDS, src: D('big-stage'), cond: all(T('공연을 예약함', at('SHOW/plan')), N('공연을 취소 안 함', at('SHOW/rescue', 'cancel', 'pick'))),
    beats: [{ id: 'live', lines: lv.map(([k, t]) => ['', B.liveSay[k], t]) }, { id: 'encore', lines: [...lv.map(([k, t]) => ['', B.encoreTitle[k], t]), ['', B.encoreSub]], ask: [{ id: 'go', label: B.encoreGo, fx: [vn(`출연 멤버 체력 ${sg(-SHO.encoreStamina)}`, 'each', 'stamina', -SHO.encoreStamina)], cond: T('앙코르 곡을 준비함') }, { id: 'no', label: B.encoreNo }] }, { id: 'greet', lines: sys(B.greetTitle), ask: IDS.map((m) => ({ id: m, label: fill(B.greetPick, V(m)), fx: [vn(`${NAME[m]} 의욕 ${sg(SHO.greetMotivation)}`, m, 'motivation', SHO.greetMotivation)], lines: sys(fill(B.greetDone, V(m))) })) }] });
  put({ id: 'SHOW/wrap', ...act('공연'), title: '공연을 마치고', kind: '결과', when: '공연 날 밤', who: [], src: D('big-stage'), cond: any(T('공연을 마침', at('SHOW/night')), T('공연을 취소함', at('SHOW/rescue', 'cancel', 'pick'))), beats: [...lv.map(([k, t]) => ({ id: k, cond: all(T('공연을 마침', at('SHOW/night')), T(t)), lines: note(B.wrap[k], B.wrapSub[k]), after: note([rs[k].opinion ? `그룹 여론 ${sg(rs[k].opinion)}` : '', k === 'low' ? `한 단계 큰 공연장은 ${rs.low.delayMonths}달 동안 못 잡음` : '그룹 팬덤이 늘어남'].filter(Boolean).join(' · ')) })), { id: 'cancelled', cond: T('공연을 취소함', at('SHOW/rescue', 'cancel', 'pick')), lines: note(B.wrap.cancelled, B.wrapSub.cancelled), after: note(`한 단계 큰 공연장은 ${rs.low.delayMonths}달 동안 못 잡음`) }] });
}

// ── 멤버가 만드는 곡(공백기)
{ const W = data('member-work'), RP = W.replies, S1w = WR.seed, BG = WR.budget, BK = WR.block.replies, RE = WR.release;
  for (const m of IDS) {
    const x = W.members[m], tip = m === 'T02', id = (k) => `WORK/${m}/${k}`, sp = tip ? '표승재' : NAME[m], v = { 이름: NAME[m], 이름A: '○○', 이름B: '△△', 곡: x.titles[0] }, R1 = tip ? RP.tip : RP.seed, base = { ...act('멤버 작업', NAME[m]), who: tip ? ['T01', 'T02'] : [m], src: D('member-work') };
    put({ id: id('seed'), ...base, title: `${NAME[m]} · ${x.angle}`, kind: 'LINK', when: '공백기 · 공백기마다 한 곡', cond: all(T('지금 공백기'), T(`다음 컴백 준비까지 ${S1w.minDaysLeft}일 이상`), T(`${NAME[m]}과 관계 ${S1w.minStage}단계 이상`.replace('표승재과', '표승재와').replace('남도하과', '남도하와').replace('안준희과', '안준희와')), any(T('아직 곡을 만든 적 없는 멤버가 먼저'), T('지난 앨범 파트가 적고 의욕이 높을수록 먼저'), ...['lyrics', 'music'].map((j) => T(`${JOB[j]} 일이 공개된 적 있으면 먼저`, at(`JOB/${j}/release`))))),
      beats: [{ id: 'main', lines: [[sp, tip ? W.tip : x.seed]], ask: R1.map((o) => ({ id: o.id, label: o.label, fx: o.id === 'go' ? [vn(`${NAME[m]} 신뢰도 +2`, m, 'rapport', 2)] : [vn(`${NAME[m]} 경계심 +1`, m, 'guard', 1), `${S1w.expireDays}일 동안 답이 없어도 사라짐`], lines: [[sp, o.say]] })) }] });
    put({ id: id('form'), ...base, title: `${NAME[m]} · 혼자 할까, 같이 할까`, kind: 'LINK', when: '같이 해 보기로 한 뒤', cond: T(`${quote(R1[0].label)} 고름`, at(id('seed'), 'go')), beats: [{ id: 'main', lines: [[sp, R1[0].say]], ask: RP.form.map((o) => ({ id: o.id, label: fill(o.label, v), fx: { solo: [], combi: ['콤비가 가장 좋은 멤버와 작업'], battle: ['배틀이 가장 센 멤버와 작업', `완성도 ${RE.hitAt} 이상이면 늘어나는 팬이 배틀만큼 더 커짐`] }[o.id], lines: [[NAME[m], fill(o.say, v)]] })) }] });
    put({ id: id('budget'), ...base, title: `${NAME[m]} · 어디서 녹음할까`, kind: 'LINK', when: '누구와 할지 정한 뒤', cond: T('누구와 할지 정함', at(id('form'))), beats: [{ id: 'main', lines: RP.form.map((o) => [NAME[m], fill(o.say, v), `${quote(fill(o.label, v))} 고름`]), ask: RP.budget.map((o) => ({ id: o.id, label: o.label, fx: [BG[o.id].cost ? vn(`비용 ${man(BG[o.id].cost)} · 대표 결재`, '', 'cash', -BG[o.id].cost / 1e4) : '비용 없음', BG[o.id].bonus ? `완성도 ${sg(BG[o.id].bonus)}` : ''].filter(Boolean), lines: [[NAME[m], o.say]] })) },
      { id: 'ceo', cond: any(['studio', 'arranger'].map((k) => T(`${quote(RP.budget.find((o) => o.id === k).label)} 고름`, at(id('budget'), k, 'main')))), lines: [['approve', '결재'], ['hold', '보류'], ['reject', '반려']].map(([k, t]) => [...said(W.ceo[k])[0], t]), after: note('보류나 반려면 연습실에서 녹음') }] });
    put({ id: id('block'), ...base, title: `${NAME[m]} · 한 줄도 못 나간 날`, kind: 'LINK', when: `작업실 ${WR.block.afterSession}번째 날 밤`, cond: all(T('녹음할 곳을 정함', at(id('budget'))), T(`작업실에 ${WR.block.afterSession}번 감`), T(`확률 ${P(WR.block.chance)} 안팎(콤비가 좋으면 줄고 배틀이 세면 늘어남)`)), beats: [{ id: 'main', lines: [[NAME[m], W.block]], ask: RP.block.map((o) => ({ id: o.id, label: o.label, fx: [`완성도 ${sg(BK[o.id].bonus)}`, BK[o.id].mental ? vn(`${NAME[m]} 멘탈 ${sg(BK[o.id].mental)}`, m, 'mental', BK[o.id].mental) : '', BK[o.id].motivation ? vn(`${NAME[m]} 의욕 ${sg(BK[o.id].motivation)}`, m, 'motivation', BK[o.id].motivation) : ''].filter(Boolean), lines: [[NAME[m], o.say]] })) }] });
    put({ id: id('release'), ...base, title: `${NAME[m]} · 자작곡 공개`, kind: 'PULSE', when: '작업을 마친 다음 주 금요일', cond: all(T('녹음할 곳을 정함', at(id('budget'))), T(`작업실에 ${WR.session.count}번 감 · 한 주에 ${WR.session.perWeek}번까지`)), beats: [['quiet', `완성도 ${RE.solidAt} 미만`], ['solid', `완성도 ${RE.solidAt} 이상`], ['hit', `완성도 ${RE.hitAt} 이상`]].map(([k, t]) => ({ id: k, cond: T(t), lines: [['기사', fill(W.news[k], v)], ['', `곡 제목 후보: ${x.titles.join(' · ')}`]], after: note([`${NAME[m]} 신뢰도 ${sg(RE.rapport[k])}`, `${NAME[m]} 코어 팬 ${sg(+(RE.gain[k] * (1 - RE.publicWeight)).toFixed(1))} · 대중 인지 ${sg(+(RE.gain[k] * RE.publicWeight).toFixed(1))}`, `같이 만든 멤버도 신뢰도 ${sg(RE.rapport[k])}`, RE.fandom[k] ? `그룹 팬덤 ${sg(RE.fandom[k])}` : '', `음원 수입 ${RE.streamWeeks}주 동안 주마다 ${man(RE.stream[k])}`].filter(Boolean).join(' · ')) })) });
    put({ id: id('meeting'), ...base, title: `${NAME[m]} · 수록곡 후보`, kind: '업무', when: '다음 콘셉트 회의', cond: T('자작곡이 공개됨', at(id('release'))), beats: [{ id: 'main', lines: sys(fill(W.meeting, v)) }] });
  }
  // 섭외 메일에서 날짜를 고를 때(Review.tsx OfferCard)
  const RV = code('ui/Review.tsx'), rv1 = (w) => { if (!RV.includes(w)) throw Error('섭외 화면 글이 바뀜: ' + w); return w; };
  const HARD = /'fixed'\s*\?\s*'([^']+)'[^']*'comeback_live'\s*\?\s*'([^']+)'[^']*'comeback_prep'\s*\?\s*'([^']+)'\s*:\s*'([^']+)'/.exec(RV)?.slice(1); if (!HARD) throw Error('섭외 화면에서 겹치는 까닭을 못 찾음');
  put({ id: 'SOLO/conflict', ...act('개인 활동', '일정이 겹칠 때'), title: '개인 활동 날이 다른 일정과 겹칠 때', kind: '업무', when: '섭외 메일에서 참여일을 고를 때', who: IDS, src: 'game/src/ui/Review.tsx', cond: any(Object.entries(JOB).map(([j, n]) => T(`${n} 섭외가 와 있음`, at(`JOB/${j}/cast`, null, 'offer')))), beats: [
    { id: 'hard', cond: T('고른 날에 공연 · 컴백 준비 · 활동기 · 고정 방송 · 다른 개인 활동이 있음'), lines: [...HARD.map((r) => ['', `${r}과 겹쳐요. ${rv1('다른 참여일을 선택해 주세요.')}`.replace('컴백 준비과', '컴백 준비와'), `${r} 때문일 때`]), ['', rv1('제작진이 제시한 날짜가 모두 찼어요.'), '옮길 날이 없을 때']], ask: [{ id: 'move', label: '○○로 변경', fx: ['비어 있는 다른 참여일로 옮김'], cond: T('비어 있는 다른 참여일이 있음') }, { id: 'cancel', label: rv1('이 배정 취소') }] },
    { id: 'free', cond: T('고른 날에 그 멤버의 자유 연습이 있음'), lines: sys('○○의 ' + rv1('자유 연습이 잡혀 있어요. 다른 멤버의 연습은 그대로 진행돼요.')), ask: [{ id: 'swap', label: rv1(' 연습 대신 참여 확정').trim(), fx: ['그 멤버만 연습 대신 개인 활동을 감'] }, { id: 'keep', label: rv1('기존 연습 유지') }] }] });
}

// ── 명절 운동대회 · 복면 예능
{ const X = LIFE.sports, SP = LR.sports, id = 'LIFE/sports', E = BIG.sports, v = { 특집: X.names[0], 대회: X.show };
  put({ id, ...act('명절과 복면', '명절 운동대회'), title: X.show, kind: '장면', when: `해마다 설 특집과 「${X.names[1]}」 두 번 · 녹화 ${SP.leadDays}일 전 초대`, who: IDS, src: D('life'), cond: all(T('데뷔한 뒤'), T(`멤버 ${SP.minTeam}명 이상`)), beats: [
    { id: 'skipped', cond: T(`그해 대회가 안 열림 · 확률 ${P(SP.skipChance)}`), lines: sys(fill(X.skipped, v)) },
    { id: 'invite', lines: note(fill(X.invite, v), X.pickHint), ask: [{ id: 'go', label: '참가 신청', fx: [`한 명이나 두 명을 보냄`] }, { id: 'no', label: '이번 대회 불참' }] },
    { id: 'expired', cond: N('녹화 전날까지 답하지 않음', at(id, null, 'invite')), lines: sys(fill(X.decline, v)) },
    { id: 'rounds', wait: `${SP.leadDays}일 뒤`, cond: T('참가하기로 함', at(id, 'go', 'invite')), lines: X.events.flatMap((e, i) => [['', fill(X.roundWin, { 종목: e }), `체력과 의욕에 운을 더해 ${SP.rounds[i]} 이상`], ['', fill(X.roundLose, { 종목: e }), `${SP.rounds[i]} 미만`]]) },
    ...['gold', 'silver', 'bronze', 'last'].map((k, i) => ({ id: k, cond: all(T('참가하기로 함', at(id, 'go', 'invite')), T(`${3 - i}번 이김`)), lines: note(fill(X.result, { ...v, 메달: X.medal[k] }), k === 'last' ? X.lastLine : X.medalLine).concat(k === 'last' ? [] : [['기사', fill(X.news, { 메달: X.medal[k] })]]), after: note(k === 'last' ? `나간 멤버 의욕 ${sg(SP.last.motivation)}` : `그룹 팬덤 ${sg(SP.medal[k].fandom)} · 그룹 인기 ${sg(SP.medal[k].popularity)} · 나간 멤버 의욕 ${sg(SP.medal[k].motivation)}`) })),
    { id: 'hurt', cond: all(T('참가하기로 함', at(id, 'go', 'invite')), T(`다칠 확률 · 체력 ${SP.injury.stamina} 미만이면 ${P(SP.injury.chance)}, 아니면 ${P(SP.injury.base)}`)), lines: sys(fill(X.hurt)), after: note(`다친 멤버 체력 ${sg(SP.injury.staminaHit)}`) }] });
  const M = LIFE.masked, MR = LR.masked, mk = 'LIFE/masked', w = { 쇼: M.show }, go = T('나가기로 함', at(mk, 'go', 'offer')), LK = MR.leak;
  put({ id: mk, ...act('명절과 복면', '복면 예능'), title: `복면 예능 · ${M.show}`, kind: '장면', when: '데뷔한 뒤 공백기', who: IDS, src: D('life'), cond: all(T('지금 공백기'), T(`지난 섭외에서 ${MR.minGap}일 지남`), T(`날마다 확률 ${P(MR.chancePerDay)}`)), beats: [
    { id: 'offer', lines: note(fill(M.offer, w), M.pickHint), ask: [{ id: 'go', label: '출연 멤버 선택', fx: ['한 명이나 두 명을 보냄'] }, { id: 'no', label: '출연 거절', lines: sys(M.decline) }] },
    { id: 'expired', cond: N(`${MR.answerDays}일 안에 답하지 않음`), lines: sys(M.expired) },
    { id: 'record', wait: `${MR.leadDays}일 뒤 녹화`, cond: go, lines: [...M.rounds.flatMap((r, i) => [['', fill(M.pass, { 라운드: r }), `보컬에 운을 더해 ${MR.rounds[i]} 이상`], ['', fill(M.out, { 라운드: r }), `${MR.rounds[i]} 미만`]]), ['', M.king, '네 번 모두 통과'], ['', fill(M.recorded)]] },
    { id: 'leak', cond: all(go, T(`정체가 샘 · 확률 ${P(LK.base)}부터, 말이 많은 멤버일수록 큼`)), lines: [['BUZZ', fill(M.leak, w)]], ask: M.leakChoices.map((c) => ({ id: c.id, label: c.label, fx: { hush: [vn(`그 멤버 경계심 ${sg(LK.hush.guard)}`, 'each', 'guard', LK.hush.guard), `공개 효과 ×${LK.hush.factor}`], ignore: [`공개 효과 ×${LK.ignore.factor}`], tease: [vn(`그룹 인기 ${sg(LK.tease.popularity)}`, '', 'popularity', LK.tease.popularity), vn(`대표 신임 ${sg(LK.tease.trust)}`, '', 'boss', LK.tease.trust), `공개 효과 ×${LK.tease.factor}`] }[c.id] })) },
    { id: 'air', wait: `${MR.airLag}일 뒤 공개`, cond: go, lines: [['', fill(M.reveal, w), '정체가 안 새거나 입단속을 시켰을 때'], ['', M.revealSpoiled, '정체가 새고 모른 척하거나 먼저 흘렸을 때'], ['기사', fill(M.news, w)]], after: note(`그룹 인기 라운드마다 ${sg(MR.gain.popularityPerRound)} · 공개 ${sg(MR.gain.reveal)} · 그룹 여론 ${sg(MR.gain.opinion)}`) }] });
}

// ── 돌발: 할 얘기가 있는 멤버 · 기사 · 빚
const CARE = data('team-care'), KEEP = CARE.text, RIFT = CARE.value, EX = { ...LIFE.exit, talkWin: KEEP.talkWin, talkLose: KEEP.talkLose, moneyIntro: KEEP.moneyIntro, moneyWin: KEEP.moneyWin, moneyLose: KEEP.moneyLose, talk: LIFE.exit.talk.map((t) => ({ ...t, label: KEEP.labels[t.id] ?? t.label })), money: LIFE.exit.money.map((o) => (o.id === 'let' ? { ...o, label: KEEP.later } : o)) }, ER = LR.exit;
{ const id = 'LIFE/exit', from = (beat, ans) => (at(id, ans, beat)), inc = { area: '돌발', lane: '멤버', sub: '고민 상담' }, TA = Object.fromEntries(EX.talk.map((t) => [t.id, t.label])), XB = BIG.exit, right = EX.talk.filter((t) => t.right).map((t) => t.id);
  const WHY = { tired: '체력 35 미만', worn: `멘탈 ${ER.bottom} 미만`, empty: `의욕 ${ER.bottom} 미만`, behind: '팀에서 본업 실력이 가장 낮음', unheard: '신뢰도가 낮음', distrust: '경계심 60 이상' };
  put({ id: 'EXIT/signals', ...inc, title: '말수가 줄어든 멤버', kind: 'LINK', when: '바닥인 날이 쌓이는 동안', who: IDS, src: D('life'), cond: all(T(`그 멤버 의욕이나 멘탈 ${ER.bottom} 미만 · 신뢰도 ${ER.rapportBelow} 미만`), T(`이런 날이 ${ER.days}일 쌓이면 면담이 열림`)), beats: [
    { id: 'chat', wait: `쌓인 지 ${Math.ceil(ER.days * ER.signalAt[0])}일째`, lines: [['나', '오늘 하루 어땠어?'], ...EX.signals.chat.map((t) => ['멤버', t, '넷 가운데 하나']), ['', EX.signals.chatNote]] }, { id: 'practice', kind: '장면', wait: `쌓인 지 ${Math.ceil(ER.days * ER.signalAt[1])}일째 아침`, lines: sys(fill(EX.signals.practice)) }, { id: 'buzz', kind: 'PULSE', wait: `쌓인 지 ${Math.ceil(ER.days * ER.signalAt[2])}일째`, lines: sys(fill(EX.signals.buzzNote)) }] });
  put({ id, ...inc, title: `고민 상담 · ${EX.title}`, kind: '장면', when: '신호가 세 번 온 다음', who: IDS, src: [D('life'), D('team-care')], cond: all(T('말수가 줄어든 신호를 다 지나침', at('EXIT/signals')), T(`바닥인 날이 ${ER.days}일 쌓임`), T(`다른 멤버의 면담에서 ${ER.teamGap}일 지남`)), beats: [
    { id: 'talk', lines: [['', EX.openBrief && fill(EX.openBrief)], ...said(EX.open).map(([w, t]) => [w, t]), ...Object.entries(EX.reasons).map(([k, r]) => ['○○', r.text, WHY[k]])], ask: EX.talk.map((t) => ({ id: t.id, label: t.label, fx: [t.right ? `가장 먼저 말한 이유에 맞는 답이면 통할 확률 ${P(ER.talk.fit)}, 아니면 ${P(ER.talk.near)}(데뷔 전에는 말한 이유 가운데 하나만 맞아도 ${P(ER.talk.fit)})` : `통할 확률 ${P(ER.talk.wrong)}`, '내 대화 능력이 좋을수록 확률이 오름', v(`통하면 그 멤버 신뢰도 ${sg(ER.talkWin.rapport)} · 의욕 ${sg(ER.talkWin.motivation)} · 멘탈 ${sg(ER.talkWin.mental)}`, ['rapport', 'motivation', 'mental'].map((k) => it('each', k, ER.talkWin[k], { when: 'ok' }))), t.id === 'promise' ? `${ER.promise.days}일 뒤 의욕과 멘탈이 ${ER.bottom + ER.promise.margin} 이상이어야 약속을 지킨 것` : ''].filter(Boolean) })) },
    { id: 'stay', cond: all(T('면담에서 답함', from('talk')), T('말이 통함')), lines: sys(fill(EX.talkWin)) },
    { id: 'money', cond: all(T('면담에서 답함', from('talk')), N('말이 통하지 않음')), lines: note(fill(EX.talkLose), EX.moneyIntro), ask: EX.money.map((o) => ({ id: o.id, label: o.label, fx: o.id === 'let' ? ['풀지 못한 일로 남음'] : [vn(`${ER.money.months}달 동안 달마다 ${man(ER.money.cost[o.id])}`, '', 'cash', -ER.money.cost[o.id] / 1e4, 'if'), `남을 확률 ${P(ER.money.chance)} · 전에 돈으로 잡은 적이 있으면 줄어듦`, v('남으면 그 멤버 ' + Object.entries(ER.money.stay[o.id]).map(([k, n]) => `${STAT[k]} ${sg(n)}`).join(' · '), Object.entries(ER.money.stay[o.id]).map(([k, n]) => it('each', k, n, { when: 'ok' })))], cond: o.id === 'let' ? undefined : T('회사 잔고가 됨') })) },
    { id: 'money-win', cond: all(any(['share', 'rest', 'solo'].map((k) => T(`${quote(EX.money.find((o) => o.id === k).label)} 고름`, from('money', k)))), T('남기로 함')), lines: sys(fill(EX.moneyWin)) },
    { id: 'leave', cond: any(T(`${quote(EX.money.at(-1).label)} 고름`, from('money', 'let')), N('조건으로도 풀지 못함', from('money'))), lines: [...said(EX.moneyLose).map((l) => [...l, '조건을 걸었을 때']), ['', fill(KEEP.rift)], ['', fill(KEEP.riftBrief)]], after: note(`그 멤버 신뢰도 ${sg(RIFT.rapport)} · 경계심 ${sg(RIFT.guard)} · 의욕 ${sg(RIFT.motivation)}`, '팀은 네 사람 그대로') }] });
  put({ id: 'EXIT/pass', ...inc, title: '돌려주려고 가져온 것', kind: '장면', when: '예전 다섯 명 저장에서 면담이 열린 밤', who: IDS, src: D('big-stage'), cond: all(T('예전 다섯 명 저장으로 하는 판'), T('면담이 열림', at(id))), beats: [{ id: 'main', lines: [['', XB.night], ['', fill(XB.only)], ...IDS.map((m) => [NAME[m], XB.returnLines[m], NAME[m] + '일 때']), ['멤버', XB.returnLines.etc, '다른 멤버일 때'], ['', XB.returnSub]] }, { id: 'stay', cond: T('남기로 함', from('stay')), lines: note(XB.hang, fill(XB.memory), XB.memorySub) }, { id: 'gone', cond: T('팀을 떠남', from('leave')), lines: note(XB.give, XB.gone, XB.goneSub) }] });
  const PRm = ER.promise;
  put({ id: 'EXIT/mend', ...inc, title: '하다 만 이야기', kind: '결과', when: `상담하고 ${RIFT.repairAfter}일 뒤부터`, who: IDS, src: D('team-care'), cond: all(T('고민 상담에서 풀지 못한 일이 남음', from('leave')), T('그 멤버와 면담이나 식사를 함')), beats: [{ id: 'main', lines: sys(fill(KEEP.mended)), after: note(`그 멤버 신뢰도 ${sg(RIFT.repairRapport)} · 경계심 ${sg(RIFT.repairGuard)}`) }] });
  const AB = CARE.absence;
  put({ id: 'EXIT/absent', ...inc, title: '또 빠진 연습', kind: '결과', when: `연습에 빠지고 ${AB.repeatDays}일 안에 또 빠진 날`, who: IDS, src: D('team-care'), cond: T('같은 멤버가 다시 연습에 빠짐', at('INC/skip_practice')), beats: [
    { id: 'main', lines: Object.entries({ ask: '따로 불러 이유를 물었을 때', penalty: '벌점을 줬을 때', ignore: '모른 척했을 때' }).map(([k, w]) => ['트레이너', AB.previous[k], w]).concat([['트레이너', AB.guide]]) },
    { id: 'talk', cond: T('면담을 함'), lines: sys(fill(AB.solved.talk)), after: note(`${AB.safeDays}일 동안 연습 불참 메일이 오지 않음`) }, { id: 'rest', cond: T('휴식 일정을 보냄'), lines: sys(fill(AB.solved.rest)), after: note(`${AB.safeDays}일 동안 연습 불참 메일이 오지 않음`) }] });
  put({ id: 'EXIT/promise', ...inc, title: '다음 달까지 달라지겠다는 약속', kind: '결과', when: `약속하고 ${PRm.days}일 뒤`, who: IDS, src: D('life'), cond: all(T(`${quote(TA.promise)} 고름`, from('talk', 'promise')), T('그 약속으로 남음', from('stay'))), beats: [{ id: 'kept', cond: T(`그 멤버 의욕과 멘탈이 ${ER.bottom + PRm.margin} 이상`), lines: sys(fill(EX.promiseKept)), after: note(`그 멤버 신뢰도 ${sg(PRm.keepRapport)} · 경계심 ${sg(PRm.keepGuard)}`) }, { id: 'broke', cond: N(`그 멤버 의욕이나 멘탈이 ${ER.bottom + PRm.margin} 미만`), lines: sys(fill(EX.promiseBroke)), after: note(`그 멤버 신뢰도 ${sg(PRm.breakRapport)}`, '다음 위기가 더 빨리 옴') }] });
  put({ id: 'EXIT/contract', ...inc, title: '바꾼 계약 조건이 끝나는 날', kind: '결과', when: `${ER.money.months}달 뒤`, who: IDS, src: D('life'), cond: T('돈으로 붙잡음', from('money-win')), beats: [{ id: 'main', lines: sys(fill(EX.contractEnd)) }] });
  const PX = LIFE.press, PR2 = LR.press, art = ['rumor_article', 'opinion_drop', 'live_slip'], TN = Object.fromEntries(INC.incidents.map((d) => [d.id, d.title.replace(/^[^:]*: /, '')])), pick = (a) => any(art.map((k) => T(`「${PX.kindName[PX.kinds[k]]}」에서 ${{ cover: '덮기', reveal: '밝히기', wait: '기다리기' }[a]}를 고름`, at('INC/' + k, a)))), rf = PR2.reveal, tr = PR2.truth;
  const truth = '사실일 확률 · ' + art.map((k) => `${PX.kindName[PX.kinds[k]]} ${P(tr[PX.kinds[k]])}`).join(' · ');
  put({ id: 'LIFE/press', area: '돌발', lane: '팬과 기사', title: '기사에 답한 뒤', kind: '결과', when: '기사가 난 날부터', who: IDS, src: D('life'), cond: any(art.map((k) => T(`「${PX.kindName[PX.kinds[k]]}」가 남`, at('INC/' + k)))), beats: [
    { id: 'cover', cond: pick('cover'), lines: [['', PX.coverMoney, `잔고 ${man(PR2.cover.cost)} 이상`], ['', PX.coverNetwork, '잔고가 모자랄 때']], after: note(`회사 잔고 −${man(PR2.cover.cost)} · 모자라면 대표 신임 ${sg(PR2.cover.trust)}`, `그 멤버 경계심 ${sg(PR2.cover.guard)}`) },
    { id: 'reveal-true', cond: all(pick('reveal'), T(`기사가 사실임 · ${truth}`)), lines: sys(PX.revealTrue), after: note(`그룹 인기 ${sg(rf.true.popularity)} · 팬덤 ${sg(rf.true.fandom)} · 여론 ${sg(rf.true.opinion)}`, `그 멤버 신뢰도 ${sg(rf.true.rapport)} · 멘탈 ${sg(rf.true.mental)}`) },
    { id: 'reveal-false', cond: all(pick('reveal'), N('기사가 사실이 아님')), lines: sys(PX.revealFalse), after: note(`그룹 여론 ${sg(rf.false.opinion)} · 인기 ${sg(rf.false.popularity)}`, `그 멤버 신뢰도 ${sg(rf.false.rapport)}`) },
    { id: 'wait', cond: pick('wait'), lines: sys(PX.wait) }, { id: 'calm', wait: `${PR2.wait.days}일 동안`, cond: all(pick('wait'), N('기사가 사실이 아님')), lines: sys(PX.waitCalm), after: note(`그룹 여론 날마다 ${sg(PR2.wait.falseDrift)}`) }, { id: 'grow', wait: `${PR2.wait.days}일 동안`, cond: all(pick('wait'), T('기사가 사실임')), lines: sys(PX.waitGrow), after: note(`그룹 여론 날마다 ${sg(PR2.wait.trueDrift)} · 팬덤이 크면 덜 떨어짐`) }] });
  const rf2 = PR2.resurface;
  put({ id: 'PRESS/again', area: '돌발', lane: '팬과 기사', title: '덮은 기사가 다시 터진 날', kind: '알림', when: `덮고 ${rf2.after}일 뒤부터 ${rf2.window}일 동안`, who: IDS, src: D('life'), cond: all(T('기사를 덮음', at('LIFE/press', null, 'cover')), T(`날마다 확률 ${P(rf2.chancePerDay)}`)), beats: [{ id: 'main', lines: [['기사', fill(PX.resurface)], ['', PX.resurfaceBrief]], after: note(`그룹 여론 ${sg(rf2.opinion)} · 팬덤 ${sg(rf2.fandom)}`, `그 멤버 경계심 ${sg(rf2.guard)} · 멘탈 ${sg(rf2.mental)}`) }] });
  const PS = data('pressure');
  put({ id: 'DEBT/warn', area: '돌발', lane: '회사', title: '통장이 마이너스', kind: 'LINK', when: `잔고가 마이너스인 지 ${PRR.debtDaysWarn}일째 밤`, who: [], src: D('pressure'), cond: T('회사 잔고가 마이너스'), beats: [{ id: 'main', lines: PS.debt.warn.map((t) => ['대표', t]) }] });
  put({ id: 'DEBT/limit', area: '돌발', lane: '회사', title: '대표가 잡아 온 일', kind: 'LINK', when: `잔고가 마이너스인 지 ${PRR.debtDaysLimitTraining}일째`, who: [], src: D('pressure'), cond: T('통장이 마이너스라는 말을 듣고도 그대로임', at('DEBT/warn')), beats: [{ id: 'main', lines: [...PS.debt.limit.map((t) => ['대표', t]), ...PS.card.reason.map((t) => ['', fill(t, { 업무: '새 일' })])], after: note(`연습실 비용 ×${PRR.trainFeeMult}`, `돈이 되는 일 카드 ${PRR.paidCards}장(섭외 미팅 · 그룹 촬영 · 출연료 협상)`) }] });
  put({ id: 'BORED/practice', area: '돌발', lane: '멤버', sub: '연습', title: '맨날 연습실로만 가요', kind: 'LINK', when: `연습만 ${PRR.boredomDays}일 이어진 날 · 밖에 나가는 일이 생길 때까지 ${PRR.boredomEvery}일마다`, who: IDS, src: D('pressure'), cond: T(`밖에 나가는 일 없이 연습만 ${PRR.boredomDays}일`), beats: [...PS.bored.map((t, i) => ({ id: String(i), lines: [['멤버', t]], after: note(`그 멤버 의욕 밤마다 ${sg(-PRR.boredomDrop)}`, '숙소가 좋으면 더 늦게 시작됨') })), ...data('signpost').boredOut.map((t, i) => ({ id: 'out-' + i, cond: T('팀 인기가 떨어지는 중'), lines: [['멤버', t]], after: note(`그 멤버 의욕 밤마다 ${sg(-PRR.boredomDrop)}`) }))] });
}

// ── 데뷔 뒤: 떠난 멤버의 소식
{ const AL = data('alumni'), pathN = AL.path, tt = ALR.timing, LK = ALR.link, KN = { solo: '솔로 가수가 된 뒤', actor: '배우 · 예능으로 간 뒤', retire: '연예계를 떠난 뒤', rival: '라이벌 회사로 간 뒤' }, gone = T('팀을 떠난 멤버가 있음', at('LIFE/exit', null, 'leave')), who = [];
  const nw = (n) => [['기사', fill(n.press, VAR)], ['팬', fill(n.pulse, VAR)], ...(n.photo ? [['', `(사진) ${fill(n.photo, VAR)}`]] : []), ...(n.buzz ? [['BUZZ', fill(n.buzz.title, VAR)]] : [])].filter((l) => l[1]);
  for (const [p, n] of Object.entries(KN)) {
    const st = AL.news[p], id = 'ALUMNI/' + p;
    put({ id, ...after('떠난 멤버', n), title: `${pathN[p]} · 첫 소식`, kind: 'PULSE', when: `떠나고 ${tt.firstNews.join('~')}일 뒤 첫 소식 · 다음은 ${tt.every.join('~')}일마다`, who, src: D('alumni'), cond: all(gone, T('떠날 때 정해지는 길 · ' + { solo: '실력과 매혹이 높을수록 잦음', actor: '예능 · 매혹이 높고 말수가 많을수록 잦음', retire: '멘탈과 의욕이 바닥일수록 잦음', rival: '신뢰도가 낮고 경계심과 고집이 셀수록 잦음' }[p])), beats: st.flatMap((vs, i) => vs.map((x, j) => ({ id: `${i + 1}-${j + 1}`, wait: i ? `${tt.every.join('~')}일 뒤` : undefined, cond: i ? T(`${i}번째 소식이 나옴`, at(id, null, `${i}-1`)) : undefined, lines: [...nw(x), ...(j ? [] : AL.comments[p].flat().map((c) => ['댓글', fill(c, VAR)]))] }))) });
    put({ id: id + '/link', ...after('떠난 멤버', n), title: `${pathN[p]} · 오랜만에 온 톡`, kind: 'LINK', when: '소식이 나온 다음 날 11:30', who, src: D('alumni'), cond: all(any(T('소식이 나옴', at(id)), st.map((_, i) => T(`「${pathN[p]} · ${NTH[i]}」 나온 뒤`, at(`${id}/${i}`)))), T(`확률 ${P(LK.chance)} · 떠날 때 사이가 좋았으면 +${P(LK.warmBonus)}${p === 'retire' ? ` · 연예계를 떠났으면 +${P(LK.retireBonus)}` : ''}`), T(`같은 사람은 ${LK.minGap}일, 누구든 ${LK.globalGap}일 지남`)), beats: AL.link[p].map((l, i) => ({ id: String(i), lines: [...talk('떠난 멤버', fill(l.open, VAR)), ...(l.meta ? [['', `(사진) ${l.meta}`]] : [])], ask: l.replies.map((r) => ({ id: r.id, label: r.label, fx: { miss: [vn(`모두 멘탈 ${sg(LK.effects.miss.mental)}`, 'all', 'mental', LK.effects.miss.mental)], spur: [vn(`모두 의욕 ${sg(LK.effects.spur.motivation)}`, 'all', 'motivation', LK.effects.spur.motivation), vn(`모두 멘탈 ${sg(LK.effects.spur.mental)}`, 'all', 'mental', LK.effects.spur.mental)], line: ['달라지는 것 없음'] }[r.id], lines: [['떠난 멤버', r.say]] })) })) });
  }
  put({ id: 'ALUMNI/rival-debut', ...after('떠난 멤버', KN.rival), title: '라이벌 팀으로 데뷔한 소식', kind: 'PULSE', when: '라이벌 회사로 간 뒤', who, src: D('alumni'), cond: all(T('라이벌 회사로 갔다는 소식이 나옴', at('ALUMNI/rival')), T('라이벌 팀 명단에 그 멤버 이름이 있음')), beats: [...AL.news.rivalGroup.flatMap((vs, i) => vs.map((x, j) => ({ id: `${i + 1}-${j + 1}`, lines: nw(x) }))), ...AL.news.rivalRank.map((x, i) => ({ id: 'rank-' + (i + 1), cond: T('그 팀이 이번 주 음악방송 순위 상위권'), lines: nw(x) }))] });
}

// ── 결산: 시상식 · 처음 해낸 것 · 회사와 매니저
{ const AW = LIFE.awards, R = AR.award, RY = R.score, rl = data('activity-scenes').award, L = ACTD.lines, base = (lane, sub) => ({ area: '결산', lane, sub });
  for (const a of ACTD.awards) {
    const need = { 신인상: `활동 점수 ${a.rookieNeed} 이상 · 데뷔 첫해만`, 인기상: `팬과 인기 점수 ${a.popNeed} 이상`, 본상: `활동 점수 ${a.mainNeed} 이상 · 데뷔 첫해가 지난 뒤` };
    put({ id: 'PRIZE/' + a.id, ...base('시상식'), title: a.name, kind: '결과', when: `DAY ${R.day + 1} 밤 · 그 뒤로 ${R.yearDays}일마다`, day: [R.day, null], who: IDS, src: D('activity'), cond: all(T('데뷔하고 28일 지남'), T(`활동 점수 = 1위 후보 ${RY.nominee}점 · 1위 ${RY.win}점 · 방송 ${RY.perShow}점 · 늘어난 팬 천 명 ${RY.per1000Fans}점 · 10위 안 ${RY.bestRankTop10}점, 운 ±${P(R.spread)}`)), beats: [{ id: 'scene', lines: sys(AW.scene) }, ...AW.kinds.map((k) => ({ id: { 신인상: 'rookie', 인기상: 'popular', 본상: 'main' }[k], cond: T(need[k]), lines: [['', fill(L.award, { 시상식: a.name, 상: k })], ...said(AW.win)], ask: rl.winReply.map((t, i) => ({ id: String(i), label: t })) })), { id: 'none', cond: N('어느 상도 못 받음'), lines: [['', fill(L.awardNone, { 시상식: a.name })], ...AW.lose.map((t) => [...said(t)[0], '넷 가운데 하나'])], ask: rl.loseReply.map((t, i) => ({ id: String(i), label: t })) }] });
  }
  put({ id: 'MILE/rookie', ...base('첫 기록'), title: '신인상을 받은 순간', kind: '결과', when: 'V 어워즈 결과를 볼 때', who: IDS, src: 'game/src/ui/milestones.ts', cond: T('V 어워즈에서 신인상을 받음', at('PRIZE/v_awards', null, 'rookie')), beats: [{ id: 'main', lines: sys(fill(L.award, { 시상식: 'V 어워즈', 상: '신인상' })) }] });
  put({ id: 'MILE/fans', ...base('첫 기록'), title: '팬 1만 명 돌파', kind: '알림', when: '처음 넘은 날 한 번', who: [], src: 'game/src/ui/milestones.ts', cond: T('코어 팬과 라이트 팬을 더해 1만 명을 처음 넘음'), beats: [{ id: 'main', lines: sys('팬 1만 명 돌파') }] });
  put({ id: 'MILE/deposit', ...base('첫 기록'), title: '첫 입금', kind: '장면', when: '월말 정산을 닫은 뒤', who: IDS, src: D('review'), cond: all(T('그 달 정산서를 모두 처리함'), T('처음으로 정산금을 받은 멤버가 있음')), beats: IDS.map((m) => ({ id: m, cond: T(`${이(NAME[m])} 처음 받음`), lines: [[NAME[m], REV.members[m].chat]], after: note(`다음 장면 〈${REV.members[m].lines[0]}〉`) })) });
  const TY = data('idol-types'), on = TY.types.filter((t) => t.enabled), OP = { each: '모두', avg: '평균' }, c1 = (c) => `${c.axes.map((a) => STAT[a]).join(' · ')}${c.axes.length > 1 ? ' ' + (OP[c.op] ?? '') : ''} ${c.min} 이상`;
  const GR = { rise: (p) => `지난 28일에 한 실력이 ${p.minGain} 이상 늚 · 늘어난 날 ${p.minGrowDays}일 이상`, effort: (p) => `지난 28일에 연습한 날 ${p.minTrainDays}일 이상 · 혼자 남아 연습한 날 ${p.minSelfDays}일 이상`, clutch: (p) => `지난 28일에 활동 ${p.minActs}번 이상 · 기대보다 잘함`, grit: (p) => `지난 28일에 활동 실패 ${p.minFails}번 이상 · 그 뒤 연습 ${p.minTrainAfter}일 이상 · 한 실력 ${p.minGain} 이상 늚`, reversal: (p) => `가장 잘하던 것이 아닌 실력이 지난 28일에 ${p.minGain} 이상 늚 · 가장 잘하던 것과 ${p.nearTop}점 안`, rediscover: (p) => `앞 28일에 활동 ${p.minPrevActs}번 이상인데 크게 성공한 적 없음 · 지난 28일에 크게 성공 ${p.minGreat}번 이상`, awaken: (p) => `지난 28일에 한 실력이 ${p.minGain} 이상 늚 · 그 앞 28일의 ${p.ratio}배 이상` };
  const badge = TY.growth.filter((t) => t.enabled && t.badge);
  put({ id: 'MONTH/grade', ...base('첫 기록'), title: '새 아이돌 유형을 발견한 날', kind: '결과', when: '월말 보고서를 닫을 때', who: IDS, src: D('idol-types'), cond: T('멤버가 전에 없던 유형을 얻음'), beats: ['본업', '현장력', '스타성'].filter((f) => on.some((t) => t.family === f)).map((f, i) => ({ id: ['core', 'field', 'star'][i], cond: T(f + ' 유형'), lines: on.filter((t) => t.family === f).map((t) => ['', t.name, t.conds.map(c1).join(' · ')]) })).concat({ id: 'grow', cond: T('성장 유형'), lines: badge.map((t) => ['', t.name, GR[t.kind]?.(t.params) ?? t.rule.split('. ')[0].replaceAll('>=', ' 이상 ').replaceAll('<=', ' 이하 ')]) }) });
  // 회사 제안
  const cs = code('ui/Company.tsx') + code('core/company.ts'), has = (t) => { if (!cs.includes(t)) throw Error('회사 글이 바뀜: ' + t); return t; }, B = '회사와 매니저';
  const GN = { first_black: '첫 흑자', music_show_win: '음악방송 1위', year_award: '연말 시상식 수상' }, up = CO.tierUp, ro = (w) => jo(w, '으로/로');
  put({ id: 'COMPANY/tier', ...base(B, '회사'), title: '대표가 이사 이야기를 꺼낸 날', kind: '장면', when: '월말 정산을 닫은 뒤', who: [], src: C('company'), cond: any(up.map((u) => T(`${ro(u.to)} 갈 조건: ${[u.plusMonths && `지난 ${u.plusMonths}달 손익 합이 플러스`, `바깥 평판 ${u.opinionMin} 이상${u.opinionMonths > 1 ? `(${u.opinionMonths}달)` : ''}`, `고정비 ${u.fixedMonths}달치 잔고`, ...u.goals.map((g) => GN[g] ?? g)].filter(Boolean).join(' · ')}`))), beats: [{ id: 'main', lines: [['', has('대표가 부동산 앱 화면을 내민다')], ['대표', '몇 달째 계속 남았어. 이제 ○○ 회사처럼 굴 때야. 연습실도 숙소도 넓히자.'], ['', has('새 사무실로 가면 고정비가 늘고, 대신 더 큰 일정이 들어온다.')]], ask: [{ id: 'go', label: has('간다'), fx: ['회사 체급이 오름', '한 달 고정비가 늘어남'], lines: sys('회사가 ○○로 올라섰다. 새 사무실 사진이 올라왔다.') }, { id: 'stay', label: has('아직 이르다고 말한다'), fx: [vn('돈을 앞세우는 대표면 대표 신임 +1', '', 'boss', 1, 'if'), vn('체면을 앞세우는 대표면 대표 신임 −1', '', 'boss', -1, 'if')], lines: sys(has('이사는 미뤘다. 「아직 아니다.」')) }] }] });
  const RS = CO.restructure;
  put({ id: 'COMPANY/cut', ...base(B, '회사'), title: '무엇을 줄일지 고르는 날', kind: '장면', when: '월말 정산을 닫은 뒤', who: [], src: C('company'), cond: all(T(`${RS.minusMonths}달 잇달아 월말 잔고가 마이너스`), N('이미 줄여 둔 것이 없음')), beats: [{ id: 'main', lines: [['', has('잔고가 두 달째 바닥이다. 무엇을 줄일지 정해야 한다.')], ['대표', has('셋 중 하나는 줄여야 해. 매니저가 골라. 애들 얼굴 보는 건 너니까.')], ['', has('다시 몇 달 이어 남으면 되돌린다.')]], ask: RS.options.map((o, i) => ({ id: o.id, label: o.label, fx: [`${o.cat} 비용 ×${o.scale}`, i ? '' : '답하지 않으면 이 답으로 끝남'].filter(Boolean) })) }, { id: 'back', wait: '흑자가 이어진 뒤', cond: all(T('살림을 줄임', at('COMPANY/cut', null, 'main')), T(`${RS.releasePlusMonths}달 잇달아 손익이 플러스`)), lines: sys(has('살림이 펴졌다. 줄였던 것을 되돌렸다.')) }] });
  const IV = CO.finance.invest;
  put({ id: 'COMPANY/invest', ...base(B, '회사'), title: '대표가 투자 이야기를 꺼낸 날', kind: '장면', when: '월말 정산을 닫은 뒤', who: [], src: C('company'), cond: all(T(`${IV.minusMonths}달 잇달아 월말 잔고가 마이너스`), N('투자를 받은 적이 없음', at('COMPANY/invest', 'invest', 'main'))), beats: [{ id: 'main', lines: [['', has('대표가 투자 이야기를 꺼냈다. 회사 돈이 오래 바닥이다.')], ['대표', has('돈 넣겠다는 데가 있어. 대신 숫자를 매달 보고하래. 어떻게 생각해?')]], ask: [{ id: 'invest', label: has('투자 받기'), fx: [vn(`회사 잔고 ${won(IV.amount)}`, '', 'cash', IV.amount / 1e4), vn(`대표 신임 ${sg(IV.trust)}`, '', 'boss', IV.trust), '대표가 돈을 앞세우는 성향으로 바뀜'], lines: sys(`투자금 ${man(IV.amount)}이 들어왔다.`) }, { id: 'no', label: has('거절한다'), lines: sys(has('투자는 거절했다. 우리 힘으로 버틴다.')) }] }] });
  const IC = data('team-ui').idcard, od = code('ui/OfficeDesk.tsx'), RK = { senior: '선임 매니저', chief: '실장' }, OUT = { accepted: '인상안 승인', partial: '일부 인상', refused: '인상안 반려', offended: '협상 결렬', closed: '협상 마감' }, NG = MC.negotiation;
  for (const t of [...Object.values(RK), ...Object.values(OUT)]) if (!od.includes(`'${t}'`)) throw Error('매니저 글이 바뀜: ' + t);
  const PO = MC.promotion, fp = at('CAREER/promotion'), BAND = ['위험', '불만', '보통', '만족', '아주 만족'];
  put({ id: 'CAREER/promotion', ...base(B, '매니저'), title: '매니저 승진 심사', kind: '업무', when: '월말 보고를 마친 뒤', who: [], src: C('manager-career'), beats: Object.entries(RK).map(([k, n]) => ({ id: k, cond: all(T(`지금 자리에서 ${PO[k].months}달`), T(PO[k].wins > 1 ? `1위 ${PO[k].wins}번 또는 연말 시상식 수상` : '1위 한 번 또는 연말 시상식 수상'), T(`대표 신임 「${BAND[PO[k].trustBand]}」 이상`), PO[k].minTier ? T(`${CO.tiers[PO[k].minTier]} 회사 이상`, at('COMPANY/tier', 'go', 'main')) : undefined), lines: note(IC.title, `월급 ${man(MC.salary[k])}`), ask: [{ id: 'yes', label: fill(IC.accept, { name: n }), fx: [`월급 ${man(MC.salary[k])}`], lines: sys(IC.accepted) }] })) });
  put({ id: 'CAREER/pay', ...base(B, '매니저'), title: '연봉 협상', kind: '업무', when: '승진 심사를 통과한 월말 · 한 번', who: [], src: C('manager-career'), cond: T('승진 심사를 통과함', fp), beats: [{ id: 'ask', lines: note(IC.raise, data('report-ui').text.raiseAsk), ask: SHO.raiseOptions.map((n) => ({ id: String(n), label: n ? IC.ask.replace('{n}', n) : IC.keep, fx: ['고르면 승진도 함께 확정됨'], lines: n ? undefined : sys(IC.kept) })) }, ...[['accepted', `요구한 비율이 영향력으로 받을 수 있는 만큼 안`], ['partial', `받을 수 있는 만큼의 ${NG.partialFactor}배까지`], ['refused', '그보다 많이 요구함'], ['offended', `${NG.offendedPercent}%를 넘게 요구함(지금 고를 수 있는 단계에는 없음)`]].map(([k, t]) => ({ id: k, cond: all(any(SHO.raiseOptions.filter((n) => n).map((n) => T(`+${n}% 요구`, at('CAREER/pay', String(n), 'ask')))), T(t)), lines: sys(OUT[k]) }))] });
}
{ // 숙소와 팬 행사: 우리가 돈을 쓰자고 올리는 일(dorm.ts · dorm-state.ts)
  const DT = data('dorm'), DR = rv(rules.dorm), FR2 = rv(rules.fanEvent), H = DT.dorm, FN = DT.fan, mult = Object.entries(DR.tierMult).map(([k, v]) => `${k} ×${v}`).join(' · '), who3 = { 실리: '실리를 따지는 대표', 인정: '정에 약한 대표', 명분: '명분을 보는 대표' };
  const verdict = (tt, k) => Object.entries(tt.ceo[k]).map(([s, x]) => [...said(x)[0], who3[s]]), why = [[DT.reason.money, '잔고가 모자랄 때'], [DT.reason.months, '남는 돈이 적을 때'], [DT.reason.trust, '대표 신임가 낮을 때']].map(([x, w]) => ['', x, w]);
  const id = 'DORM/upgrade', B2 = { area: '결산', lane: '회사와 매니저', sub: '돈을 쓰는 일' }, up = (l) => T(`${H.levels[l].name}로 올림`, at(id, String(l), 'pick'));
  put({ id, ...B2, title: '숙소를 옮기자고 올린 날', kind: '업무', when: '데뷔한 날부터 · 회사 화면에서', who: IDS, src: D('dorm'), cond: all(T('데뷔한 뒤'), N('숙소가 아직 최고 단계가 아님')), beats: [
    { id: 'pick', lines: [['', H.intro], ...H.levels.map((l) => ['', `${l.name}. ${l.what}`])], ask: [1, 2, 3].map((l) => ({ id: String(l), label: `${H.levels[l].name} · ${H.sendLabel}`, cond: l > 1 ? T(`지금 ${H.levels[l - 1].name}`, at(id, String(l - 1), 'pick')) : T(`지금 ${H.levels[0].name}`), fx: [vn(`개선 비용 ${man(DR.levels[l].fee)} · 달마다 유지비 ${man(DR.levels[l].upkeep)}(신생 회사 기준 · 체급이 오르면 ${mult})`, '', 'cash', -DR.levels[l].fee / 1e4), v(`밤마다 체력 ${sg(DR.levels[l].stamina)} · 멘탈 ${sg(DR.levels[l].mental)}`, ['stamina', 'mental'].map((k) => it('each', k, DR.levels[l][k], { when: 'if' }))), `연습만 해도 ${DR.levels[l].boredomDays}일 더 버팀`, v(`유지비를 낸 달마다 모두 의욕 ${sg(DR.levels[l].motivation)} · 호감도 ${sg(DR.levels[l].chemi)}`, ['motivation', 'chemi'].map((k) => it('all', k, DR.levels[l][k], { when: 'if' })))] })) },
    { id: 'approve', cond: T('대표가 결재함'), lines: [...verdict(H, 'approve'), ['', H.done]] },
    { id: 'hold', cond: T('대표가 보류함'), lines: [...verdict(H, 'hold'), ...why], after: note(`${DR.holdDays}일 뒤에 다시 올릴 수 있음`) },
    { id: 'reject', cond: T('대표가 반려함'), lines: [...verdict(H, 'reject'), ...why] },
    { id: 'morning', wait: '다음 날 아침', cond: T('숙소를 올림', at(id, null, 'approve')), lines: H.upMorning.map((x, i) => ['', x, `${H.levels[i + 1].name}로 옮겼을 때`]) },
    { id: 'good', wait: '첫 유지비를 낸 월말', cond: all(any(up(1), up(2), up(3)), N('옮긴 뒤 무너진 멤버가 없음')), lines: sys(H.result.good), after: note(`대표 신임 ${DR.result.trustGood.slice(1).map(sg).join(' · ')}(단계마다)`) },
    { id: 'drop', wait: '유지비를 못 낸 월말', cond: all(any(up(1), up(2), up(3)), T('유지비를 내면 회사 잔고가 마이너스가 됨')), lines: sys(H.drop.note), after: note('숙소가 한 단계 내려감', `대표 신임 ${DR.result.trustBad.slice(1).map(sg).join(' · ')}(단계마다)`) }] });
  const fid = 'DORM/fan', GATE = { low: undefined, mid: T('광고와 팬미팅이 열릴 만큼 알려짐(인기 40 이상)') };
  put({ id: fid, ...B2, title: FN.head, kind: '업무', when: '데뷔한 날부터 · 주간표에서 일정 한 칸', who: IDS, src: D('dorm'), cond: T('데뷔한 뒤'), beats: [
    { id: 'pick', lines: [['', FN.intro], ['', FN.inSchedule]], ask: FR2.events.map((e) => ({ id: e.id.slice(5), label: FN.events[e.id].name, cond: all(GATE[e.gate], T(`같은 행사를 연 지 ${e.cooldown}일 지남`)), fx: [FN.events[e.id].what, vn(`비용 ${man(e.cost)}(신생 회사 기준 · 체급이 오르면 ${mult})`, '', 'cash', -e.cost / 1e4), e.cost >= DR.approvalFrom ? '대표 결재가 필요함' : FN.direct, v(`모두 의욕 ${sg(e.motivation)} · 체력 ${sg(e.stamina)}`, it('all', 'motivation', e.motivation), it('all', 'stamina', e.stamina)), v(`그룹 팬덤 ${sg(e.fandom)}${e.popularity ? ` · 그룹 인기 ${sg(e.popularity)}` : ''} · 멤버마다 코어 팬 ${sg(e.core)}`, it('', 'fandom', e.fandom), e.popularity ? [it('', 'popularity', e.popularity)] : [])] })) },
    { id: 'ceo', cond: any(FR2.events.filter((e) => e.cost >= DR.approvalFrom).map((e) => T(`「${FN.events[e.id].name}」 고름`, at(fid, e.id.slice(5), 'pick')))), lines: ['approve', 'hold', 'reject'].flatMap((k) => verdict(FN, k).map(([w, x, y]) => [w, x, `${y} · ${{ approve: '결재', hold: '보류', reject: '반려' }[k]}`])).concat(why), after: note(`보류면 ${DR.holdDays}일 뒤에 다시 올릴 수 있음`) },
    ...[['good', `체력과 의욕 평균 ${FR2.mood.good} 이상`], ['normal', '그 사이'], ['bad', `체력과 의욕 평균 ${FR2.mood.bad} 미만`]].map(([k, c]) => ({ id: k, cond: all(T('팬 행사를 엶', at(fid, null, 'pick')), T(c)), lines: sys(FN.done[k]), after: note(FR2.mood.mult[k] === 1 ? '' : `늘어나는 의욕 · 팬덤 · 인기 · 코어 팬 ×${FR2.mood.mult[k]}`, k === 'normal' ? '' : `결재받은 행사면 대표 신임 ${(k === 'good' ? FR2.result.trustGood : FR2.result.trustBad).host_event < 0 ? '' : '+'}${String((k === 'good' ? FR2.result.trustGood : FR2.result.trustBad).host_event).replace('-', '−')}, 대형이면 ${sg((k === 'good' ? FR2.result.trustGood : FR2.result.trustBad).host_big)}`) }))] });
  const RG = data('recognition'), GT = val(rules.recognition.gates);
  put({ id: 'FAME/gate', area: '결산', lane: '첫 기록', title: '팀 이름이 더 알려진 날', kind: '알림', when: '그룹 인기가 그 선을 처음 넘은 날', who: [], src: D('recognition'), beats: GT.filter((g) => RG.open[g.id]).map((g) => ({ id: g.id, cond: all(T('데뷔한 뒤'), T(`그룹 인기 ${g.at} 이상`)), lines: sys(RG.open[g.id]), after: note(`${RG.doors[g.id]} 일이 열림`) })) });
}

export default [...have.values()];
