// 대시보드의 「조치 필요」: 검수 결과 · 셈 · 그림 목록 · 사람이 적은 것(dash-notes.json)을 한 목록으로. 같은 원인은 한 줄로 묶는다.
// 한 문제 = 고칠 일 하나 = { id, no 작업 번호, g 등급, area, weeks, who, ev 영향받는 이벤트 모두, title, where, effect, want 기대 동작, sure 확인된 원인, guess 추정, fix, hit, metric, src, test, way, ask, judge 내가 정할 일, job 할 일의 갈래(JOBS), count 한 건으로 묶은 대상 { all, left }, old 이전 버전에서 잰 결과 { at, sha, cmd }, tie }
// tie: 'cause' = 원인이 하나로 확인됨, 'look' = 같은 증상끼리 모음(원인은 다를 수 있음).
// 사람이 적은 것(담당 · 보고 · 커밋 · 나중에 · 의도된 동작)은 이 브라우저에만 남고, 근거가 달라지면 「의도된 동작」이 풀린다.
import { DATA, MEMBERS, NAME, optsOf } from './data.mjs';
import { mine } from './state.mjs';
import { EV, REV } from './model.mjs';
import { entries, entry } from './entries.mjs';
import { cast, weeksOf } from './stats.mjs';
import { findings } from './check-page.mjs';
import { isLive, tally } from './dash-count.mjs';
import { git, jobState } from './dash-git.mjs';
import { getLocal, onLocal, putLocal } from './kept.mjs';
import { hash, UNITS } from './units.mjs';
import { okOf, version } from './review.mjs';

const D = DATA.dash;
export const GRADES = { P0: 'P0 긴급', P1: 'P1 수정 필요', P2: 'P2 검토 필요', P3: 'P3 참고' };
export const AREAS = ['원고', '시스템', '밸런스', '에셋', '기획'];
/** 등급마다의 표시. 색만으로 나누지 않는다 */
export const SIGN = { P0: '■', P1: '▲', P2: '●', P3: '○' };
const TITLE = (id) => EV.get(id)?.title ?? id, CHECK = 'node tools/event-tool/build.mjs --check', LIFE = 'node tools/event-tool/play108/run.mjs --out <폴더>';

let sums = { rev: -1 };
export const sum = () => (sums.rev === REV ? sums.v : (sums = { rev: REV, v: tally(entries(), MEMBERS.map((m) => m.id)) }).v);

