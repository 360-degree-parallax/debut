// 대시보드의 「조치 필요」: 검수 결과 · 셈 · 그림 목록 · 사람이 적은 것(dash-notes.json)을 한 목록으로. 같은 원인은 한 줄로 묶는다.
// 한 문제 = { id, g 등급, area, weeks, who, ev, title, where, effect, sure 확인된 원인, guess 추정, fix, hit, metric, src, test, way, ask }
// 사람이 정한 것(맡김 · 끝남 · 나중에 · 의도된 동작)은 이 브라우저에만 남고, 근거가 달라지면 「의도된 동작」이 풀린다.
import { DATA, MEMBERS, NAME, optsOf } from './data.mjs';
import { mine } from './state.mjs';
import { EV, REV } from './model.mjs';
import { entries, entry } from './entries.mjs';
import { cast, weeksOf } from './stats.mjs';
import { findings } from './check-page.mjs';
import { isLive, tally } from './dash-count.mjs';
import { git } from './dash-git.mjs';

const D = DATA.dash, KEY = 'debut.tool.issues';
export const GRADES = { P0: 'P0 긴급', P1: 'P1 수정 필요', P2: 'P2 검토 필요', P3: 'P3 참고' };
export const AREAS = ['원고', '시스템', '밸런스', '에셋', '기획'];
/** 등급마다의 표시. 색만으로 나누지 않는다 */
export const SIGN = { P0: '■', P1: '▲', P2: '●', P3: '○' };
const hash = (t) => { let n = 5381; for (const c of t) n = ((n * 33) ^ c.codePointAt(0)) >>> 0; return n.toString(36); };
const TITLE = (id) => EV.get(id)?.title ?? id, CHECK = 'node tools/event-tool/build.mjs --check';

let sums = { rev: -1 };
export const sum = () => (sums.rev === REV ? sums.v : (sums = { rev: REV, v: tally(entries(), MEMBERS.map((m) => m.id)) }).v);

