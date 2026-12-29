// 오른쪽 칸의 「시작할 곳」: 어디서부터 테스트할지 고르고, 테스트 중에 보관한 상태를 다시 연다.
// 테스트 탭은 플레이어의 저장소에 쓰지 않는다. 「상태 보관」을 누르면 저장 글을 이 탭으로 보내고, 이 탭이 플레이 저장과 다른 이름으로 남긴다.
import { DATA } from './data.mjs';
import { h, icon, toast } from './dom.mjs';
import { ui } from './state.mjs';
import { copyText, openTest, play, playReal } from './changes.mjs';
import { getLocal, getText, onLocal, putLocal, putTexts } from './kept.mjs';
import { EV } from './model.mjs';
import { openItem } from './database.mjs';
import { openWriter } from './writer.mjs';
import { toTime } from './time.mjs';

const LIMIT = 12, SHA = DATA.dash?.sha ?? null, bus = 'BroadcastChannel' in window ? new BroadcastChannel('debut-test') : null;
const MODE = { real: '조건 그대로 연 테스트', week: '주차부터 연 테스트', kept: '보관한 상태에서 이어 한 테스트' };
const list = () => getLocal('tests') ?? [];
const base = (id) => id.split('@')[0], titleOf = (id) => EV.get(base(id))?.title ?? (id ? id : '처음부터');
let repaint = () => {};
/** 오른쪽 칸을 다시 그리는 법은 칸이 알려 준다(서로 부르지 않게) */
export const onKeep = (fn) => { repaint = fn; };
const dayOf = (s) => `${Math.floor(s.day / 7) + 1}주 ${'월화수목금토일'[s.day % 7]} ${toTime(s.minute)}`;

/** 보관한 저장에서 보여 줄 것만 뽑는다 */
export function read(save) {
  const s = JSON.parse(save);
  return {
    version: s.version, day: s.day, minute: s.minute % 1440, rng: s.rng,
    members: s.members.map((m) => ({ name: m.name, ...m.state, ...s.rel?.mgr?.[m.id] && { rapport: s.rel.mgr[m.id].rapport, chemi: s.rel.mgr[m.id].chemi, guard: s.rel.mgr[m.id].guard } })),
    picks: Object.keys(s.story?.seen ?? {}).filter((k) => k.includes('=')).slice(-12).map((k) => k.replace('#main=', ' → ').replace('=', ' → ')),
  };
}
async function keep({ no, save, ...x }) {
  let s; try { s = read(save); } catch { return; }
  const now = list(), key = `test:${no}`;
  if (now.some((y) => y.no === no)) return;
  const next = [{ ...x, no, at: Date.now(), day: s.day, minute: s.minute, version: s.version }, ...now];
  // 원문을 먼저 남긴다. 오래된 것의 원문은 비운다
  if (!(await putTexts([[key, save], ...next.slice(LIMIT).map((y) => [`test:${y.no}`, null])]))) return toast('브라우저의 저장 칸이 꽉 차서 상태를 보관하지 못했어요.');
  if (!putLocal('tests', next.slice(0, LIMIT))) return toast('브라우저의 저장 칸이 꽉 차서 상태를 보관하지 못했어요.');
  bus.postMessage({ kept: no });
  toast(`「${titleOf(x.id)}」 테스트 상태를 보관했어요.`); repaint();
}
if (bus) bus.onmessage = (ev) => { if (ev.data?.keep) keep(ev.data.keep); else if (ev.data?.compared) putLocal('compare', Object.fromEntries([[ev.data.compared, ev.data.rows], ...Object.entries(getLocal('compare') ?? {}).filter(([id]) => id !== ev.data.compared)].slice(0, 30))); };
onLocal('tests', () => repaint());

