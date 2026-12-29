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
import { KINDS, WEEKS, span } from './dash-count.mjs';
import { AREAS, GRADES, SIGN, brief, issues, logOf, mark, solved, stageOf, sum } from './dash-issues.mjs';
import { deployed, git, gitFailed, jobState, readGit } from './dash-git.mjs';

const D = DATA.dash, FREE = D.free === null ? null : Math.floor(D.free / 7) + 1;
const FIRST = { road: 'made', g: '', area: '', who: '', wk: '', all: false, stage: 'new', id: null, week: null, picks: [], text: false, ask: '', why: '' };
const st = () => (ui.dash ??= { ...FIRST });
const set = (more) => { Object.assign(st(), more); paint(); };
const na = (t = '미측정', why) => h('span.ds-na', { title: why }, t);
const kst = (t) => { const d = new Date(Date.parse(t) + 32400000), z = (n) => String(n).padStart(2, '0'); return Number.isNaN(+d) ? '' : `${z(d.getUTCMonth() + 1)}-${z(d.getUTCDate())} ${z(d.getUTCHours())}:${z(d.getUTCMinutes())}`; };
const short = (sha) => sha?.slice(0, 8) ?? '확인 안 됨';
const out = (url, cls, ...kids) => h('a' + cls, { href: url, target: '_blank', rel: 'noopener' }, ...kids);
const pct = (n, max) => `width:${max ? Math.max(n ? 1 : 0, (n / max) * 100) : 0}%`;
const mins = ({ min, max }) => { const a = Math.round(min / 60), b = Math.round(max / 60); return a === b ? `${b}분` : `${a}~${b}분`; };
const toList = (f, more = {}) => { Object.assign(ui.f, { how: '', place: '', ch: '', who: '', week: '', edit: false }, f); Object.assign(ui, { lf: { ...EMPTY_LF, ...more }, q: '', sel: null, item: null, peek: null }); ui.scroll.list = 0; setView('list'); };
const toCheck = () => { ui.check = ''; ui.scroll.check = 0; show('검수'); };

// ── 거르기: 「조치 필요」와 로드맵에만 건다
const RANGES = () => [['', '전체 기간'], ...(FREE ? [['free', `무료 1~${FREE}주`, 1, FREE], ['paid', `유료 ${FREE + 1}~${WEEKS}주`, FREE + 1, WEEKS]] : []), ['m1', '1~4주', 1, 4], ['pre', '데뷔 전 1~12주', 1, 12], ['act', '데뷔 뒤 13~108주', 13, WEEKS]];
const inRange = (w) => { const r = RANGES().find((x) => x[0] === st().wk); return !r?.[2] || (w >= r[2] && w <= r[3]); };
const fits = (x) => { const s = st(); return (!s.g || x.g === s.g) && (!s.area || x.area === s.area) && (!s.who || x.who.includes(s.who)) && (!s.wk || x.weeks.some(inRange)); };
const open = () => issues().filter((x) => fits(x) && ['new', 'sent'].includes(stageOf(x)));
function filters() {
  const s = st(), sel = (key, label, opts) => h('select', { 'aria-label': label, onchange: (ev) => set({ [key]: ev.target.value }) }, opts.map(([v, t]) => h('option', { value: v, selected: s[key] === v }, t)));
  const on = s.wk || s.who || s.area || s.g, mine = changes().length;
  return h('div.ds-filters', {}, sel('wk', '기간', RANGES()), sel('who', '멤버', [['', '모든 멤버'], ...MEMBERS.map((m) => [m.id, m.name])]), sel('area', '분야', [['', '모든 분야'], ...AREAS.map((a) => [a, a])]), sel('g', '등급', [['', '모든 등급'], ...Object.entries(GRADES)]),
    on && h('button.btn.soft', { onclick: () => set({ wk: '', who: '', area: '', g: '' }) }, '거르기 풀기'),
    h('p', {}, on ? '「조치 필요」와 로드맵에만 적용돼요 · ' : '', mine ? `내 변경 ${mine}개를 넣어 계산 · ` : '', `마지막 반영본 ${short(D.sha)}${D.at ? ` · ${kst(D.at)}` : ''}`));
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
    card('원고 검수', '미측정', '', '승인 기록이 없어요', () => toast('이벤트마다 초안 · 검수 · 승인을 적는 칸이 아직 없어요. 칸이 생기면 여기서 세요.'), true),
    cg ? card('그림 연결', cg.reduce((n, k) => n + (k['연결'] ?? 0), 0), ` / ${pics}`, '그림 목록 기준', 'cg.html') : card('그림 연결', '미측정', '', '그림 목록을 읽지 못했어요', 'cg.html', true),
    card('저장 오류', errors, '건', errors ? '고쳐야 올릴 수 있어요' : '자료 검사 통과', toCheck),
    card('검토 필요', review, '건', '기획 판단을 기다려요', () => set({ all: true, stage: 'new', g: 'P2', id: null, week: null })),
    card('단위 · 화면 검사', JOB[game.state][1].replace(/^\W /, ''), '', game.at ? `${short(game.sha)} · ${kst(game.at)}` : 'GitHub 기록', game.url ?? actions('game-check.yml'), game.state !== 'ok'),
    live ? card('마지막 배포', kst(live.at).slice(6), '', `${kst(live.at).slice(0, 5)} · ${short(live.sha)}`, live.url) : card('마지막 배포', '확인 못 함', '', 'GitHub 기록', actions('pages.yml'), true));
}