/** 같은 까닭끼리 묶는 열쇠: 앞에 붙은 이벤트 이름과 글 속의 이름 · 숫자를 뗀다 */
const reason = (x) => (x.group === 'review' ? x.text.slice(x.text.indexOf(' · ') + 3) : x.group === 'note' ? '조건 기준' : x.group === 'clash' ? x.kind ?? '' : x.text.replace(/[「“"][^」”"]*[」”"]/g, '「」').replace(/\d+/g, 'n'));
const KIND = {
  error: { g: 'P0', area: '시스템', title: (n) => `저장할 수 없는 오류가 ${n}건이에요`, effect: '고치기 전에는 이벤트맵에서 게임으로 올릴 수 없어요.', fix: '아래 이벤트에서 표시된 칸을 고쳐요.', test: 'node tools/event-apply.mjs --check' },
  link: { g: 'P1', area: '시스템', title: (n) => `끊기거나 서로 기다리는 연결이 ${n}건이에요`, effect: '이어질 이벤트가 나오지 않거나 되풀이될 수 있어요.', fix: '플로우에서 이어질 이벤트를 다시 골라요.', test: CHECK },
  clash: { g: 'P2', area: '원고', title: (n) => `같은 때에 겹치는 이벤트가 ${n}건이에요`, effect: '한 이벤트가 밀리거나 앞뒤 순서가 어긋날 수 있어요.', fix: '캘린더에서 날이나 시간대를 옮겨요.', test: CHECK },
  note: { g: 'P3', area: '밸런스', title: (n) => `조건 기준이 바뀐 이벤트가 ${n}개예요`, effect: '이벤트가 나오는 주가 달라질 수 있어요.', fix: '새 기준이 맞는지 보고, 아니면 조건을 고쳐요.', test: CHECK },
};
/** 검토 목록의 까닭 → 제목 */
const REVIEW = [[/^앞 이벤트를 확인할 수 없어요/, (n) => `앞 이벤트를 확인할 수 없는 이벤트가 ${n}개예요`, '날을 옮기면 앞뒤 순서가 어긋날 수 있어요. 지금 플레이가 막히지는 않아요.', '게임 코드가 직접 부르는 장면일 수 있어요.', 'code', '부르는 자리를 코드에서 찾아 앞 이벤트를 적어요.'],
  [/^앞 장면은 옮길 수 있는데/, (n) => `앞 장면과 따로 움직이는 LINK · 메일이 ${n}개예요`, '앞 장면의 날만 옮기면 이야기보다 연락이 먼저 올 수 있어요.', '', 'edit', '앞 장면과 함께 옮기거나 앞 이벤트에 이어요.']];

function make() {
  const out = [], t = sum(), put = (x) => out.push({ weeks: [], who: [], ev: [], guess: '', way: 'edit', src: '', hit: '', ask: [], ...x });
  const about = (ids) => { const es = ids.map(entry).filter(Boolean); return { weeks: [...new Set(es.flatMap(weeksOf))], who: [...new Set(es.flatMap((e) => cast(e.v).named))], src: es[0]?.v.src ? String(es[0].v.src).split(' ')[0] : '' }; };
  // 검수 결과
  const groups = new Map();
  for (const x of findings()) { const key = x.group + ':' + reason(x); (groups.get(key) ?? groups.set(key, []).get(key)).push(x); }
  for (const [key, l] of groups) {
    const ids = [...new Set(l.flatMap((x) => x.ids))], group = l[0].group, base = { ev: ids, ...about(ids), where: ids.slice(0, 3).map((id) => `「${TITLE(id)}」`).join(' · ') + (ids.length > 3 ? ` 외 ${ids.length - 3}개` : ''), hit: `이벤트 ${ids.length}개와 그 앞뒤`, metric: '검수' };
    if (group === 'review') {
      const why = reason(l[0]), [, title, effect, guess, way, fix] = REVIEW.find(([re]) => re.test(why)) ?? [0, (n) => `배치를 확인할 이벤트가 ${n}개예요`, '이벤트를 옮길 때 순서가 어긋날 수 있어요.', '', 'edit', '이벤트의 배치를 확인해요.'];
      put({ ...base, id: 'review-' + hash(why), g: 'P2', area: '시스템', tie: 'look', want: '앞뒤 순서를 이벤트맵이 알 수 있어요.', title: title(ids.length), effect, sure: why, guess, way, fix, test: CHECK, ask: ['적힌 이벤트마다 앞뒤 순서를 정하는 자리를 찾는다.', '날짜 값은 확인 없이 바꾸지 않는다.'] });
    } else { const k = KIND[group]; put({ ...base, id: group + '-' + hash(key), g: k.g, area: k.area, tie: 'look', want: '검수에 나오지 않아요.', title: k.title(l.length), effect: k.effect, sure: l.slice(0, 6).map((x) => (x.ids[0] ? `${TITLE(x.ids[0])}: ` : '') + x.text).join('\n') + (l.length > 6 ? `\n외 ${l.length - 6}건` : ''), fix: k.fix, test: k.test, metric: '검수', ask: ['적힌 이벤트의 조건과 날짜를 확인하고 원인을 고친다.', '승인된 대사는 바꾸지 않는다.'] }); }
  }
  // 분량: 날짜가 정해지는 1~12주만 본다. 그 뒤는 조건에 따라 나와서 비었는지 알 수 없다
  for (let w = 1; w <= 12; w++) if (!t.weeks[w].must) {
    const { n, time } = t.weeks[w];
    put({ id: 'empty-' + w, judge: true, want: '그 주에 꼭 읽을 이야기가 있거나, 비운 까닭이 적혀 있어요.', g: 'P2', area: '원고', weeks: [w], title: `${w === 12 ? '데뷔 평가가 있는 12주' : `${w}주`}에 필수 이벤트가 없어요`, where: `${w}주차 · 이벤트 ${n}개, 모두 조건부`, effect: '조건이 안 맞으면 한 주 동안 읽을 이야기가 없을 수 있어요.', sure: `날짜가 정해진 이벤트 ${n}개 가운데 필수는 0개예요. 예상 읽는 시간은 ${Math.round(time.min / 60)}~${Math.round(time.max / 60)}분이에요.`, guess: '평가 화면처럼 이벤트로 세지 않는 장면이 분량을 채울 수 있어요.', fix: '실제 플레이에서 나오는 것을 재고, 모자라면 이벤트를 옮기거나 새로 써요.', hit: `${w}주 캘린더와 앞뒤 주의 흐름`, metric: '필수 이벤트 수 · 읽는 시간', src: 'game/data/event-days.json', test: '같은 주의 자동 플레이 기록 비교', ask: [`${w}주차 월~일에 실제로 나오는 화면과 이벤트를 자동 플레이로 적는다.`, '의도한 여백인지 빠진 것인지 구분한다.', '원고를 새로 쓰기 전에 안을 먼저 낸다.'] });
  }
  const long = t.runs.filter((r) => r.n > D.notes.long);
  if (long.length) put({ id: 'long', judge: true, tie: 'look', want: `선택 없이 이어지는 글이 ${D.notes.long.toLocaleString('ko')}자를 넘지 않아요.`, g: 'P2', area: '원고', ...about(long.map((r) => r.id)), ev: long.map((r) => r.id), title: `「${long[0].title}」에서 선택 없이 ${long[0].n.toLocaleString('ko')}자를 읽어요`, where: `${D.notes.long.toLocaleString('ko')}자가 넘는 곳 ${long.length}개`, effect: '오래 읽는 동안 고를 것이 없어요.', sure: long.map((r) => `「${r.title}」 ${r.n.toLocaleString('ko')}자`).join('\n'), fix: '중간에 답을 넣거나 장면을 나눠요. 의도한 길이면 의도된 동작으로 처리해요.', hit: '그 장면의 흐름과 이어 읽기 저장 위치', metric: '연속 읽기', test: 'node tests/tutorial-flow.mjs', ask: ['승인된 문장은 바꾸지 말고 나눌 자리만 제안한다.', '이어 읽기 저장이 그대로 되는지 확인한다.'] });
  // 초안 · 그림
  if (D.drafts) put({ id: 'drafts', job: 'text', count: { all: D.pairs, left: D.drafts }, tie: 'cause', want: '장면마다 승인하거나 고칠 곳이 적혀 있어요.', g: 'P2', area: '원고', title: `팀원 관계 원고 · ${D.pairs}편 가운데 ${D.drafts}편 검수 남음`, where: '팀원 관계 공통 장면 · 성격 6종', effect: '승인하기 전에는 게임에 나오지 않아요. 지금 플레이에는 영향이 없어요.', sure: `${D.drafts}편이 「초안」이에요. 게임은 초안을 내보내지 않아요.`, fix: '초안을 읽고 승인하거나 고칠 곳을 적어요.', hit: '팀원 24명의 관계 장면', metric: '원고 검수', src: 'game/data/pair-common.json', way: 'data', test: CHECK, ask: ['승인된 것과 초안을 나눈다. 승인 기록이 없으면 초안으로 둔다.', '반말 · 해요체를 둘 다 읽고 말하는 순서 · 이름 · 조사를 본다.', '전용 장면은 바꾸지 않는다.'] });
  const told = new Set(D.notes.issues.flatMap((x) => x.ev ?? []).map(TITLE)); // 사람이 따로 적은 이벤트의 그림은 두 번 올리지 않는다
  const art = (state, x) => { const l = (D.cg?.open ?? []).filter((r) => state.includes(r.state) && !told.has(r.name)); if (l.length) put({ id: 'cg-' + state[0], area: '에셋', way: 'cg', tie: 'look', want: '쓰는 그림은 장면에 이어지고, 안 쓰는 그림은 보관으로 옮겨져 있어요.', judge: state[0] === '기획 확인', who: [...new Set(l.flatMap((r) => r.who))], where: l.slice(0, 3).map((r) => r.name).join(' · ') + (l.length > 3 ? ` 외 ${l.length - 3}장` : ''), sure: l.map((r) => `${r.name}${r.note ? `: ${r.note}` : ''}`).join('\n'), hit: `그림 ${l.length}장`, metric: '에셋', src: '04-scenario/cg_index.py', test: 'python3 04-scenario/cg-page.py --check', ...x(l.length) }); };
  art(['기획 확인'], (n) => ({ g: 'P2', title: `그림 ${n}장은 공개 여부가 안 정해졌어요`, effect: '그림을 만들지 정할 수 없어 원고만 남아 있어요.', fix: '한 장씩 공개 · 보류로 정해요.', ask: ['원고와 공개 조건을 한 표로 정리한다.', '결정 전에는 그림을 만들지 않는다.'] }));
  art(['미연결', '미연동'], (n) => ({ g: 'P3', title: `쓰는 곳을 못 찾은 그림이 ${n}장이에요`, effect: '플레이에는 영향이 없어요.', guess: '이름을 만들어 부르는 그림이면 실제로는 쓰고 있을 수 있어요.', fix: '쓸 장면에 잇거나 보관으로 옮겨요.', ask: ['부르는 곳이 정말 없는지 확인한다.', '지우기 전에 물어본다.'] }));
  art(['파일 누락'], (n) => ({ job: 'make', g: 'P3', title: `그림 파일이 없는 자리가 ${n}곳이에요`, effect: '그림 없이 글만 나와요.', guess: '일부러 뺀 그림일 수 있어요.', fix: '새 그림을 넣거나, 일부러 뺐으면 의도된 동작으로 처리해요.', ask: ['뺀 까닭을 결정 기록에서 확인한다.', '정해지지 않았으면 그대로 둔다.'] }));
  // 밸런스: 자동 플레이로 잰 기록
  const B = D.notes.balance, old = B.fresh ? null : { at: B.at, sha: B.sha, cmd: B.cmd };
  for (const [name, first] of B.rows) if (first === 0) put({ id: 'bal-' + hash(name), judge: true, old, want: '의도한 난도라면 그렇게 적혀 있고, 아니면 첫 평가를 넘는 판이 있어요.', g: 'P2', area: '밸런스', weeks: [4], way: 'calc', title: `${name}로 하면 첫 월말 평가를 한 번도 못 넘어요`, where: '4주 첫 월말 평가', effect: '이 방식으로 하는 플레이어는 첫 평가에서 떨어질 가능성이 커요.', sure: `${B.at} 자동 플레이에서 ${B.runs}판 가운데 첫 시도 통과가 0판이었어요.`, guess: old ? '그 뒤 규칙이 바뀌어 지금은 다를 수 있어요. 지금 버전은 미측정이에요.' : '', fix: old ? '지금 버전으로 다시 재고, 의도한 난도인지 정해요.' : '의도한 난도인지 정해요.', hit: '평가 기준, 업무 보상, 데뷔 시점', metric: '월말 평가 통과율', src: B.src, test: B.cmd, ask: ['의도한 난도인지 묻고, 수치는 먼저 바꾸지 않는다.'] });
  if (D.life?.fresh === false) put({ id: 'life-old', old: { at: D.life.v.at.slice(0, 10), sha: D.life.v.sha, cmd: LIFE }, tie: 'cause', want: '지금 버전으로 잰 기록이에요.', g: 'P3', area: '밸런스', title: `${D.life.v.runs}판 자동 플레이 기록이 이전 버전이에요`, where: '생활 콘텐츠', effect: '「생활 콘텐츠」의 수가 지금 게임과 다를 수 있어요.', sure: `${D.life.v.sha.slice(0, 8)}에서 잰 뒤 게임 코드나 자료가 바뀌었어요.`, fix: '지금 버전으로 다시 재요.', hit: '생활 콘텐츠의 모든 수', metric: '108주 자동 플레이', src: 'game/tools/event-tool/dash-108.json', way: 'code', test: LIFE, ask: ['같은 시드로 다시 잰다.', '앞뒤가 달라진 까닭을 적는다.'] });
  // 사람이 적은 것. 조건이 풀리면 저절로 빠진다
  for (const { open, ...x } of D.notes.issues) {
    if (open.noAsk && (!EV.has(open.noAsk) || optsOf(EV.get(open.noAsk)).length)) continue;
    put(x);
  }
  for (const p of git()?.stuck ?? []) put({ id: 'pr-' + p.no, tie: 'cause', want: 'GitHub이 병합할 수 있다고 표시해요.', g: 'P2', area: '시스템', way: 'pr', no: p.no, title: `PR #${p.no}이 main과 충돌해요`, where: p.title, effect: '충돌을 풀기 전에는 병합할 수 없어요. 배포된 게임에는 영향이 없어요.', sure: 'GitHub이 지금 상태로는 병합할 수 없다고 알려 줬어요.', fix: 'main을 합쳐 충돌을 풀고 검사를 다시 돌려요.', hit: '이 PR이 고친 파일', metric: 'GitHub', src: '', test: 'PR 검사 전체', ask: ['main의 최신 변경을 지우지 않고 합친다.', '강제 푸시는 하지 않는다.'] });
  // 검수 화면에서 적은 수정 요청. 그 단위를 다시 승인하면 끝난 것이다
  for (const [id, r] of Object.entries(log)) if (r.made && !((okOf(r.made.ev, r.made.unit)?.[1] ?? 0) > r.made.at)) {
    const { ev, unit, text } = r.made;
    put({ id, g: 'P2', area: unit === 'fx' || unit === 'cond' ? '밸런스' : unit === 'art' ? '에셋' : '원고', ev: [ev], ...about([ev]), tie: 'cause', title: `「${TITLE(ev)}」 ${UNITS[unit]} 수정 요청`, where: text, effect: '검수에서 고치기로 한 내용이에요.', want: text, sure: text, fix: text, hit: `이 이벤트의 ${UNITS[unit]}`, metric: '원고 검수', test: '이벤트맵 검수에서 다시 읽고 승인', ask: ['적힌 단위만 고치고 나머지 승인 원고는 그대로 둔다.'] });
  }
  const order = ['P0', 'P1', 'P2', 'P3'];
  return out.map((x) => ({ ...x, no: numberOf(x), proof: hash(x.title + x.sure) })).sort((a, b) => order.indexOf(a.g) - order.indexOf(b.g) || (a.weeks[0] ?? 999) - (b.weeks[0] ?? 999));
}
/** 작업 번호. 문제의 이름에서 바로 나와서, 다시 세거나 다른 사람이 열어도 같다 */
const HEAD = { 원고: 'TXT', 밸런스: 'BAL', 에셋: 'AST', 시스템: 'SYS', 기획: 'SYS' };
const numberOf = (x) => (/^(error|link|clash|note|review)-/.test(x.id) ? 'EVT' : HEAD[x.area]) + '-' + hash(x.id).padStart(6, '0').slice(-6);

// ── 작업 기록 { [id]: { no, title, g, where, ev 맡길 때의 이벤트, proof, sent, who, start, report, fix: { text, at }, state: 'later' · 'ok', why, passed: { sha, at, live }, seen, again, hist: [[때, 무엇]], made } }
/** 앞 판의 기록(step: 'sent' · 'done')도 읽는다 */
const readLog = () => Object.fromEntries(Object.entries(getLocal('issues') ?? {}).map(([id, { step, ...r }]) => [id, step ? { ...r, sent: r.sent ?? r.at, ...(step === 'done' ? { report: r.report ?? r.at } : {}) } : r]));
let log = readLog(), n = 0;
const reread = () => { log = readLog(); n++; };
onLocal('issues', reread);
export const reload = reread;
let cache = { key: '' };
export function issues() { const key = [REV, git()?.at ?? 0, n, version()].join(); if (cache.key !== key) { cache = { key, list: [] }; cache.list = make(); } return cache.list; }
export const logOf = (id) => log[id] ?? {};
const whole = (id) => ({ no: issues().find((x) => x.id === id)?.no, ...log[id] });
/** what이 있으면 이력에 한 줄 */
export function mark(x, more, what) {
  const was = log[x.id];
  log[x.id] = { ...was, no: x.no ?? was?.no, title: x.title, g: x.g, where: x.where, proof: x.proof ?? was?.proof, ev: was?.ev ?? x.ev, at: Date.now(), ...more };
  if (what) log[x.id].hist = [...(was?.hist ?? []), [Date.now(), what]].slice(-30);
  n++;
  if (putLocal('issues', log)) return true;
  if (was) log[x.id] = was; else delete log[x.id];
  return false;
}
/** 검수에서 적은 수정 요청을 작업으로 */
export function request(ev, unit, text) { const at = Date.now(); return mark({ id: `ask-${ev}-${unit}-${at.toString(36)}`, title: `「${TITLE(ev)}」 ${UNITS[unit]} 수정 요청`, g: 'P2', where: text, ev: [ev] }, { made: { ev, unit, text, at } }, '수정 요청을 적음'); }
const clean = () => !Object.values(mine).some((b) => Object.keys(b).length);
/** 그 문제를 이 버전에서 다시 셀 수 있었나. 자료를 못 읽어서 안 나온 것을 해결로 적지 않는다 */
const counted = (id) => (id.startsWith('cg-') ? !!D.cg : id === 'drafts' ? D.drafts !== null : id.startsWith('pr-') ? !!git() : true);
/** 이 작업의 커밋: 작업 번호를 적은 PR · 커밋이 먼저, 없으면 사람이 적은 것. 재발했으면 그 뒤의 것만 */
export function proofOf(r) {
  const all = (git()?.refs?.[r.no] ?? []).filter((x) => !r.again || Date.parse(x.at) > r.again);
  const done = all.filter((x) => x.kind !== 'open').sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0];
  return { open: all.find((x) => x.kind === 'open'), commit: done ?? (r.fix ? { text: r.fix.text, at: new Date(r.fix.at).toISOString(), hand: true } : null) };
}
export const STEPS = ['발견', '전달 준비', '작업 중', '수정 완료', '검증 중', '검증 완료', '반영 완료'];
/** 지금 단계. 앞의 근거가 뒤 단계를 대신하지 않는다: 복사 · 보고 · 커밋 · 재검사 · 배포를 따로 본다 */
export function stepOf(id) {
  const r = whole(id), here = issues().some((x) => x.id === id);
  if (!here && r.passed) return r.passed.live ? '반영 완료' : '검증 완료';
  const { open, commit } = proofOf(r);
  if (commit) return commit.sha && Date.parse(commit.at) > Date.parse(D.at) && jobState('game-check.yml', commit).state === 'run' ? '검증 중' : '수정 완료';
  if (open || r.start) return '작업 중';
  if (r.sent) return '전달 준비';
  return r.again ? '재발' : '발견';
}
/** 맡겼던 것이 이 버전에서 사라졌으면 통과를 적고, 통과했던 것이 다시 나오면 재발로 되돌린다. 내 변경이 있으면 판단하지 않는다 */
export function settle() {
  if (!clean()) return;
  const now = new Map(issues().map((x) => [x.id, x])), live = jobState('pages.yml', D).state === 'ok';
  let turned = false;
  for (const [id, r] of Object.entries(log)) {
    const x = now.get(id), add = (what) => [...(r.hist ?? []), [Date.now(), what]].slice(-30);
    if (!x && counted(id) && (r.sent || r.start || r.fix || r.report || r.made || r.passed)) {
      if (!r.passed) { log[id] = { ...r, passed: { sha: D.sha, at: D.at, live }, hist: add('재검사 통과') }; turned = true; }
      else if (live && !r.passed.live) { log[id] = { ...r, passed: { ...r.passed, live }, hist: add('배포 확인') }; turned = true; }
    } else if (x && r.passed && Date.parse(D.at) >= Date.parse(r.passed.at)) {
      const { passed, sent, start, report, fix, seen, state, ...rest } = r;
      log[id] = { ...rest, state: '', again: Date.now(), hist: add('재발') }; turned = true;
    }
  }
  if (turned) { n++; putLocal('issues', log); }
}
/** 무엇을 할 차례인가. 심각도(P0~P3)와는 따로 센다: 급해도 정해야 하는 일이면 「기획 결정」이다 */
export const JOBS = { fix: '긴급 수정', decide: '기획 결정', text: '원고 검수', make: '신규 제작', again: '재검증' };
export function jobOf(x) {
  const step = stepOf(x.id);
  return step === '재발' ? 'fix' : x.old || step === '수정 완료' || step === '검증 중' ? 'again' : x.job ?? (x.judge ? 'decide' : 'fix');
}
/** 새로 발견 · 진행 · 나중에 · 의도된 동작 */
export function stageOf(x) {
  const r = logOf(x.id);
  if (r.state === 'ok' && r.proof === x.proof) return 'ok';
  if ((r.state ?? x.state) === 'later') return 'later'; // 자료에 보류로 적힌 것도. 「다시 열기」를 누르면 r.state가 ''라 풀린다
  return ['발견', '재발'].includes(stepOf(x.id)) ? 'new' : 'sent';
}
/** 재검사를 통과한 작업. 내 변경 때문에 사라진 것은 mine */
export function solved() {
  const now = new Set(issues().map((x) => x.id));
  return Object.entries(log).filter(([id, r]) => !now.has(id) && (r.passed || (!clean() && counted(id) && (r.sent || r.start || r.fix)))).map(([id, r]) => ({ id, ...r, mine: !r.passed }));
}
/** 맡길 때보다 줄었으면 { was, left } */
export function shrunk(x) { const was = logOf(x.id).ev; if (!was?.length || !x.ev.length) return null; const left = was.filter((id) => x.ev.includes(id)).length; return left < was.length ? { was: was.length, left } : null; }
/** 작업자에게 주는 지시문(Markdown) */
export function brief(x) {
  const ask = [...x.ask, `영향받는 항목을 함께 적는다: ${x.hit}`, '고친 버전에서 같은 조건으로 다시 검사한다.', `커밋 글과 PR 설명에 작업 번호 ${x.no}를 적는다.`];
  return [`# [DEBUT 수정 요청] ${x.no} ${x.title}`, '', `- 작업 번호: ${x.no}`, `- 심각도: ${GRADES[x.g]}`, `- 분야: ${x.area}`, `- 대상: ${x.where}`, `- 대상 버전: ${D.sha ? 'main ' + D.sha.slice(0, 8) : '확인 안 됨'}${clean() ? '' : ' + 이 브라우저에서 고친 것(아직 올리지 않음)'}`, '',
    '## 재현 조건', x.weeks.length && x.weeks.length < 6 ? `${x.weeks.join(' · ')}주 · 이벤트맵 대시보드에서 「${x.title}」을 열어 확인한다.` : `이벤트맵 대시보드에서 「${x.title}」을 열어 확인한다.`, '', '## 실제 결과', x.sure, '', '## 기대 동작', x.want ?? x.fix, '',
    '## 원인', x.tie === 'look' ? '- 확인됨: 같은 증상으로 모은 것이다. 원인이 하나라는 뜻은 아니다.' : '- 확인됨: 위 실제 결과', `- 추정: ${x.guess || '없음'}`, '', '## 플레이어에게 미치는 영향', x.effect, '', '## 고치는 방향', x.fix, '', '## 요청', ...ask.map((a, i) => `${i + 1}. ${a}`), '',
    '## 고치면 안 되는 것', '- 승인된 원고와 이 문제와 관계없는 수치 · 이벤트', '- 기존 저장의 호환', '', '## 완료 조건', `- 이벤트맵에서 ${x.no}가 목록에서 사라진다.`, `- 다시 검사: ${x.test}`, '',
    '## 근거', ...(x.src ? [`- 원본 위치: ${x.src}`] : []), ...(x.ev.length ? [`- 이벤트 ${x.ev.length}개: ${x.ev.slice(0, 60).map((id) => `${id} 「${TITLE(id)}」`).join(', ')}${x.ev.length > 60 ? ` 외 ${x.ev.length - 60}개` : ''}`] : []), ...(x.who.length ? [`- 멤버: ${x.who.map((id) => NAME[id]).join(', ')}`] : []), ''].join('\n');
}
