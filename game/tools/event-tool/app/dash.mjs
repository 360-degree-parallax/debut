// 대시보드: 제작 · 문제 · 검사를 한 화면에서. 셈은 dash-count · dash-issues, GitHub은 dash-git. 숫자를 누르면 그 자료로 가고, 뒤로 오면 보던 거르기와 자리가 그대로다.
import { $, comma, h, iconBtn, toast } from './dom.mjs';
import { DATA, MEMBERS, NAME } from './data.mjs';
import { setWeek, ui } from './state.mjs';
import { EV } from './model.mjs';
import { setView } from './views.mjs';
import { paint, repaint, show } from './frame.mjs';
import { openItem } from './database.mjs';
import { changes, copyText } from './changes.mjs';
import { EMPTY_LF } from './list-data.mjs';
import { findings } from './check-page.mjs';
import { REPO } from './github.mjs';
import { KINDS, WEEKS, kindOf, span, subs } from './dash-count.mjs';
import { entries, entry } from './entries.mjs';
import { AREAS, GRADES, JOBS, SIGN, STEPS, brief, issues, jobOf, logOf, mark, proofOf, settle, shrunk, solved, stageOf, stepOf, sum } from './dash-issues.mjs';
import { NUMS, ackAll, ackEvent, ackIssue, changed, nums, since } from './since.mjs';
import { reviews } from './review.mjs';
import { UNITS } from './units.mjs';
import { lifePage, lifePane } from './life.mjs';
import { auditPage } from './dash-audit.mjs';
import { deployed, git, gitFailed, jobState, readGit } from './dash-git.mjs';

const D = DATA.dash, FREE = D.free === null ? null : Math.floor(D.free / 7) + 1;
const FIRST = { tab: 'today', only: true, more: 12, road: 'made', g: '', job: '', area: '', who: '', wk: '', all: false, stage: 'new', id: null, week: null, picks: [], text: false, ask: '', why: '' };
/** 주소(#v=dash)로 바로 들어오거나 옛 기록을 되돌리면 몇 칸만 있을 수 있다. 빈 칸은 처음 값으로 채운다 */
const st = () => { ui.dash ??= {}; for (const k in FIRST) ui.dash[k] ??= FIRST[k]; return ui.dash; };
const set = (more) => { Object.assign(st(), more); paint(); };
const na = (t = '미측정', why) => h('span.ds-na', { title: why }, t);
const kst = (t) => { const d = new Date(Date.parse(t) + 32400000), z = (n) => String(n).padStart(2, '0'); return Number.isNaN(+d) ? '' : `${z(d.getUTCMonth() + 1)}-${z(d.getUTCDate())} ${z(d.getUTCHours())}:${z(d.getUTCMinutes())}`; };
const short = (sha) => sha?.slice(0, 8) ?? '확인 안 됨';
const out = (url, cls, ...kids) => h('a' + cls, { href: url, target: '_blank', rel: 'noopener' }, ...kids);
const pct = (n, max) => `width:${max ? Math.max(n ? 1 : 0, (n / max) * 100) : 0}%`;
const mins = ({ min, max }) => { const a = Math.round(min / 60), b = Math.round(max / 60); return a === b ? `${b}분` : `${a}~${b}분`; };
const toList = (f, more = {}) => { Object.assign(ui.f, { how: '', place: '', ch: '', who: '', week: '', edit: false }, f); Object.assign(ui, { lf: { ...EMPTY_LF, ...more }, lmode: 'table', q: '', sel: null, item: null, peek: null }); ui.scroll.list = 0; setView('list'); };
const toCheck = (tab = '') => { ui.check = tab; ui.rv = null; ui.scroll.check = 0; show('검수'); };

// ── 거르기: 「조치 필요」와 로드맵에만 건다
const RANGES = () => [['', '전체 기간'], ...(FREE ? [['free', `무료 1~${FREE}주`, 1, FREE], ['paid', `유료 ${FREE + 1}~${WEEKS}주`, FREE + 1, WEEKS]] : []), ['m1', '1~4주', 1, 4], ['pre', '데뷔 전 1~12주', 1, 12], ['act', '데뷔 뒤 13~108주', 13, WEEKS]];
const inRange = (w) => { const r = RANGES().find((x) => x[0] === st().wk); return !r?.[2] || (w >= r[2] && w <= r[3]); };
const fits = (x) => { const s = st(); return (!s.g || x.g === s.g) && (!s.job || jobOf(x) === s.job) && (!s.area || x.area === s.area) && (!s.who || x.who.includes(s.who)) && (!s.wk || x.weeks.some(inRange)); };
const open = () => issues().filter((x) => fits(x) && ['new', 'sent'].includes(stageOf(x)));
function filters() {
  const s = st(), sel = (key, label, opts) => h('select', { 'aria-label': label, onchange: (ev) => set({ [key]: ev.target.value }) }, opts.map(([v, t]) => h('option', { value: v, selected: s[key] === v }, t)));
  const on = s.wk || s.who || s.area || s.g || s.job, mine = changes().length;
  return h('div.ds-filters', {}, h('div.ds-seg.ds-tabs', { role: 'group', 'aria-label': '대시보드 보기' }, [['today', '오늘 확인'], ['all', '전체 현황'], ['life', '생활 콘텐츠'], ['audit', '대조']].map(([k, t]) => h('button' + (s.tab === k && !s.all ? '.on' : ''), { 'aria-pressed': String(s.tab === k && !s.all), onclick: () => { ui.scroll.dash = 0; set({ tab: k, all: false, id: null, week: null }); } }, t))),
    ...((s.tab === 'life' || s.tab === 'audit') && !s.all ? [] : [sel('wk', '기간', RANGES()), sel('who', '멤버', [['', '모든 멤버'], ...MEMBERS.map((m) => [m.id, m.name])]), sel('area', '분야', [['', '모든 분야'], ...AREAS.map((a) => [a, a])]), sel('job', '할 일', [['', '모든 할 일'], ...Object.entries(JOBS).map(([k, t]) => [k, k === 'fix' ? '수정' : t])]), sel('g', '심각도', [['', '모든 심각도'], ...Object.entries(GRADES)]),
    on && h('button.btn.soft', { onclick: () => set({ wk: '', who: '', area: '', g: '', job: '' }) }, '거르기 풀기')]),
    h('p', {}, on && s.tab !== 'life' && s.tab !== 'audit' ? `${[RANGES().find((x) => x[0] === s.wk && s.wk)?.[1], NAME[s.who], s.area, s.job && (s.job === 'fix' ? '수정' : JOBS[s.job]), GRADES[s.g]].filter(Boolean).join(' · ')}만 · ` : '', mine ? `내 변경 ${mine}개를 넣어 계산 · ` : '', `마지막 반영본 ${short(D.sha)}${D.at ? ` · ${kst(D.at)}` : ''}`));
}