// ── 조치 필요
const tag = (g, long) => h('span.ds-tag.' + g, { title: GRADES[g] }, `${SIGN[g]} ${long ? GRADES[g] : g}`);
const pick = (x) => set({ id: x.id, week: null, text: false, ask: '', why: '' });
function send(list) {
  if (!list.length) return;
  copyText(list.map(brief).join('\n---\n\n'));
  for (const x of list) mark(x, { step: logOf(x.id).step ?? 'sent', state: '' });
  st().picks = [];
  toast(list.length > 1 ? `${list.length}건의 지시문을 복사했어요.` : '지시문을 복사했어요. 작업자에게 붙여 넣어 주세요.'); paint();
}
const row = (x, box) => h('div.ds-row' + (st().id === x.id ? '.on' : ''), {}, box && h('label.ds-ck', {}, h('input', { type: 'checkbox', checked: st().picks.includes(x.id), 'aria-label': `${x.title} 고르기`, onchange: (ev) => set({ picks: ev.target.checked ? [...st().picks, x.id] : st().picks.filter((k) => k !== x.id) }) })),
  h('button.ds-go', { onclick: () => pick(x) }, tag(x.g), h('b', {}, x.title), h('small', {}, x.where)), h('button.btn.line.ds-s', { 'aria-label': `${x.title} 지시문 복사`, onclick: () => send([x]) }, '지시문 복사'));