/** 앞에 붙은 이벤트 이름을 뗀 까닭. 같은 까닭끼리 묶는 열쇠다 */
const reason = (x) => (x.group === 'review' ? x.text.slice(x.text.indexOf(' · ') + 3) : x.text);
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
  for (const x of findings()) { const key = x.group === 'review' ? 'review:' + reason(x) : x.group; (groups.get(key) ?? groups.set(key, []).get(key)).push(x); }
  for (const [key, l] of groups) {
    const ids = [...new Set(l.flatMap((x) => x.ids))], group = l[0].group, base = { ev: ids, ...about(ids), where: ids.slice(0, 3).map((id) => `「${TITLE(id)}」`).join(' · ') + (ids.length > 3 ? ` 외 ${ids.length - 3}개` : ''), hit: `이벤트 ${ids.length}개와 그 앞뒤`, metric: '검수' };
    if (group === 'review') {
      const why = reason(l[0]), [, title, effect, guess, way, fix] = REVIEW.find(([re]) => re.test(why)) ?? [0, (n) => `배치를 확인할 이벤트가 ${n}개예요`, '이벤트를 옮길 때 순서가 어긋날 수 있어요.', '', 'edit', '이벤트의 배치를 확인해요.'];
      put({ ...base, id: 'review-' + hash(why), g: 'P2', area: '시스템', title: title(ids.length), effect, sure: why, guess, way, fix, test: CHECK, ask: ['적힌 이벤트마다 앞뒤 순서를 정하는 자리를 찾는다.', '날짜 값은 확인 없이 바꾸지 않는다.'] });
    } else { const k = KIND[group]; put({ ...base, id: key, g: k.g, area: k.area, title: k.title(l.length), effect: k.effect, sure: l.slice(0, 6).map((x) => (x.ids[0] ? `${TITLE(x.ids[0])}: ` : '') + x.text).join('\n') + (l.length > 6 ? `\n외 ${l.length - 6}건` : ''), fix: k.fix, test: k.test, metric: '검수', ask: ['적힌 이벤트의 조건과 날짜를 확인하고 원인을 고친다.', '승인된 대사는 바꾸지 않는다.'] }); }
  }
  // 분량: 날짜가 정해지는 1~12주만 본다. 그 뒤는 조건에 따라 나와서 비었는지 알 수 없다
  for (let w = 1; w <= 12; w++) if (!t.weeks[w].must) {
    const { n, time } = t.weeks[w];
    put({ id: 'empty-' + w, g: 'P2', area: '원고', weeks: [w], title: `${w === 12 ? '데뷔 평가가 있는 12주' : `${w}주`}에 필수 이벤트가 없어요`, where: `${w}주차 · 이벤트 ${n}개, 모두 조건부`, effect: '조건이 안 맞으면 한 주 동안 읽을 이야기가 없을 수 있어요.', sure: `날짜가 정해진 이벤트 ${n}개 가운데 필수는 0개예요. 예상 읽는 시간은 ${Math.round(time.min / 60)}~${Math.round(time.max / 60)}분이에요.`, guess: '평가 화면처럼 이벤트로 세지 않는 장면이 분량을 채울 수 있어요.', fix: '실제 플레이에서 나오는 것을 재고, 모자라면 이벤트를 옮기거나 새로 써요.', hit: `${w}주 캘린더와 앞뒤 주의 흐름`, metric: '필수 이벤트 수 · 읽는 시간', src: 'game/data/event-days.json', test: '같은 주의 자동 플레이 기록 비교', ask: [`${w}주차 월~일에 실제로 나오는 화면과 이벤트를 자동 플레이로 적는다.`, '의도한 여백인지 빠진 것인지 구분한다.', '원고를 새로 쓰기 전에 안을 먼저 낸다.'] });
  }
  const long = t.runs.filter((r) => r.n > D.notes.long);
  if (long.length) put({ id: 'long', g: 'P2', area: '원고', ...about(long.map((r) => r.id)), ev: long.map((r) => r.id), title: `「${long[0].title}」에서 선택 없이 ${long[0].n.toLocaleString('ko')}자를 읽어요`, where: `${D.notes.long.toLocaleString('ko')}자가 넘는 곳 ${long.length}개`, effect: '오래 읽는 동안 고를 것이 없어요.', sure: long.map((r) => `「${r.title}」 ${r.n.toLocaleString('ko')}자`).join('\n'), fix: '중간에 답을 넣거나 장면을 나눠요. 의도한 길이면 의도된 동작으로 처리해요.', hit: '그 장면의 흐름과 이어 읽기 저장 위치', metric: '연속 읽기', test: 'node tests/tutorial-flow.mjs', ask: ['승인된 문장은 바꾸지 말고 나눌 자리만 제안한다.', '이어 읽기 저장이 그대로 되는지 확인한다.'] });
  // 초안 · 그림
  if (D.drafts) put({ id: 'drafts', g: 'P1', area: '원고', title: `팀원 관계 공통 장면 ${D.drafts}편이 게임에 안 나와요`, where: '팀원 관계 공통 장면 · 성격 6종', effect: '써 둔 팀원 장면을 플레이어가 볼 수 없어요.', sure: `${D.drafts}편이 「초안」이에요. 게임은 초안을 내보내지 않아요.`, fix: '초안을 검수해 승인하고 나오는 때를 정해요.', hit: '팀원 24명의 관계 장면', metric: '작성 → 게임 연결', src: 'game/data/pair-common.json', way: 'data', test: CHECK, ask: ['승인된 것과 초안을 나눈다. 승인 기록이 없으면 초안으로 둔다.', '게임에 잇는 데 필요한 조건과 발생 시점을 제안한다.', '전용 장면은 바꾸지 않는다.'] });
  const told = new Set(D.notes.issues.flatMap((x) => x.ev ?? []).map(TITLE)); // 사람이 따로 적은 이벤트의 그림은 두 번 올리지 않는다
  const art = (state, x) => { const l = (D.cg?.open ?? []).filter((r) => state.includes(r.state) && !told.has(r.name)); if (l.length) put({ id: 'cg-' + state[0], area: '에셋', way: 'cg', who: [...new Set(l.flatMap((r) => r.who))], where: l.slice(0, 3).map((r) => r.name).join(' · ') + (l.length > 3 ? ` 외 ${l.length - 3}장` : ''), sure: l.map((r) => `${r.name}${r.note ? `: ${r.note}` : ''}`).join('\n'), hit: `그림 ${l.length}장`, metric: '에셋', src: '04-scenario/cg_index.py', test: 'python3 04-scenario/cg-page.py --check', ...x(l.length) }); };
  art(['기획 확인'], (n) => ({ g: 'P2', title: `그림 ${n}장은 공개 여부가 안 정해졌어요`, effect: '그림을 만들지 정할 수 없어 원고만 남아 있어요.', fix: '한 장씩 공개 · 보류로 정해요.', ask: ['원고와 공개 조건을 한 표로 정리한다.', '결정 전에는 그림을 만들지 않는다.'] }));
  art(['미연결', '미연동'], (n) => ({ g: 'P3', title: `쓰는 곳을 못 찾은 그림이 ${n}장이에요`, effect: '플레이에는 영향이 없어요.', guess: '이름을 만들어 부르는 그림이면 실제로는 쓰고 있을 수 있어요.', fix: '쓸 장면에 잇거나 보관으로 옮겨요.', ask: ['부르는 곳이 정말 없는지 확인한다.', '지우기 전에 물어본다.'] }));
  art(['파일 누락'], (n) => ({ g: 'P3', title: `그림 파일이 없는 자리가 ${n}곳이에요`, effect: '그림 없이 글만 나와요.', guess: '일부러 뺀 그림일 수 있어요.', fix: '새 그림을 넣거나, 일부러 뺐으면 의도된 동작으로 처리해요.', ask: ['뺀 까닭을 결정 기록에서 확인한다.', '정해지지 않았으면 그대로 둔다.'] }));
  // 밸런스: 자동 플레이로 잰 기록
  for (const [name, first] of D.notes.balance.rows) if (first === 0) put({ id: 'bal-' + hash(name), g: 'P2', area: '밸런스', weeks: [4], way: 'calc', title: `${name}로 하면 첫 월말 평가를 한 번도 못 넘어요`, where: '4주 첫 월말 평가', effect: '이 방식으로 하는 플레이어는 첫 평가에서 떨어질 가능성이 커요.', sure: `${D.notes.balance.at} 자동 플레이에서 ${D.notes.balance.runs}판 가운데 첫 시도 통과가 0판이었어요.`, guess: '그 뒤 규칙이 바뀌어 지금은 다를 수 있어요. 지금 버전은 미측정이에요.', fix: '지금 버전으로 다시 재고, 의도한 난도인지 정해요.', hit: '평가 기준, 업무 보상, 데뷔 시점', metric: '월말 평가 통과율', src: D.notes.balance.src, test: 'tests/grade-sim.ts · 방식마다 12판', ask: ['지금 main에서 같은 방식 · 같은 판 수로 다시 잰다.', '의도한 난도인지 묻고, 수치는 먼저 바꾸지 않는다.'] });
  // 사람이 적은 것. 조건이 풀리면 저절로 빠진다
  for (const { open, ...x } of D.notes.issues) {
    if (open.noAsk && (!EV.has(open.noAsk) || optsOf(EV.get(open.noAsk)).length)) continue;
    if (open.free !== undefined && open.free !== D.free) continue;
    put(x);
  }
  for (const p of git()?.stuck ?? []) put({ id: 'pr-' + p.no, g: 'P2', area: '시스템', way: 'pr', no: p.no, title: `PR #${p.no}이 main과 충돌해요`, where: p.title, effect: '충돌을 풀기 전에는 병합할 수 없어요. 배포된 게임에는 영향이 없어요.', sure: 'GitHub이 지금 상태로는 병합할 수 없다고 알려 줬어요.', fix: 'main을 합쳐 충돌을 풀고 검사를 다시 돌려요.', hit: '이 PR이 고친 파일', metric: 'GitHub', src: '', test: 'PR 검사 전체', ask: ['main의 최신 변경을 지우지 않고 합친다.', '강제 푸시는 하지 않는다.'] });
  const order = ['P0', 'P1', 'P2', 'P3'];
  return out.map((x) => ({ ...x, proof: hash(x.title + x.sure) })).sort((a, b) => order.indexOf(a.g) - order.indexOf(b.g) || (a.weeks[0] ?? 999) - (b.weeks[0] ?? 999));
}
let cache = { rev: -1 };
export function issues() { const at = git()?.at ?? 0; if (cache.rev !== REV || cache.at !== at) cache = { rev: REV, at, list: make() }; return cache.list; }