// ── 위 숫자
const JOB = { ok: ['ok', '✓ 통과'], bad: ['bad', '✕ 실패'], run: ['', '… 실행 중'], old: ['', '이전 버전'], new: ['', '새 버전'], none: ['', '– 안 돌았음'], lost: ['', '? 확인 못 함'], blank: ['', '– 미측정'] };
const job = (file) => jobState(file, D);
const actions = (file) => `${REPO}/actions/workflows/${file}?query=branch%3Amain`;
function cards() {
  const t = sum(), l = issues().filter((x) => ['new', 'sent'].includes(stageOf(x))), errors = findings().filter((x) => x.group === 'error').length, cg = D.cg && Object.values(D.cg.kinds), pics = cg?.reduce((n, k) => n + Object.values(k).reduce((a, b) => a + b, 0), 0), game = job('game-check.yml'), live = git()?.runs.find((r) => r.job === 'pages.yml' && r.state === 'success'), review = l.filter((x) => x.g === 'P2').length;
  const card = (name, big, unit, sub, go, none) => { const kids = [h('span', {}, name), h('b' + (none ? '.none' : ''), {}, big, unit && h('i', {}, unit)), h('small', {}, sub)]; return typeof go === 'string' ? out(go, '.ds-card', ...kids) : h('button.ds-card', { onclick: go }, ...kids); };
  return h('div.ds-cards', {},
    D.board ? card('제작 산출물', D.board.done, ` / ${D.board.items}`, `확인 칸 ${D.board.checks} / ${D.board.total}`, `${REPO}/blob/main/PROJECT.md`) : card('제작 산출물', '미측정', '', '진행판을 읽지 못했어요', `${REPO}/blob/main/PROJECT.md`, true),
    card('이벤트', comma(t.total), '', `옛 저장용 ${t.total - t.live} 포함`, () => toList({})),
    card('승인한 이벤트', comma(reviews().ok.length), ` / ${comma(t.live)}`, `달라짐 ${comma(reviews().changed.length)} · 기록 없음 ${comma(reviews().none.length)}`, () => toCheck(reviews().changed.length ? 'r:changed' : 'r:none')),
    cg ? card('그림 연결', cg.reduce((n, k) => n + (k['연결'] ?? 0), 0), ` / ${pics}`, '그림 목록 기준', 'cg.html') : card('그림 연결', '미측정', '', '그림 목록을 읽지 못했어요', 'cg.html', true),
    card('저장 오류', errors, '건', errors ? '고쳐야 올릴 수 있어요' : '자료 검사 통과', () => toCheck()),
    card('검토 필요', review, '건', '기획 판단을 기다려요', () => set({ all: true, stage: 'new', g: 'P2', id: null, week: null })),
    card('단위 · 화면 검사', JOB[game.state][1].replace(/^\W /, ''), '', game.at ? `${short(game.sha)} · ${kst(game.at)}` : 'GitHub 기록', game.url ?? actions('game-check.yml'), game.state !== 'ok'),
    live ? card('마지막 배포', kst(live.at).slice(6), '', `${kst(live.at).slice(0, 5)} · ${short(live.sha)}`, live.url) : card('마지막 배포', '확인 못 함', '', 'GitHub 기록', actions('pages.yml'), true));
}

// ── 조치 필요
const tag = (g, long) => h('span.ds-tag.' + g, { title: GRADES[g] }, `${SIGN[g]} ${long ? GRADES[g] : g}`);
const pick = (x) => set({ id: x.id, week: null, text: false, ask: '', why: '' });
/** 복사가 된 것만 「전달 준비」로 적는다. 맡긴 것(작업 중)은 담당이나 PR이 있어야 한다 */
async function send(list) {
  if (!list.length) return;
  if (!(await copyText(list.map(brief).join('\n---\n\n')))) {
    if (list.length === 1) set({ id: list[0].id, week: null, text: true });
    return toast(list.length > 1 ? '복사하지 못했어요. 「보고서 받기」로 받아 주세요.' : '복사하지 못했어요. 아래 지시문을 길게 눌러 복사해 주세요.');
  }
  for (const x of list) mark(x, { sent: Date.now(), state: '' }, '지시문을 복사함');
  st().picks = [];
  toast(list.length > 1 ? `${list.length}건의 지시문을 복사했어요.` : '지시문을 복사했어요. 작업자에게 붙여 넣어 주세요.'); paint();
}
const STEPCLS = { 발견: '', '전달 준비': '', '작업 중': '.P2', '수정 완료': '.P2', '검증 중': '.P2', '검증 완료': '.ok', '반영 완료': '.ok', 재발: '.P0' };
const stepTag = (id) => { const t = stepOf(id); return t !== '발견' && h('span.ds-tag' + STEPCLS[t], {}, t === '재발' ? '↻ 재발' : t); };
const row = (x, box) => h('div.ds-row' + (st().id === x.id ? '.on' : ''), {}, box && h('label.ds-ck', {}, h('input', { type: 'checkbox', checked: st().picks.includes(x.id), 'aria-label': `${x.title} 고르기`, onchange: (ev) => set({ picks: ev.target.checked ? [...st().picks, x.id] : st().picks.filter((k) => k !== x.id) }) })),
  h('button.ds-go', { onclick: () => pick(x) }, tag(x.g), h('b', {}, x.title), h('small', {}, stepTag(x.id), [x.old && `${x.old.at} · ${short(x.old.sha)}에서 잼`, x.ev.length > 1 && `영향 이벤트 ${comma(x.ev.length)}개`, x.where].filter(Boolean).join(' · '))), h('button.btn.line.ds-s', { 'aria-label': `${x.title} 지시문 복사`, onclick: () => send([x]) }, '지시문 복사'));
const sect = (name, sub, right, ...kids) => h('section.ds-sec', { 'aria-label': name }, h('header', {}, h('h2', {}, name), sub && h('small', {}, sub), right && h('span.r', {}, right)), ...kids);
function todo() {
  const l = open(), top = l.slice(0, 5);
  return sect('조치 필요', l.length > 5 ? `${l.length}건 가운데 5건` : `${l.length}건`, h('button.btn.line.ds-s', { onclick: () => { ui.scroll.dash = 0; set({ all: true, id: null, week: null }); } }, '전체 보기'), h('div.ds-list', {}, top.map((x) => row(x)), !top.length && h('p.ds-none', {}, '이 범위에는 고칠 것이 없어요.')));
}
const STAGES = [['new', '새로 발견'], ['sent', '진행'], ['solved', '완료 확인'], ['later', '나중에'], ['ok', '의도된 동작']];
const doneRow = (x) => h('div.ds-row' + (st().id === x.id ? '.on' : ''), {}, h('button.ds-go', { onclick: () => pick(x) }, h('span.ds-tag' + (x.mine ? '' : '.ok'), {}, x.mine ? '내 변경' : `✓ ${stepOf(x.id)}`), h('b', {}, x.title), h('small', {}, `${x.no ?? ''} · ${x.mine ? '내 변경에서 사라졌어요. 게임에는 아직 없어요.' : `${short(x.passed.sha)}에서 재검사 통과 · ${x.passed.live ? '배포 확인' : '배포 확인 전'}`}`)),
  !x.mine && !x.seen && h('button.btn.line.ds-s', { 'aria-label': `${x.title} 확인 완료`, onclick: () => { mark(x, { seen: Date.now() }, '해결을 확인함'); paint(); } }, '확인 완료'));