const sect = (name, sub, right, ...kids) => h('section.ds-sec', { 'aria-label': name }, h('header', {}, h('h2', {}, name), sub && h('small', {}, sub), right && h('span.r', {}, right)), ...kids);
function todo() {
  const l = open(), top = l.slice(0, 5);
  return sect('조치 필요', l.length > 5 ? `${l.length}건 가운데 5건` : `${l.length}건`, h('button.btn.line.ds-s', { onclick: () => { ui.scroll.dash = 0; set({ all: true, id: null, week: null }); } }, '전체 보기'), h('div.ds-list', {}, top.map((x) => row(x)), !top.length && h('p.ds-none', {}, '이 범위에는 고칠 것이 없어요.')));
}
const STAGES = [['new', '새로 발견'], ['sent', '맡긴 것'], ['solved', '해결'], ['later', '나중에'], ['ok', '의도된 동작']];
const isLiveBuild = () => jobState('pages.yml', D).state === 'ok';
function inbox() {
  const s = st(), all = issues().filter(fits), done = solved(isLiveBuild()), n = (k) => (k === 'solved' ? done.length : all.filter((x) => stageOf(x) === k).length), l = s.stage === 'solved' ? [] : all.filter((x) => stageOf(x) === s.stage), picked = l.filter((x) => s.picks.includes(x.id)), p1 = l.filter((x) => x.g === 'P0' || x.g === 'P1');
  const save = () => { const a = h('a', { href: URL.createObjectURL(new Blob([`# DEBUT 점검 보고서\n\n기준: main ${short(D.sha)}${D.at ? ` · ${kst(D.at)}` : ''}\n\n${l.map(brief).join('\n---\n\n')}`], { type: 'text/markdown' })), download: 'debut-점검-보고서.md' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  return h('div', {}, h('div.ds-inh', {}, iconBtn('back', '대시보드로', () => set({ all: false, id: null }), 'btn.sq'), h('h2', {}, '조치 필요 전체'),
    h('div.ds-seg', { role: 'group', 'aria-label': '처리 단계' }, STAGES.map(([k, t]) => h('button' + (s.stage === k ? '.on' : ''), { 'aria-pressed': String(s.stage === k), onclick: () => set({ stage: k, picks: [], id: null }) }, `${t} ${n(k)}`))),
    h('span.sp'), h('button.btn.line.ds-s', { disabled: !picked.length, onclick: () => send(picked) }, picked.length ? `고른 ${picked.length}건 복사` : '고른 것 복사'), h('button.btn.line.ds-s', { disabled: !p1.length, onclick: () => send(p1) }, 'P0 · P1 복사'), h('button.btn.line.ds-s', { disabled: !l.length, onclick: save }, '보고서 받기')),
  h('div.ds-list', {}, s.stage === 'solved' ? done.map((x) => h('div.ds-row', {}, h('div.ds-go', {}, h('span.ds-tag.ok', {}, '✓ 해결'), h('b', {}, x.title), h('small', {}, x.note)))) : l.map((x) => row(x, true)), !(s.stage === 'solved' ? done : l).length && h('p.ds-none', {}, '여기에는 아직 없어요.')));
}

// ── 문제 하나
const STEP = ['발견', '지시문 복사', '작업 완료 보고', '재검사 통과', '게임 반영'];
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
  const s = st(), r = logOf(x.id), stage = stageOf(x), at = r.step === 'done' ? 2 : r.step ? 1 : 0, [name, go, why] = wayOf(x), src = /^[\w.-]+(\/[\w.-]+)*\.\w+$/.test(x.src) && x.src;
  const lines = (t) => t.split('\n').map((l) => h('span.ds-l', {}, l));
  const decide = (state, label) => h('button.btn.line', { 'aria-expanded': String(s.ask === state), onclick: () => set({ ask: s.ask === state ? '' : state, why: '' }) }, label);
  return [h('div.ds-ph', {}, tag(x.g, true), h('span.ds-tag', {}, x.area), stage === 'ok' ? h('span.ds-tag.ok', {}, '✓ 의도된 동작') : stage === 'later' && h('span.ds-tag', {}, '나중에'), iconBtn('x', '닫기', () => set({ id: null }))), h('h2', {}, x.title), h('small', {}, x.where),
    h('ol.ds-steps', { 'aria-label': '처리 단계' }, STEP.map((t, i) => h('li' + (i <= at ? '.on' : ''), i === at ? { 'aria-current': 'step' } : {}, t))),
    h('dl', {}, h('dt', {}, '영향'), h('dd', {}, x.effect), h('dt', {}, '원인'), h('dd', {}, h('span.ds-tag.ok', {}, '✓ 확인됨'), lines(x.sure), x.guess && [h('span.ds-tag.P1', {}, '? 추정'), lines(x.guess)]), h('dt', {}, '고치는 법'), h('dd', {}, x.fix), h('dt', {}, '함께 바뀌는 것'), h('dd', {}, x.hit),
      x.ev.length > 0 && [h('dt', {}, '이벤트'), h('dd.ds-evs', {}, x.ev.slice(0, 6).map((id) => h('button.btn.line.ds-s', { disabled: !EV.has(id), onclick: () => openItem('이벤트', id) }, EV.get(id)?.title ?? id)), x.ev.length > 6 && h('small', {}, `외 ${x.ev.length - 6}개`))],
      h('dt', {}, '지표'), h('dd', {}, x.metric), h('dt', {}, '검사한 버전'), h('dd', {}, `${short(D.sha)}${changes().length ? ' + 내 변경' : ''} · 다시 검사하는 곳 ${x.test}`),
      (r.why || r.at) && [h('dt', {}, '내 기록'), h('dd', {}, `${kst(new Date(r.at).toISOString())}${r.why ? ` · ${r.why}` : ''}`)]),
    h('button.btn.main.ds-main', { onclick: () => send([x]) }, '수정 지시문 복사'),
    h('div.ds-acts', {}, typeof go === 'string' ? out(go, '.btn.line', name) : h('button.btn.line', { disabled: !go, onclick: go }, name), src && out(`${REPO}/blob/main/${src}`, '.btn.line', '원본 보기'),
      h('button.btn.line', { onclick: () => { const now = issues().find((y) => y.id === x.id); toast(now ? `${changes().length ? '내 변경을 넣어' : '지금 버전으로'} 다시 봤어요. 아직 남아 있어요.` : '다시 봤어요. 이제 없어요.'); readGit(repaint, true); } }, '다시 검사'),
      r.step === 'sent' && h('button.btn.line', { onclick: () => { mark(x, { step: 'done' }); paint(); } }, '작업 끝남'),
      stage === 'ok' || stage === 'later' ? h('button.btn.line', { onclick: () => { mark(x, { state: '', why: '' }); paint(); } }, '다시 열기') : [decide('later', '나중에 검토'), decide('ok', '의도된 동작')]),
    s.ask && h('form.ds-why', { onsubmit: (ev) => { ev.preventDefault(); if (!s.why.trim()) return toast('까닭을 적어 주세요.'); mark(x, { state: s.ask, why: s.why.trim() }); set({ ask: '', why: '', id: s.all ? x.id : null }); } }, h('input', { type: 'text', value: s.why, placeholder: s.ask === 'ok' ? '의도한 까닭' : '나중에 보는 까닭', 'aria-label': '까닭', maxLength: 200, oninput: (ev) => { s.why = ev.target.value; } }), h('button.btn.main', {}, '남기기')),
    h('p.ds-note', {}, why, ' 처리 기록은 이 브라우저에만 남아요.'),
    h('button.btn.line.ds-s', { 'aria-expanded': String(s.text), onclick: () => set({ text: !s.text }) }, s.text ? '지시문 접기' : '지시문 보기'), s.text && h('pre', { tabIndex: 0 }, brief(x))];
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
  const t = sum(), top = Math.max(...KINDS.map((k) => t.kinds[k].live));
  return sect('콘텐츠 제작 진행률', '이벤트 하나는 한 줄에만 세요', null, table(['콘텐츠', '계획', '작성', '게임 연결', '', '연결 안 됨', '검수'], [...KINDS.map((k) => { const { n, live } = t.kinds[k]; return tr([k, na(), link(comma(n), () => toList({}, { kind: k })), comma(live), h('div.ds-bar', { style: pct(live, top) }), n - live ? `옛 저장용 ${n - live}` : '0', na()]); }), tr(['합계', na(), comma(t.total), comma(t.live), '', comma(t.total - t.live), na()], '.ds-sum')], '.made'),
    h('p.ds-note', {}, '계획과 검수는 상태를 적는 칸이 없어 비율을 만들지 않았어요.', D.drafts ? ` 초안인 팀원 관계 공통 장면 ${D.drafts}편은 이벤트로 등록되지 않아 이 표에 없어요.` : ''));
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
function members() {
  const p = sum().people, by = [...p].sort((a, b) => b.lines - a.lines);
  return sect('멤버별 콘텐츠', '모든 갈래를 더한 수', null, table(['멤버', '등장', '말하는 이벤트', '대사', '혼자 나옴', 'LINK', '그림'], p.map((m) => tr([NAME[m.id], link(comma(m.events), () => toList({ who: m.id }, { noold: true })), comma(m.spoke), `${comma(m.lines)}줄`, comma(m.solo), comma(m.link), D.cg ? comma(D.cg.member[m.id] ?? 0) : na()]))),
    h('p.ds-note', {}, `대사는 ${NAME[by[0].id]} ${comma(by[0].lines)}줄, ${NAME[by.at(-1).id]} ${comma(by.at(-1).lines)}줄로 가장 많고 적어요. 의도한 차이일 수 있어 검토 후보로만 봐요.`));
}
const balance = () => { const b = D.notes.balance; return sect('게임 밸런스', `${b.at} 자동 플레이 · 방식마다 ${b.runs}판`, null, table(['진행 방식', '첫 월말', '둘째 월말', '데뷔'], b.rows.map(([n, ...v]) => tr([n, ...v.map((k) => `${k} / ${b.runs}`)]))), h('p.ds-note', {}, '첫 시도에 통과한 판 수예요. 그 뒤 버전에서는 다시 재지 않았어요. 이탈률과 엔딩별 도달률은 미측정이에요.')); };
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
  const l = issues(), done = solved(isLiveBuild()).length;
  return sect('검토 · 수정 요청', '이 브라우저에서 처리한 것', null, table(['단계', '건수'], STAGES.map(([k, t]) => tr([t, link(`${k === 'solved' ? done : l.filter((y) => stageOf(y) === k).length}건`, () => { ui.scroll.dash = 0; set({ all: true, stage: k, id: null, week: null, g: '', area: '', who: '', wk: '' }); })]))), h('p.ds-note', {}, '맡긴 것은 고쳐진 것이 아니에요. 다시 검사해 목록에서 사라져야 해결로 바뀌어요.'));
}

function dashPage(box) {
  const s = st(), pane = s.id && issues().find((y) => y.id === s.id), was = $('.ds-pane', box), top = was?.dataset.k === String(s.id ?? s.week) ? was.scrollTop : 0;
  const body = s.all ? inbox() : [cards(), h('div.ds-cols', {}, h('div', {}, road(), progress()), h('div', {}, todo(), checks())), h('div.ds-two', {}, density(), members(), balance(), links(), assets(), recent(), left(), asked())];
  const page = h('div.ds', { onscroll: () => { ui.scroll.dash = page.scrollTop; } }, filters(), h('main', {}, body));
  const side = pane ? issuePane(pane) : s.week && weekPane(s.week);
  box.replaceChildren(page, ...(side ? [h('aside.ds-pane', { 'aria-label': pane ? '문제 상세' : '주차 상세', 'data-k': String(s.id ?? s.week) }, side)] : []));
  page.scrollTop = ui.scroll.dash ?? 0; if (side) $('.ds-pane', box).scrollTop = top;
  readGit(() => ui.page === '대시보드' && repaint());
}
addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && ui.page === '대시보드' && (st().id || st().week) && !$('.savepop')) set({ id: null, week: null }); });

export { dashPage };