const drop = (x) => { putLocal('tests', list().filter((y) => y.no !== x.no)); putTexts([[`test:${x.no}`, null]]); repaint(); };
/** 같은 상태에서 다시. 고친 내용은 지금 것이 들어간다 */
async function again(x, mode = 'kept') {
  const save = await getText(`test:${x.no}`);
  if (!save) return toast('보관한 상태의 원문이 이 브라우저에 없어요. 이벤트 직전부터 다시 열어 주세요.');
  openTest(x.id, { mode, save });
}
const pct = (n) => Math.round(n);
/** 작업자에게 붙여 넣을 재현 정보 */
export function report(x, save) {
  const s = read(save);
  return [`# [DEBUT 테스트 재현] ${titleOf(x.id)}`, '', `- 이벤트: ${x.id || '없음(새 게임)'}`, `- 시작: ${MODE[x.mode] ?? '조건을 맞춰 이벤트 앞에서 연 테스트'}`, `- 시각: ${dayOf(s)}`,
    `- 마지막 글: ${x.line || '기록 없음'}`, `- 버전: 게임 ${x.sha?.slice(0, 8) ?? '모름'} · 저장 ${s.version}판 · 난수 ${s.rng}`,
    `- 오류: ${x.faults?.length ? x.faults.join(' / ') : '없음'}`, '', '## 멤버', ...s.members.map((m) => `- ${m.name}: 체력 ${pct(m.stamina)} · 멘탈 ${pct(m.mental)} · 의욕 ${pct(m.motivation)}${m.rapport === undefined ? '' : ` · 신뢰도 ${pct(m.rapport)} · 호감도 ${pct(m.chemi)} · 경계심 ${pct(m.guard)}`}`),
    '', '## 고른 답', ...(s.picks.length ? s.picks.map((p) => `- ${p}`) : ['- 기록 없음']), ''].join('\n');
}
async function copy(x) { const save = await getText(`test:${x.no}`); if (!save) return toast('보관한 상태의 원문이 이 브라우저에 없어요.'); toast(await copyText(report(x, save)) ? '재현 정보를 복사했어요.' : '복사하지 못했어요. 브라우저의 복사 권한을 확인해 주세요.'); }

const asks = (v) => !!v?.pages.some((p) => p.list.some((c) => c.c === 'ask'));
const row = (name, note, tag, go, off) => h('button.st-go', { onclick: go, disabled: !!off, title: off || null }, h('b', {}, name), h('span.tag', {}, tag), h('small', {}, off || note));
const kept = (x) => h('div.st-kept', {}, h('b', {}, titleOf(x.id)), h('small', {}, [dayOf(x), x.line && `「${x.line}」`].filter(Boolean).join(' · ')),
  x.faults?.length > 0 && h('small.bad', {}, `오류 ${x.faults.length}건 · ${x.faults[0]}`),
  SHA && x.sha !== SHA && h('small.old', {}, `다른 버전(${x.sha?.slice(0, 8) ?? '모름'})에서 보관했어요. 자료가 바뀌었으면 결과가 다를 수 있어요.`),
  h('div', {}, h('button.btn.soft', { onclick: () => again(x) }, icon('play'), '같은 상태로 열기'), asks(EV.get(base(x.id))) && h('button.btn.soft', { onclick: () => again(x, 'compare') }, '답마다 비교'),
    EV.has(base(x.id)) && h('button.btn.soft', { onclick: () => (EV.get(base(x.id)).own ? openWriter({ id: base(x.id) }) : openItem('이벤트', base(x.id))) }, '글 열기'), h('button.btn.soft', { onclick: () => copy(x) }, '재현 정보 복사'), h('button.btn.soft', { onclick: () => drop(x) }, '지우기')));

/** 이 이벤트를 어디서부터 열지 */
export function startAt(v) {
  const day = v.day?.[0] ?? (ui.week - 1) * 7, week = Math.floor(day / 7) + 1, all = list(), here = all.filter((x) => base(x.id) === v.id), rest = all.filter((x) => !here.includes(x));
  return [
    asks(v) && row('고르기 앞부터', '앞의 글은 넘기고 답을 고르는 곳에서 멈춰요.', '조건을 맞춤', () => play(v.id, 'choice')),
    asks(v) && row('답마다 비교', '같은 상태에서 답마다 대사 · 지표 · 이어짐을 한 표로 봐요.', '조건을 맞춤', () => play(v.id, 'compare')),
    v.own && row('조건 그대로', '조건과 앞의 답을 맞추지 않아요. 안 나오면 까닭을 알려 줘요.', '실제 규칙', () => playReal(v.id)),
    row(`${week}주 월요일부터`, week > 12 ? '데뷔한 뒤로 만들어 둔 상태예요. 능력치는 실제 플레이와 달라요.' : week > 1 ? '앞의 본편만 읽은 상태예요. 일정을 돌리지 않아 능력치는 오르지 않아요.' : '첫날 소개를 마친 상태예요.', '만든 상태', () => openTest(v.id, { mode: 'week', day: (week - 1) * 7 })),
    row('새 게임으로 처음부터', '이벤트까지 직접 플레이해요.', '실제 진행', () => openTest('', {})),
    h('h3', {}, `보관한 상태 ${here.length}`), here.length ? here.map(kept) : h('p.none', {}, 'PC로 연 테스트 화면의 「상태 보관」을 누르면 여기에 남아요.'),
    rest.length > 0 && h('details.st-rest', {}, h('summary', {}, `다른 이벤트에서 보관한 상태 ${rest.length}`), rest.map(kept)),
  ];
}