const waiting = () => solved().filter((x) => !x.seen);
const FOLD = 50;
function inbox() {
  const s = st(), word = (s.find ?? '').trim().toLowerCase(), all = issues().filter(fits), done = solved(), n = (k) => (k === 'solved' ? done.filter((x) => !x.seen).length : all.filter((x) => stageOf(x) === k).length);
  const has = (x) => !word || [x.no, x.title, x.where, x.sure, ...(x.ev ?? []).map((id) => EV.get(id)?.title)].join(' ').toLowerCase().includes(word);
  const l = s.stage === 'solved' ? [] : all.filter((x) => stageOf(x) === s.stage && has(x)), d = s.stage === 'solved' ? done.filter(has) : [], picked = l.filter((x) => s.picks.includes(x.id)), p1 = l.filter((x) => x.g === 'P0' || x.g === 'P1'), cut = s.fold ?? FOLD;
  const save = () => { const a = h('a', { href: URL.createObjectURL(new Blob([`# DEBUT 점검 보고서\n\n기준: main ${short(D.sha)}${D.at ? ` · ${kst(D.at)}` : ''}\n\n${l.map(brief).join('\n---\n\n')}`], { type: 'text/markdown' })), download: 'debut-점검-보고서.md' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  return h('div', {}, h('div.ds-inh', {}, iconBtn('back', '대시보드로', () => set({ all: false, id: null }), 'btn.sq'), h('h2', {}, '고칠 일 전체'),
    h('div.ds-seg', { role: 'group', 'aria-label': '처리 단계' }, STAGES.map(([k, t]) => h('button' + (s.stage === k ? '.on' : ''), { 'aria-pressed': String(s.stage === k), onclick: () => set({ stage: k, picks: [], id: null, fold: FOLD }) }, `${t} ${n(k)}`))),
    h('input.ds-find', { type: 'search', value: s.find ?? '', placeholder: '번호 · 제목 · 이벤트', 'aria-label': '고칠 일 찾기', onchange: (ev) => set({ find: ev.target.value, fold: FOLD }) }), h('span.sp'),
    h('button.btn.line.ds-s', { disabled: !picked.length, onclick: () => send(picked) }, picked.length ? `고른 ${picked.length}건 복사` : '고른 것 복사'), h('button.btn.line.ds-s', { disabled: !p1.length, onclick: () => send(p1) }, 'P0 · P1 복사'), h('button.btn.line.ds-s', { disabled: !l.length, onclick: () => send(l) }, `결과 ${l.length}건 모두 복사`), h('button.btn.line.ds-s', { disabled: !l.length, onclick: save }, '보고서 받기')),
  h('div.ds-list', {}, d.slice(0, cut).map(doneRow), l.slice(0, cut).map((x) => row(x, true)), !(l.length + d.length) && h('p.ds-none', {}, word ? '찾는 것이 없어요.' : '여기에는 아직 없어요.')),
  l.length + d.length > cut && h('button.btn.line.ds-more', { onclick: () => set({ fold: cut + FOLD }) }, `더 보기 · ${l.length + d.length - cut}건 남음`));
}

// ── 오늘 확인: 할 일의 갈래로 여섯 묶음. 한 문제는 묶음 하나에만 나오고, 심각도는 줄마다 따로 적는다
const hot = (x) => x.g === 'P0' || x.g === 'P1' || stepOf(x.id) === '재발';
const affected = (l) => new Set(l.flatMap((x) => x.ev)).size;
/** 다시 재기: 이 페이지는 게임을 돌리지 못하므로, 재는 명령이 있으면 복사하고 없으면 지금 자료로 다시 본다 */
function recheck(x) {
  if (x.old?.cmd) return void copyText(x.old.cmd).then((ok) => toast(ok ? '다시 재는 명령을 복사했어요. 저장소의 game 폴더에서 실행해요.' : `복사하지 못했어요. 명령: ${x.old.cmd}`));
  toast(issues().some((y) => y.id === x.id) ? '지금 버전으로 다시 봤어요. 아직 남아 있어요.' : '다시 봤어요. 이제 없어요.'); readGit(repaint, true);
}
function groups() {
  const l = open(), of = (k) => l.filter((x) => jobOf(x) === k), fix = of('fix'), urgent = fix.filter(hot), judge = of('decide'), text = of('text'), make = of('make'), again = of('again'), rest = fix.length - urgent.length, r = reviews(), fresh = new Set(changed()?.added), done = waiting();
  const card = (k, name, n, sub, body, ...acts) => h('section.ds-day.d-' + k, { 'aria-label': name }, h('header', {}, h('h2', {}, name), h('b', {}, comma(n))), h('p', {}, sub), h('div.ds-list', {}, body), h('div.ds-acts', {}, acts));
  const go = (stage, job = '') => () => { ui.scroll.dash = 0; set({ all: true, stage, g: '', job, id: null, week: null, find: '', fold: FOLD }); };
  const none = (t) => h('p.ds-none', {}, t), n0 = urgent.filter((x) => x.g === 'P0').length;
  const rv = [['r:changed', '승인 뒤 달라짐', r.changed.length], ['r:new', '새 원고', r.none.filter((id) => fresh.has(id)).length]], first = rv.find((x) => x[2]), never = r.none.length;
  return [
    card('urgent', JOBS.fix, urgent.length, urgent.length ? `P0 ${n0} · 작업 ${urgent.length}건 · 영향 이벤트 ${comma(affected(urgent))}개` : '진행이나 저장을 막는 문제가 없어요', urgent.slice(0, 3).map((x) => row(x)), h('button.btn.main', { disabled: !urgent.length, onclick: () => send(urgent) }, '수정 지시문 일괄 복사'), rest > 0 && h('button.btn.line', { onclick: go('new', 'fix') }, `그 밖의 수정 ${rest}`)),
    card('judge', JOBS.decide, judge.length, '의도인지 정해야 고칠 수 있어요', judge.length ? judge.slice(0, 3).map((x) => row(x)) : none('정할 일이 없어요.'), judge.length > 0 && h('button.btn.line', { onclick: () => pick(judge[0]) }, '첫 번째부터 보기'), judge.length > 3 && h('button.btn.line', { onclick: go('new', 'decide') }, `모두 보기 ${judge.length}`)),
    card('review', JOBS.text, rv[0][2] + rv[1][2] + text.length, first ? '승인한 뒤 달라졌거나 새로 쓴 원고' : text.length ? '승인을 기다리는 초안' : '승인한 뒤 달라진 원고가 없어요', [text.map((x) => row(x)), rv.map(([k, t, n]) => h('div.ds-row', {}, h('button.ds-go.one', { onclick: () => toCheck(k) }, h('b', {}, t), h('span', {}, `${comma(n)}개`)))),
      never > 0 && h('div.ds-row.ds-never', {}, h('button.ds-go.one', { onclick: () => toCheck('r:none') }, h('b', {}, '아직 승인한 적 없음', h('small', {}, '위의 수에는 넣지 않았어요')), h('span', {}, `${comma(never)}개`)))],
      h('button.btn.main', { disabled: !first && !never, onclick: () => toCheck(first ? first[0] : 'r:none') }, first ? '검수 시작' : '첫 승인 시작')),
    card('make', JOBS.make, make.length, '원고나 그림을 새로 만들어야 해요', make.length ? make.slice(0, 3).map((x) => row(x)) : none('새로 만들 것이 없어요.'), make.length > 0 && h('button.btn.line', { onclick: () => send(make) }, '제작 지시문 복사'), make.length > 3 && h('button.btn.line', { onclick: go('new', 'make') }, `모두 보기 ${make.length}`)),
    card('again', JOBS.again, again.length, '이전 버전에서 쟀거나 고친 뒤 아직 안 본 것', again.length ? again.slice(0, 3).map((x) => h('div.ds-re', {}, row(x), h('button.btn.line.ds-s', { 'aria-label': `${x.title} 재검증`, onclick: () => recheck(x) }, '재검증'))) : none('다시 잴 것이 없어요.'), again.length > 3 && h('button.btn.line', { onclick: go('new', 'again') }, `모두 보기 ${again.length}`)),
    card('done', '완료 확인', done.filter((x) => !x.mine).length, '맡긴 뒤 재검사를 통과한 작업', done.length ? done.slice(0, 3).map(doneRow) : none('확인할 해결이 없어요.'), h('button.btn.line', { onclick: go('sent') }, `진행 중 ${l.filter((x) => stageOf(x) === 'sent').length}`), done.length > 3 && h('button.btn.line', { onclick: go('solved') }, `모두 보기 ${done.length}`)),
  ];
}
/** 마지막 확인 이후 */
function diffs() {
  const s = st(), c = changed(), b = since(), now = nums(), all = () => { if (!ackAll()) return toast('이 브라우저의 저장 칸이 꽉 차서 남기지 못했어요.'); toast('지금을 기준으로 남겼어요. 다음에는 여기서부터 달라진 것만 보여요.'); paint(); };
  // 기준이 없으면 한 줄로 줄이고 그 자리에 최근 변경을 보인다
  if (!c) return [sect('마지막 확인 이후', '비교 기준 없음 · 기준을 잡으면 다음부터 달라진 것만 보여요', h('button.btn.main.ds-s', { onclick: all }, '지금을 기준으로 삼기')), recent()];
  const plus = { events: [c.added.length, c.removed.length], bad: [c.fresh.filter((x) => x.g === 'P0' || x.g === 'P1').length, null] }, delta = (k) => { const a = b.nums[k], z = now[k]; return a === null || a === undefined || z === null ? na() : z === a ? '0' : z > a ? `+${comma(z - a)}` : `−${comma(a - z)}`; }, num = (v) => (v === null || v === undefined ? na() : comma(v));
  const items = [...c.fresh.map((x) => ({ t: '새 문제', cls: '.P1', name: x.title, sub: x.where, go: () => pick(x), ok: () => ackIssue(x) })), ...c.moved.map((x) => ({ t: '근거 달라짐', cls: '.P2', name: x.title, sub: x.where, go: () => pick(x), ok: () => ackIssue(x) })),
    ...c.gone.map((id) => ({ t: '없어진 문제', cls: '.ok', name: logOf(id).title ?? id, sub: '이 버전에서는 나오지 않아요', ok: () => ackIssue({ id }) })),
    ...c.changed.map(([id, u]) => ({ t: '달라짐', cls: '.P2', name: EV.get(id).title, sub: u.map((k) => UNITS[k]).join(' · '), go: () => { ui.rv = { id, u: u[0], from: 'base' }; ui.check = 'r:diff'; show('검수'); }, ok: () => ackEvent(id) })),
    ...c.added.map((id) => ({ t: '새 이벤트', cls: '', name: EV.get(id).title, sub: EV.get(id).when ?? '', go: () => { ui.rv = { id, u: 'text' }; ui.check = 'r:diff'; show('검수'); }, ok: () => ackEvent(id) })), ...c.removed.map((id) => ({ t: '빠진 이벤트', cls: '', name: EV.get(id)?.title ?? id, sub: '게임에서 나오지 않아요', ok: () => ackEvent(id) }))];
  return sect('마지막 확인 이후', `${kst(new Date(b.at).toISOString())} · ${short(b.sha)}부터`, h('button.btn.line.ds-s', { onclick: all }, '현재 목록 확인 완료'),
    c.old && h('p.ds-note', {}, '지금 열린 화면이 지난번에 확인한 것보다 옛 버전이에요. 새로 고쳐 주세요.'),
    table(['', '이전', '현재', '증감', '새로 · 해결'], Object.entries(NUMS).map(([k, name]) => tr([name, num(b.nums[k]), num(now[k]), delta(k), k === 'events' ? `+${comma(plus.events[0])} · −${comma(plus.events[1])}` : k === 'bad' ? `새로 ${plus.bad[0]}` : ''])).concat(tr(['모든 문제', comma(Object.keys(b.is).length), comma(issues().length), delta0(issues().length - Object.keys(b.is).length), `새로 ${c.fresh.length} · 해결 ${c.gone.length}`]))),
    h('div.ds-list', {}, items.slice(0, s.more).map((x) => h('div.ds-row', {}, h(x.go ? 'button.ds-go' : 'div.ds-go', x.go ? { onclick: x.go } : {}, h('span.ds-tag' + x.cls, {}, x.t), h('b', {}, x.name), h('small', {}, x.sub)), h('button.btn.line.ds-s', { 'aria-label': `${x.name} 확인`, onclick: () => { x.ok(); paint(); } }, '확인'))), !items.length && h('p.ds-none', {}, '달라진 것이 없어요.')),
    items.length > s.more && h('button.btn.line.ds-more', { onclick: () => set({ more: s.more + 50 }) }, `더 보기 · ${comma(items.length - s.more)}건 남음`));
}
const delta0 = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
const today = () => h('div.ds-today', {}, groups(), h('div.d-since', {}, diffs()), h('div.d-deploy', {}, checks()), h('p.ds-note.d-local', {}, '확인 · 검수 · 작업 기록은 이 브라우저에만 남아요. 다른 기기로는 「검수」의 「기록 내보내기」로 옮겨요.'));

// ── 문제 하나
const DBWAY = { calc: () => openItem('운영', null), data: () => { Object.assign(ui, { mbView: 'rel', relView: 'team' }); openItem('멤버', MEMBERS[0].id); } };
/** 직접 고치러 가는 길 [단추 글, 가기, 까닭]. 가기가 없으면 못 고친다 */
function wayOf(x) {
  if (x.way === 'cg') return ['그림 목록 열기', 'cg.html', '그림 파일은 이벤트맵에서 바꿀 수 없어요. 목록에서 자리를 확인해요.'];
  if (x.way === 'pr') return ['PR 보기', `${REPO}/pull/${x.no}`, '충돌은 GitHub에서 풀어요.'];
  if (x.way === 'calc') return ['평가 기준 열기', DBWAY.calc, '계산으로 나온 값이에요. 고칠 수 있는 기준은 데이터베이스에 있어요.'];
  if (x.way === 'data') return ['데이터베이스 열기', DBWAY.data, '여러 곳에서 쓰는 자료예요. 쓰는 곳을 확인한 다음 고쳐요.'];
  if (x.way === 'code') return ['직접 못 고쳐요', null, '코드를 고쳐야 해요. 지시문을 복사해 작업자에게 주세요.'];
  if (x.way === 'plan') return ['직접 못 고쳐요', null, '기획 의도를 정해야 해요. 정했으면 「의도된 동작」에 까닭을 적어 주세요.'];
  if (x.ev.length) return ['직접 고치기', () => openItem('이벤트', x.ev[0]), '이벤트를 열어 바로 고칠 수 있어요.'];
  return ['캘린더 열기', () => { setWeek(x.weeks[0] ?? 1); ui.scroll.week = 0; setView('week'); }, '캘린더에서 이벤트를 옮기거나 새로 넣어요.'];
}
function issuePane(x) {
  const s = st(), r = logOf(x.id), stage = stageOf(x), step = stepOf(x.id), at = Math.max(0, STEPS.indexOf(step)), less = shrunk(x), [name, go, why] = wayOf(x), src = /^[\w.-]+(\/[\w.-]+)*\.\w+$/.test(x.src) && x.src;
  const lines = (t) => t.split('\n').map((l) => h('span.ds-l', {}, l));
  const decide = (state, label) => h('button.btn.line', { 'aria-expanded': String(s.ask === state), onclick: () => set({ ask: s.ask === state ? '' : state, why: '' }) }, label);
  return [h('div.ds-ph', {}, tag(x.g, true), h('span.ds-tag', {}, x.area), step === '재발' && stepTag(x.id), h('span.ds-tag', {}, jobOf(x) === 'fix' && !hot(x) ? '수정' : JOBS[jobOf(x)]), stage === 'ok' ? h('span.ds-tag.ok', {}, '✓ 의도된 동작') : stage === 'later' && h('span.ds-tag', {}, '나중에'), iconBtn('x', '닫기', () => set({ id: null }))), h('h2', {}, x.title), h('small', {}, `${x.no} · ${x.where}`),
    h('ol.ds-steps', { 'aria-label': '처리 단계' }, STEPS.map((t, i) => h('li' + (i <= at ? '.on' : ''), i === at ? { 'aria-current': 'step' } : {}, t))),
    h('dl', {}, h('dt', {}, '영향'), h('dd', {}, x.effect), h('dt', {}, '원인'), h('dd', {}, h('span.ds-tag.ok', {}, '✓ 확인됨'), lines(x.sure), x.tie === 'look' && h('small', {}, '같은 증상끼리 모았어요. 원인은 서로 다를 수 있어요.'), x.guess && [h('span.ds-tag.P1', {}, '? 추정'), lines(x.guess)]), h('dt', {}, '고치는 법'), h('dd', {}, x.fix), h('dt', {}, '함께 바뀌는 것'), h('dd', {}, x.hit),
      x.ev.length > 0 && [h('dt', {}, `이벤트 ${x.ev.length}`), h('dd.ds-evs', {}, less && h('small', {}, `맡길 때 ${less.was}개 가운데 ${less.left}개가 남았어요.`), x.ev.slice(0, s.evs === x.id ? 999 : 6).map((id) => h('button.btn.line.ds-s', { disabled: !EV.has(id), onclick: () => openItem('이벤트', id) }, EV.get(id)?.title ?? id)), x.ev.length > 6 && s.evs !== x.id && h('button.btn.soft.ds-s', { onclick: () => set({ evs: x.id }) }, `모두 보기 ${x.ev.length}`))],
      x.count && [h('dt', {}, '남은 수'), h('dd', {}, `${comma(x.count.left)} / ${comma(x.count.all)}편`)], x.old && [h('dt', {}, '잰 버전'), h('dd', {}, `${short(x.old.sha)} · ${x.old.at} · 지금 버전은 미측정`)], h('dt', {}, '지표'), h('dd', {}, x.metric), h('dt', {}, '검사한 버전'), h('dd', {}, `${short(D.sha)}${changes().length ? ' + 내 변경' : ''} · 다시 검사하는 곳 ${x.test}`),
      (r.why ?? x.why) && [h('dt', {}, '적어 둔 까닭'), h('dd', {}, r.why ?? x.why)]), track(x, r),
    h('div.ds-bar', {}, h('button.btn.main.ds-main', { onclick: () => send([x]) }, '수정 지시문 복사')),
    h('div.ds-acts', {}, typeof go === 'string' ? out(go, '.btn.line', name) : h('button.btn.line', { disabled: !go, onclick: go }, name), src && out(`${REPO}/blob/main/${src}`, '.btn.line', '원본 보기'),
      h('button.btn.line', { onclick: () => recheck(x) }, x.old ? '재검증' : '다시 검사'),
      !r.start && !proofOf({ no: x.no, ...r }).open && h('button.btn.line', { onclick: () => { mark(x, { start: Date.now() }, '작업 시작'); paint(); } }, '작업 시작함'),
      !r.report && r.start && h('button.btn.line', { onclick: () => { mark(x, { report: Date.now() }, '작업 완료 보고를 받음'); paint(); } }, '완료 보고 받음'),
      stage === 'ok' || stage === 'later' ? h('button.btn.line', { onclick: () => { mark(x, { state: '', why: '' }, '다시 엶'); paint(); } }, '다시 열기') : [decide('later', '나중에 검토'), decide('ok', '의도된 동작')]),
    s.ask && h('form.ds-why', { onsubmit: (ev) => { ev.preventDefault(); if (!s.why.trim()) return toast('까닭을 적어 주세요.'); mark(x, { state: s.ask, why: s.why.trim() }, `${s.ask === 'ok' ? '의도된 동작' : '나중에 검토'}: ${s.why.trim()}`); set({ ask: '', why: '', id: s.all ? x.id : null }); } }, h('input', { type: 'text', value: s.why, placeholder: s.ask === 'ok' ? '의도한 까닭' : '나중에 보는 까닭', 'aria-label': '까닭', maxLength: 200, oninput: (ev) => { s.why = ev.target.value; } }), h('button.btn.main', {}, '남기기')),
    h('p.ds-note', {}, why, ' 처리 기록은 이 브라우저에만 남아요.'),
    h('button.btn.line.ds-s', { 'aria-expanded': String(s.text), onclick: () => set({ text: !s.text }) }, s.text ? '지시문 접기' : '지시문 보기'), s.text && h('pre', { tabIndex: 0 }, brief(x))];
}
/** 작업 추적: 근거마다 따로 한 줄 */
function track(x, r) {
  const { open, commit } = proofOf({ no: x.no, ...r }), when = (t) => (t ? kst(new Date(t).toISOString()) : ''), line = (name, ok, text) => [h('dt', {}, name), h('dd', {}, h('span.ds-tag' + (ok ? '.ok' : ''), {}, ok ? '✓ 있음' : '– 아직'), text)];
  const note = (key, label, hint, put) => h('label', {}, h('span', {}, label), h('input', { type: 'text', value: (key === 'who' ? r.who : r.fix?.text) ?? '', placeholder: hint, maxLength: 60, onchange: (ev) => { put(ev.target.value.trim()); paint(); } }));
  return h('details.ds-track', { open: st().track || null, ontoggle: (ev) => { st().track = ev.target.open; } }, h('summary', {}, `작업 추적 · ${r.who || '담당 없음'}${commit ? ` · ${commit.text}` : open ? ` · ${open.text}` : ''}`),
    h('dl', {}, line('지시문 복사', r.sent, when(r.sent)), line('작업 시작', r.start || open, open ? out(open.url, '.ds-a', open.text) : when(r.start)), line('완료 보고', r.report, when(r.report)),
      line('커밋', commit, commit && [commit.url ? out(commit.url, '.ds-a', commit.text) : commit.text, ` · ${kst(commit.at)}${commit.hand ? ' · 직접 적음' : ''}`]),
      line('재검사 통과', r.passed, r.passed ? `${short(r.passed.sha)} · ${kst(r.passed.at)}` : commit && Date.parse(commit.at) < Date.parse(D.at) ? '고친 뒤 버전인데 아직 남아 있어요' : ''), line('배포', r.passed?.live, '')),
    h('div.ds-notes', {}, note('who', '담당', '예: Codex', (who) => mark(x, { who }, `담당 ${who || '비움'}`)), note('fix', 'PR · 커밋', '예: #512', (text) => mark(x, { fix: text ? { text, at: Date.now() } : undefined }, text ? `커밋을 적음: ${text}` : '커밋을 지움'))),
    h('p.ds-note', {}, git() ? `GitHub 확인 ${when(git().at)}. 커밋이나 PR에 ${x.no}가 적혀 있으면 저절로 이어져요.` : 'GitHub을 아직 못 읽었어요. PR 번호를 직접 적을 수 있어요.'),
    r.hist?.length > 0 && h('ul', {}, r.hist.toReversed().map(([t, what]) => h('li', {}, h('small', {}, when(t)), what))));
}
/** 해결된 작업 */
function donePane(x) {
  return [h('div.ds-ph', {}, h('span.ds-tag.ok', {}, x.mine ? '내 변경에서 사라짐' : `✓ ${stepOf(x.id)}`), iconBtn('x', '닫기', () => set({ id: null }))), h('h2', {}, x.title), h('small', {}, `${x.no ?? ''} · ${x.where ?? ''}`), track(x, x),
    !x.mine && !x.seen && h('button.btn.main.ds-main', { onclick: () => { mark(x, { seen: Date.now() }, '해결을 확인함'); set({ id: null }); } }, '확인 완료'),
    x.made && h('button.btn.line', { onclick: () => { ui.rv = { id: x.made.ev, u: x.made.unit }; ui.check = 'r:diff'; show('검수'); } }, '원고 보기')];
}
const CH = { 본편: 'STORY', 활동: 'WORK', 서브: '관계 · 결산' };
function weekPane(w) {
  const x = sum().weeks[w], l = open().filter((i) => i.weeks.includes(w));
  return [h('div.ds-ph', {}, h('span.ds-tag', {}, w <= 12 ? '데뷔 전' : '데뷔 뒤'), iconBtn('x', '닫기', () => set({ week: null }))), h('h2', {}, `${w}주`),
    h('dl', {}, h('dt', {}, '정해진 이벤트'), h('dd', {}, `${x.n}개 · 필수 ${x.must}개`), h('dt', {}, '종류'), h('dd', {}, Object.entries(x.channels).map(([k, n]) => `${CH[k] ?? k} ${n}`).join(' · ') || '없음'), h('dt', {}, '읽는 시간'), h('dd', {}, x.time.max ? `${mins(x.time)}(예상)` : '미측정. 날짜가 정해진 이벤트가 없어요.'), h('dt', {}, '데뷔 기준'), h('dd', {}, x.late ? `12주에 데뷔했다면 이 주에 ${x.late}개가 열려요.` : '이 주에 새로 열리는 것이 없어요.')),
    h('h3', {}, `이 주의 문제 ${l.length}건`), h('div.ds-list', {}, l.map((i) => row(i)), !l.length && h('p.ds-none', {}, '걸린 문제가 없어요.')),
    h('div.ds-acts', {}, h('button.btn.line', { onclick: () => { setWeek(w); ui.scroll.week = 0; setView('week'); } }, '캘린더에서 열기'), h('button.btn.line', { onclick: () => { setWeek(w); (ui.scroll.road ??= {}).week = w; setView('road'); } }, '로드맵에서 보기'))];
}

// ── 108주 로드맵(요약). 앞 12주를 반 폭으로 넓게 그린다
const NEAR = 12, x = (w) => (w <= NEAR ? w / NEAR / 2 : .5 + (w - NEAR) / (WEEKS - NEAR) / 2), flex = (w) => `flex:${(x(w) - x(w - 1)) * 1000} 1 0`;
const ROADS = [['made', '제작 현황'], ['time', '읽는 시간'], ['who', '멤버별'], ['err', '문제']];
function road() {
  const s = st(), t = sum(), W = t.weeks.slice(1), bad = Array(WEEKS + 1).fill(0);
  for (const i of open()) for (const w of i.weeks) bad[w]++;
  const tip = (w) => [`${w.w}주`, `날짜가 정해진 이벤트 ${w.n}개 · 필수 ${w.must}개`, w.late && `데뷔 기준으로 열리는 이벤트 ${w.late}개`, w.time.max ? `예상 읽는 시간 ${mins(w.time)}` : '읽는 시간 미측정', bad[w.w] && `문제 ${bad[w.w]}건`].filter(Boolean).join('\n');
  const val = { made: (w) => [w.n, w.late], time: (w) => [w.time.min / 60, (w.time.max - w.time.min) / 60], err: (w) => [bad[w.w], 0] }[s.road], cls = { made: ['', '.late'], time: ['', '.wide'], err: ['.bad', ''] }[s.road];
  const wk = (w, style, ...kids) => h('button' + (s.week === w.w ? '.on' : '') + (inRange(w.w) ? '' : '.off'), { style, title: tip(w), 'aria-label': tip(w).replaceAll('\n', ', '), 'data-w': w.w, onclick: () => set({ week: w.w, id: null }) }, ...kids);
  let body, top = 0;
  if (s.road === 'who') body = [h('div.ds-who', {}, t.people.filter((m) => !s.who || m.id === s.who).map((m) => [h('small', {}, NAME[m.id]), h('div', {}, W.slice(0, 13).map((w) => wk(w, 'flex:1', m.weeks[w.w] > 0 && h('i', {}, String(m.weeks[w.w])))))])), h('div.ds-axis.who', {}, W.slice(0, 13).map((w) => h('span', { style: 'flex:1' }, `${w.w}주`)))];
  else {
    top = Math.max(1, ...W.map((w) => val(w)[0] + val(w)[1]));
    const bar = (n, c) => n > 0 && h('i' + c, { style: `height:${Math.max(1.5, (n / top) * 95)}%` });
    body = h('div.ds-road', {}, [[4, '첫 월말'], [8, '둘째 월말'], [12, '데뷔 평가'], [60, '1주년'], [108, '2주년']].map(([w, n]) => h('div.ds-mark' + (w === WEEKS ? '.last' : ''), { style: `left:${x(w) * 100}%` }, h('span', {}, w === FREE ? '무료 끝' : n))),
      h('div.ds-plot', {}, W.map((w) => { const [a, b] = val(w); return wk(w, flex(w.w), bar(b, cls[1]), bar(a, cls[0])); })),
      h('div.ds-axis', {}, W.slice(0, NEAR).map((w) => h('span', { style: flex(w.w) }, `${w.w}주`)), [[13, 36], [37, 60], [61, 84], [85, 108]].map(([a, b]) => h('span', { style: `flex:${(x(b) - x(a - 1)) * 1000} 1 0` }, `${a}~${b}주`))));
  }
  const key = (c, text) => h('span', {}, h('i' + c), text);
  const legend = { made: [key('', '날짜가 정해진 이벤트'), key('.late', '데뷔한 날부터 세어 열리는 이벤트(12주에 데뷔했을 때)'), `가장 높은 막대 ${Math.round(top)}개`], time: [key('', '가장 짧은 경로'), key('.wide', '갈림에 따라 늘어나는 폭'), `가장 높은 막대 ${Math.round(top)}분 · 날짜가 없는 이벤트는 미측정`], who: ['숫자는 그 주에 나오는 이벤트 수예요. 날짜가 정해진 것만 세요.'], err: [key('.bad', '그 주에 걸린 문제'), '주를 정할 수 없는 문제는 빠져요'] }[s.road];
  return sect('108주 로드맵', '', h('span.ds-seg', { role: 'group', 'aria-label': '로드맵 보기' }, ROADS.map(([k, n]) => h('button' + (s.road === k ? '.on' : ''), { 'aria-pressed': String(s.road === k), onclick: () => set({ road: k }) }, n))), body, h('div.ds-legend', {}, legend), h('p.ds-note', {}, `조건이 맞을 때 나오는 ${comma(t.open)}개는 어느 주인지 정할 수 없어 막대에 없어요.`));
}

// ── 표
const table = (head, rows, cls = '') => h('table' + cls, {}, h('thead', {}, h('tr', {}, head.map((c) => h('th' + (Array.isArray(c) ? '.t' : ''), {}, c)))), h('tbody', {}, rows));
const tr = (cells, cls = '') => h('tr' + cls, {}, cells.map((c) => (Array.isArray(c) ? h('td.t', {}, c) : h('td', {}, c))));
const link = (text, go) => h('button.ds-a', { onclick: go }, text);
function progress() {
  const t = sum(), top = Math.max(...KINDS.map((k) => t.kinds[k].live)), okd = {}; for (const id of reviews().ok) { const k = kindOf(entry(id)); okd[k] = (okd[k] ?? 0) + 1; }
  return sect('콘텐츠 제작 진행률', '이벤트 하나는 한 줄에만 세요', null, table(['콘텐츠', '작성', '게임 연결', '', '연결 안 됨', '승인'], [...KINDS.map((k) => { const { n, live } = t.kinds[k]; return tr([k, link(comma(n), () => toList({}, { kind: k })), comma(live), h('div.ds-bar', { style: pct(live, top) }), n - live ? `옛 저장용 ${n - live}` : '0', comma(okd[k] ?? 0)]); }), tr(['합계', comma(t.total), comma(t.live), '', comma(t.total - t.live), comma(reviews().ok.length)], '.ds-sum')], '.made'),
    h('p.ds-note', {}, '목표 수는 적어 둔 곳이 없어 이 표에 넣지 않았어요.', D.drafts ? ` 초안인 팀원 관계 공통 장면 ${D.drafts}편은 이벤트로 등록되지 않아 이 표에 없어요.` : ''));
}
function checks() {
  const rows = [['이벤트 자료 검사', 'pages.yml'], ['단위 · 화면 검사', 'game-check.yml'], ['긴 플레이 계산(등급 기준)', 'pages.yml'], ['저장 호환', 'game-check.yml'], ['실기기 플레이', null], ['배포', 'pages.yml']], g = git();
  return sect('검증 · 배포', `지금 버전 ${short(D.sha)}`, h('button.btn.line.ds-s', { onclick: () => { toast('GitHub에서 다시 확인하고 있어요.'); readGit(repaint, true); } }, '새로 확인'), h('div.ds-list', {}, rows.map(([name, file]) => {
    const j = file ? job(file) : { state: 'blank' }, [c, text] = JOB[j.state];
    const note = { ok: () => `${short(j.sha)} · ${kst(j.at)}`, bad: () => `${short(j.sha)}에서 멈췄어요 · ${kst(j.at)}`, run: () => `${short(j.sha)} · 끝나면 바뀌어요`, old: () => `${short(j.sha)}에서 통과 · ${kst(j.at)}`, new: () => `${short(j.sha)}에서 통과 · 새로 고치면 새 버전이 보여요`, none: () => '이 버전의 기록이 없어요', lost: () => 'GitHub 기록을 읽지 못했어요', blank: () => '기기와 버전을 적는 기록이 없어요' }[j.state]();
    return h('div.ds-chk', {}, h('span.ds-tag' + (c && '.' + c), {}, text), h('span', {}, name, h('small', {}, note)), file ? out(j.url ?? actions(file), '.btn.line.ds-s', '기록') : out(`${REPO}/blob/main/QA.md`, '.btn.line.ds-s', 'QA 문서'));
  })), h('p.ds-note', {}, g ? `GitHub 확인 ${kst(new Date(g.at).toISOString())}${gitFailed() ? ' · 지금은 새로 확인할 수 없어요' : ''}` : gitFailed() ? '지금은 GitHub에서 확인할 수 없어요.' : 'GitHub에서 확인하고 있어요.'));
}
function density() {
  const { weeks, runs } = sum(), free = FREE ?? 8, at = [['1주', 1, 1], ['2~3주', 2, 3], ['4주 첫 월말', 4, 4], ...(free === 4 ? [] : [['5주', 5, 5]]), ...(free > 5 ? [[`${free}주 무료 끝`, free, free]] : []), [`${free + 1}주 유료 시작`, free + 1, free + 1], ...(free < 11 ? [['12주 데뷔 평가', 12, 12]] : [])].map(([n, a, b]) => [n, span(weeks, a, b)]), top = Math.max(...at.map(([, s]) => s.must.max));
  return sect('플레이 밀도', '예상 읽는 시간', null, table(['구간', '필수', '전체 폭', ['필수 최대'], '답'], at.map(([n, s]) => tr([n, mins(s.must), mins(s.all), [h('div.ds-bar', { style: pct(s.must.max, top) })], `${s.answers.min}~${s.answers.max}`]))),
    h('p.ds-note', {}, '활동기와 엔딩 직전은 날짜가 정해지지 않아 미측정이고, 실제 플레이 시간 기록도 아직 없어요.', runs[0] && ` 선택 없이 가장 길게 읽는 곳은 「${runs[0].title}」 ${comma(runs[0].n)}자예요.`));
}
/** 하루에 뜨는 서브이벤트: 위 = 자동 플레이에서 실제로 뜬 수(dash-shown.json), 아래 = 자료상 나올 수 있는 수. 둘은 뜻이 달라 한 막대에 섞지 않는다 */
const one = (n) => (Math.round(n * 10) / 10).toLocaleString('ko', { minimumFractionDigits: 1 }), HUE = ['.k1', '.k2', '.k3', '.k4'];
let subCache = { of: null };
function daily() {
  const list = entries(), t = subCache.of === list ? subCache.t : (subCache = { of: list, t: subs(list) }).t, r = D.shown, mean = (l, a, b) => { const c = l.slice(a * 7 - 7, b * 7); return c.reduce((x, y) => x + y, 0) / c.length; };
  const rows = r?.spans.map(({ weeks: [a, b], kinds, all, most, none }) => tr([a === 13 ? '13주~1년' : `${a}~${b}주`, h('b', {}, `${one(all)}개`), ...r.kinds.map((k) => (kinds[k] > 0 && kinds[k] < .05 ? '0.1 미만' : one(kinds[k]))), `${most}개`, `${none}%`]));
  const days = r && Array.from({ length: r.day[0].length }, (_, d) => r.day.map((l) => l[d])), top = days && Math.max(...days.map((l) => l.reduce((x, y) => x + y, 0)));
  const tip = (l, d) => [`${Math.floor(d / 7) + 1}주 ${'월화수목금토일'[d % 7]}요일`, `하루 평균 ${one(l.reduce((x, y) => x + y, 0))}개`, r.kinds.map((k, i) => `${k} ${one(l[i])}`).join(' · '), `자료상 이날로 정해진 것 ${t.fixed[d]}개 · 기간 안 ${t.window[d]}개`].join('\n');
  return h('section.ds-sec.ds-daily', { 'aria-label': '하루에 뜨는 서브이벤트' }, h('header', {}, h('h2', {}, '하루에 뜨는 서브이벤트'), h('small', {}, '메인 시나리오와 엔딩은 빼고 세요')),
    r ? [h('h3', {}, '자동 플레이에서 실제로 뜬 수'), h('div.ds-road.ds-days', {}, h('div.ds-dplot', {}, days.map((l, d) => h('button' + (inRange(Math.floor(d / 7) + 1) ? '' : '.off') + (d % 7 === 6 ? '.sun' : ''), { style: 'flex:1', title: tip(l, d), 'aria-label': tip(l, d).replaceAll('\n', ', '), onclick: () => set({ week: Math.floor(d / 7) + 1, id: null }) }, l.map((n, i) => n > 0 && h('i' + HUE[i], { style: `height:${(n / top) * 95}%` })).reverse()))),
      h('div.ds-axis', {}, Array.from({ length: days.length / 7 }, (_, w) => h('span', { style: 'flex:1' }, `${w + 1}주`)))),
    h('div.ds-legend', {}, r.kinds.map((k, i) => h('span', {}, h('i' + HUE[i]), k)), h('span', {}, `가장 높은 막대 ${one(top)}개`)),
    h('div.ds-wide', {}, table(['구간', '하루 평균', ...r.kinds, '가장 많은 날', '하나도 없는 날'], rows))] : h('p.ds-none', {}, '자동 플레이로 잰 기록이 없어 미측정이에요.'),
    h('h3', {}, '자료상 나올 수 있는 수'), table(['구간', '그날로 정해진 것', '기간 안이라 나올 수 있는 후보'], [[1, 4], [5, 8], [9, 12], [13, 52]].map(([a, b]) => tr([a === 13 ? '13주~1년' : `${a}~${b}주`, `하루 ${one(mean(t.fixed, a, b))}개`, `하루 ${one(mean(t.window, a, b))}개`]))),
    h('p.ds-note', {}, `서브이벤트 ${comma(t.n)}개 가운데 ${comma(t.free)}개는 날짜 없이 조건만 맞으면 나와서 하루에 몇 개라고 셀 수 없어요. 실제로 겪는 양은 위 표로 보세요.`, r && ` 위 표는 ${r.at}에 ${r.days}일씩 ${r.runs}판을 자동으로 돌려 센 평균이에요. LINK에는 일상 연락도 들어가고, 직접 고르는 활동과 공식 글 올리기는 뺐어요. 주말 · POST는 자동 플레이가 따로 세지 못해요.`));
}
function members() {
  const p = sum().people, by = [...p].sort((a, b) => b.lines - a.lines);
  return sect('멤버별 콘텐츠', '모든 갈래를 더한 수', null, table(['멤버', '등장', '말하는 이벤트', '대사', '혼자 나옴', 'LINK', '그림'], p.map((m) => tr([NAME[m.id], link(comma(m.events), () => toList({ who: m.id }, { noold: true })), comma(m.spoke), `${comma(m.lines)}줄`, comma(m.solo), comma(m.link), D.cg ? comma(D.cg.member[m.id] ?? 0) : na()]))),
    h('p.ds-note', {}, `대사는 ${NAME[by[0].id]} ${comma(by[0].lines)}줄, ${NAME[by.at(-1).id]} ${comma(by.at(-1).lines)}줄로 가장 많고 적어요. 의도한 차이일 수 있어 검토 후보로만 봐요.`));
}
const balance = () => { const b = D.notes.balance; return sect('게임 밸런스', `${b.at} 자동 플레이 · 방식마다 ${b.runs}판`, null, table(['진행 방식', '첫 월말', '둘째 월말', '데뷔'], b.rows.map(([n, ...v]) => tr([n, ...v.map((k) => `${k} / ${b.runs}`)]))), h('p.ds-note', {}, `첫 시도에 통과한 판 수예요. ${b.fresh ? '지금 버전에서 쟀어요.' : '그 뒤 버전에서는 다시 재지 않았어요.'} 이탈률과 엔딩별 도달률은 미측정이에요.`)); };
function links() {
  const l = findings(), n = (f) => l.filter(f).length, list = issues(), cell = (count, g) => { const i = list.find((y) => y.id === g); return count ? link(`${count}건`, () => (i ? pick(i) : toCheck())) : h('span.ds-tag.ok', {}, '✓ 0건'); };
  const reviews = list.filter((i) => i.id.startsWith('review-'));
  return sect('이벤트 연결', '', null, table(['점검', '결과'], [tr(['끊어진 연결 · 끝없는 고리 · 서로 기다림', cell(n((y) => y.group === 'link'), 'link')]), tr(['시간 충돌', cell(n((y) => y.group === 'clash'), 'clash')]), ...reviews.map((i) => tr([i.title.replace(/(이|가) \d+개예요$/, ''), link(`${i.ev.length}건`, () => pick(i))])), tr(['도달할 수 없는 갈래', na('미측정', '경로를 못 찾은 것과 불가능한 것을 아직 나눌 수 없어요')])]));
}
function assets() {
  if (!D.cg) return sect('에셋', '', null, h('p.ds-none', {}, '그림 목록을 읽지 못해 미측정이에요.'));
  const go = (n, id) => { const i = n && issues().find((y) => y.id === id); return i ? link(String(n), () => pick(i)) : String(n); };
  return sect('에셋', '그림 목록', out('cg.html', '.btn.line.ds-s', '목록 열기'), table(['종류', '등록', '연결', '연결 안 됨', '파일 없음', '확인 필요'], Object.entries(D.cg.kinds).map(([k, o]) => { const loose = (o['미연결'] ?? 0) + (o['미연동'] ?? 0); return tr([k === 'VN' ? '본편 · 관계 장면' : k, comma(Object.values(o).reduce((a, b) => a + b, 0)), comma(o['연결'] ?? 0), go(loose, k === 'VN' && issues().some((y) => y.id === 'B15') ? 'B15' : 'cg-미연결'), go(o['파일 누락'] ?? 0, 'cg-파일 누락'), go(o['기획 확인'] ?? 0, 'cg-기획 확인')]); })),
    h('p.ds-note', {}, '표정 · 의상 · 음악 · 효과음은 이름을 만들어 불러서 쓰는 수를 아직 못 세요(미측정).'));
}
function recent() {
  const g = git(), mine = changes();
  return sect('최근 변경', '작업자는 가지 이름 기준', null, table(['시간', ['작업자'], ['바뀐 것'], ['영향'], '상태'], [mine.length > 0 && tr(['지금', ['나'], [`올리지 않은 변경 ${mine.length}개`], ['이 브라우저'], h('span.ds-tag.P2', {}, '● 작업 중')]), ...(g?.merged ?? []).map((p) => tr([kst(p.at), [p.who], [out(`${REPO}/pull/${p.no}`, '.ds-a', p.title)], [p.area], deployed(p) ? h('span.ds-tag.ok', {}, '✓ 배포') : h('span.ds-tag', {}, '병합')]))].filter(Boolean)), !g && h('p.ds-none', {}, gitFailed() ? '지금은 GitHub에서 확인할 수 없어요.' : 'GitHub에서 확인하고 있어요.'));
}
const left = () => sect('미완료 작업', D.board ? `제작 산출물 ${D.board.items}개 가운데 ${D.board.left.length}개` : '', null, D.board ? table(['산출물', '확인', ['남은 것']], D.board.left.map(([a, b, c]) => tr([a, b, [c]]))) : h('p.ds-none', {}, '진행판을 읽지 못해 미측정이에요.'));
function asked() {
  const l = issues(), done = waiting().length;
  return sect('검토 · 수정 요청', '이 브라우저에서 처리한 것', null, table(['단계', '건수'], STAGES.map(([k, t]) => tr([t, link(`${k === 'solved' ? done : l.filter((y) => stageOf(y) === k).length}건`, () => { ui.scroll.dash = 0; set({ all: true, stage: k, id: null, week: null, g: '', area: '', who: '', wk: '' }); })]))), h('p.ds-note', {}, '진행은 고쳐졌다는 뜻이 아니에요. 다시 검사해 목록에서 사라져야 해결로 바뀌어요.'));
}

const KEY = (s) => String(s.id ?? s.week ?? JSON.stringify(s.life?.open));
const KIT = { st, set, sect, table, tr, link, na, kst };
function dashPage(box) {
  settle();
  const s = st(), pane = s.id && issues().find((y) => y.id === s.id), over = s.id && !pane && solved().find((y) => y.id === s.id), was = $('.ds-pane', box), top = was?.dataset.k === KEY(s) ? was.scrollTop : 0;
  const body = s.all ? inbox() : s.tab === 'today' ? today() : s.tab === 'life' ? lifePage(KIT) : s.tab === 'audit' ? auditPage(KIT) : [cards(), h('div.ds-cols', {}, h('div', {}, road(), progress()), h('div', {}, todo(), checks())), daily(), h('div.ds-two', {}, density(), members(), balance(), links(), assets(), recent(), left(), asked())];
  const page = h('div.ds', { onscroll: () => { ui.scroll.dash = page.scrollTop; } }, filters(), h('main', {}, body));
  const life = !pane && !over && !s.week && !s.all && s.tab === 'life' && lifePane(KIT), side = pane ? issuePane(pane) : over ? donePane(over) : s.week ? weekPane(s.week) : life;
  box.replaceChildren(page, ...(side ? [h('aside.ds-pane', { 'aria-label': pane || over ? '문제 상세' : '주차 상세', 'data-k': KEY(s) }, side)] : []));
  if (ui.scroll.dash) page.scrollTop = ui.scroll.dash; if (side && top) $('.ds-pane', box).scrollTop = top;
  readGit(() => ui.page === '대시보드' && repaint());
}
addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && ui.page === '대시보드' && (st().id || st().week || st().life?.open) && !$('.savepop')) set({ id: null, week: null, life: { ...st().life, open: null } }); });

/** 다른 화면에서 문제 하나를 연다 */
const openIssue = (id) => { Object.assign(st(), { id, week: null, all: false, text: false, ask: '', why: '' }); show('대시보드'); };

export { dashPage, openIssue };