// ── 처리 기록 { [id]: { step: 'sent' · 'done', state: 'later' · 'ok', why, proof, title, at } }
const stored = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
let log = stored();
addEventListener('storage', (ev) => { if (ev.key === KEY) log = stored(); });
export function mark(x, more) { log[x.id] = { ...log[x.id], title: x.title, proof: x.proof, at: Date.now(), ...more }; try { localStorage.setItem(KEY, JSON.stringify(log)); return true; } catch { return false; } }
export const logOf = (id) => log[id] ?? {};
/** 새로 발견 · 맡긴 것 · 나중에 · 의도된 동작 */
export function stageOf(x) {
  const r = logOf(x.id);
  if (r.state === 'ok' && r.proof === x.proof) return 'ok';
  if (r.state === 'later') return 'later';
  return r.step ? 'sent' : 'new';
}
const clean = () => !Object.values(mine).some((b) => Object.keys(b).length);
/** 맡긴 뒤 목록에서 사라진 것. 내 변경 때문에 사라졌으면 아직 게임에는 없다. live = 이 화면을 만든 버전이 배포됐는가 */
export function solved(live) {
  const now = new Set(issues().map((x) => x.id));
  return Object.entries(log).filter(([id, r]) => r.step && !now.has(id) && !(id.startsWith('pr-') && !git())).map(([id, r]) => ({ id, title: r.title, note: !clean() ? '내 변경에서 사라졌어요. 게임에는 아직 없어요.' : live ? '재검사 통과 · 게임 반영' : '재검사 통과 · 배포 확인 전' }));
}
/** 작업자에게 주는 지시문(Markdown) */
export function brief(x) {
  const ask = [...x.ask, `영향받는 항목을 함께 적는다: ${x.hit}`, '고친 버전에서 같은 조건으로 다시 검사한다.'];
  return [`# [DEBUT 수정 요청] ${x.title}`, '', `- 등급: ${GRADES[x.g]}`, `- 분야: ${x.area}`, `- 대상: ${x.where}`, `- 기준 버전: ${D.sha ? 'main ' + D.sha.slice(0, 8) : '확인 안 됨'}${clean() ? '' : ' + 이 브라우저에서 고친 것(아직 올리지 않음)'}`, '',
    '## 확인된 사실', x.sure, ...(x.guess ? ['', '## 확인되지 않은 것 (조사 과제)', x.guess] : []), '', '## 플레이어에게 미치는 영향', x.effect, '', '## 고치는 방향', x.fix, '', '## 요청', ...ask.map((a, i) => `${i + 1}. ${a}`), '',
    '## 근거', ...(x.src ? [`- 원본: ${x.src}`] : []), ...(x.ev.length ? [`- 이벤트: ${x.ev.slice(0, 12).map((id) => `${id} 「${TITLE(id)}」`).join(', ')}${x.ev.length > 12 ? ` 외 ${x.ev.length - 12}개` : ''}`] : []), ...(x.who.length ? [`- 멤버: ${x.who.map((id) => NAME[id]).join(', ')}`] : []), `- 다시 검사: ${x.test}`, '', '승인된 원고와 관계없는 수치는 바꾸지 않는다.', ''].join('\n');
}
