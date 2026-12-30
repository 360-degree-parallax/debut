// 대시보드 「생활 콘텐츠」: 108주 자동 플레이로 잰 밀도 · 안 나온 원고 · 새로 쓸 양. 셈은 life-count, 자료는 dash-108.json(여는 때 다시 돌리지 않는다).
// 근거 → 목록 → 고치기 또는 지시문 복사 → 다시 재기로 이어진다.
import { comma, h, iconBtn, toast } from './dom.mjs';
import { DATA, codeOf } from './data.mjs';
import { setWeek, ui } from './state.mjs';
import { EV } from './model.mjs';
import { setView } from './views.mjs';
import { openItem } from './database.mjs';
import { copyText } from './changes.mjs';
import { DEBUT } from './dash-count.mjs';
import { ALL, CAUSES, CUTS, GOALS, base, cut, grade, idle, lack, missed, mix, names, part, pieces, total, weeks } from './life-count.mjs';

const sign = (x) => (x > 0 ? '+' : x < 0 ? '−' : '') + String(Math.round(Math.abs(x) * 10) / 10);
const L = DATA.dash.life, one = (x) => (x === null || x === undefined ? null : String(Math.round(x * 10) / 10)), span = ([a, b]) => (a === b ? `${a}주` : `${a}~${b}주`);
const SHOW = { f: '처음 본 것', a: '다시 나온 것까지', d: '끝까지 본 것', made: '자료에 있는 것' };
const FIRST = { way: ALL, show: 'f', cut: '8-9', goal: 'plan', open: null, more: 8, text: '' };
const RUN = 'cd game\nnode tools/event-tool/play108/run.mjs --out <새 폴더> --seeds 10\nnode tools/event-tool/play108/sum.mjs --in <새 폴더> --csv <결과 폴더>';
const GUIDE = '00-bible/03-scenario.md와 AGENT-WORKFLOWS.md의 「초고 전 필수 원문과 문체 검수」';

/** 맡길 글. kind: write 새로 쓰기 · place 배치 · 기간 · cause 안 나온 까닭 */
function order({ kind, when, ch, need = '', ids = [], why = '' }) {
  const head = { write: '새 원고 쓰기', place: '있는 원고 다시 쓰기', cause: '안 나온 원고 고치기' }[kind], debut = when && when[0] > 12;
  return [`# ${head}${ch ? ` · ${ch}` : ''}${when ? ` · ${span(when)}` : ''}`, '', `근거: 108주 자동 플레이 ${L.v.runs}판(자료 ${L.v.sha.slice(0, 8)}). ${need}`.trim(), why && `까닭: ${why}`,
    when && `때: ${span(when)} · ${debut ? '대부분 데뷔 뒤(활동기와 공백기가 섞임)' : '데뷔 전, 12주차 평가까지'}`,
    ids.length > 0 && `대상 ${ids.length}편:\n${ids.slice(0, 40).map((id) => `- ${codeOf(id)} ${EV.get(id)?.title ?? id} (${id})`).join('\n')}${ids.length > 40 ? `\n- 그 밖에 ${ids.length - 40}편은 이벤트맵 대시보드에서 확인` : ''}`, '',
    kind === 'write' ? `할 일\n- 등장인물 · 앞 사건 · 발생 조건을 먼저 정하고, 플레이어가 안 한 활동을 했다고 쓰지 않기\n- 길이는 같은 채널의 승인 원고에 맞추고, 답에 따라 달라지는 갈래는 꼭 필요할 때만 두기\n- 위 대상과 같은 소재 피하기\n- ${GUIDE} 먼저 읽기` : '할 일\n- 원본 자료에서 기간 · 조건 · 앞 이벤트를 확인하고, 일부러 잠근 것은 그대로 두기\n- 글과 보상은 바꾸지 않기\n- 다른 주에서 사라지는 이벤트가 없는지 같은 시드로 견주기',
    '', '확인', '- node tools/event-tool/build.mjs --check', `- 같은 시드로 다시 재기:\n${RUN}`].filter((x) => x !== false && x !== '' || x === '').filter((x) => x !== undefined && x !== false).join('\n');
}

export function lifePage({ st, set, sect, table, tr, link, na, kst }) {
  if (!L) return h('p.ds-none', {}, '자동 플레이로 잰 기록이 없어 미측정이에요.');
  const s = (st().life = { ...FIRST, ...st().life }), to = (more) => set({ life: { ...st().life, ...more } }), num = (x, unit = '') => (x === null || x === undefined ? na() : one(x) + unit);
  const seg = (key, opts, label) => h('div.ds-seg', { role: 'group', 'aria-label': label }, Object.entries(opts).map(([k, t]) => h('button' + (s[key] === k ? '.on' : ''), { 'aria-pressed': String(s[key] === k), onclick: () => to({ [key]: k }) }, t)));
  const W = weeks(L, s.way), B = base(L, s.way), all = B.reduce((a, b) => a + b, 0), W89 = cut(L, s.way, '8-9'), miss = missed(L), sleep = idle(L), T = total(L, s.goal);
  const gone = Object.entries(miss).filter(([k]) => !['옛 저장 전용', '미측정', '그림 대기'].includes(k)).reduce((n, [, l]) => n + l.length, 0), spans = L.spans.map((x) => [x, part(L, s.way, x)]).filter(([, p]) => p);
  const known = spans.slice(1).filter(([, p]) => p.rate !== null), worst = known.find(([, p]) => p.rate < 50) ?? known.sort((a, b) => a[1].rate - b[1].rate)[0]; // 플레이어가 먼저 만나는 「우선 보완」 구간
  const wide = (...kids) => h('div.ds-wide', {}, ...kids), copy = async (t, what = '지시문을') => { if (await copyText(t)) toast(`${what} 복사했어요.`); else to({ text: t }); };
  const card = (name, big, unit, sub, go) => h('button.ds-card', { onclick: go }, h('span', {}, name), h('b', {}, big, unit && h('i', {}, unit)), h('small', {}, sub));
  const jump = (id) => () => document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: 'instant' });
  const sec = (id, ...a) => { const x = sect(...a); x.id = id; return x; };

  // 첫 줄: 고르기와 버전
  const fresh = L.fresh, head = h('div.lf-head', {}, h('select', { 'aria-label': '플레이 방식', onchange: (ev) => to({ way: ev.target.value }) }, names(L).map(([k, t]) => h('option', { value: k, selected: s.way === k }, t))),
    h('p', {}, h('b', {}, `자동 플레이 ${comma(L.v.runs)}판`), ` · 잰 버전 ${L.v.sha.slice(0, 8)} · ${kst(L.v.at)} `, h('span.ds-tag' + (fresh ? '.ok' : fresh === false ? '.P2' : ''), {}, fresh ? '✓ 지금 자료와 같음' : fresh === false ? '● 이전 버전 결과' : '? 버전 확인 못 함'), h('br'), h('small', {}, s.way === ALL ? '여섯 방식을 같은 무게로 평균 냈어요.' : L.ways[s.way].how)));
  const top = h('div.ds-cards.lf-cards', {},
    card('8주 → 9주', `${one(W89.all[0])} → ${one(W89.all[1])}`, '개', `한 주에 처음 보는 접점 · 줄어든 판 ${Math.round(W89.all[2] * 100)}%`, () => { to({ cut: '8-9' }); jump('lf-cut')(); }),
    worst ? card('먼저 채울 구간', span(worst[0]), '', `${one(worst[1].m)}개 · 1~2주의 ${worst[1].rate}%`, jump('lf-heat')) : card('먼저 채울 구간', '미측정', '', '', jump('lf-heat')),
    card('한 번도 안 나온 원고', comma(gone), '편', `미측정 ${comma(miss['미측정']?.length ?? 0)}편은 뺐어요`, jump('lf-why')),
    card('기간이 끝나 못 쓰는 원고', comma(sleep.reduce((n, x) => n + x[1], 0)), '편', '한 판에서 남는 수 · 다시 쓸 후보', jump('lf-pool')),
    card('새로 쓸 양(어림)', comma(T.n), '편', `9~12주 ${T.spans[2]}편 · ${GOALS[s.goal]}`, jump('lf-lack')));

  // ② 주차마다의 밀도
  const made = (c, w) => L.funnel[c].week[w], val = (c, w) => (s.show === 'made' ? made(c, w) : W[w][s.show][c]), peak = L.ch.map((_, c) => Math.max(...W.map((_, w) => val(c, w) ?? 0), .01));
  const tip = (w) => [`${w + 1}주 · 다 지낸 판 ${W[w].n}`, ...L.ch.map((n, c) => `${n} ${one(val(c, w)) ?? '미측정'}`), W[w].n ? `처음 보는 접점 합계 ${one(W[w].m)}` : ''].join('\n');
  const heat = h('div.lf-heat', {}, h('div.lf-names', {}, h('span', {}, '합계'), L.ch.map((n) => h('span', {}, n)), h('span', {})), h('div.lf-scroll', {}, h('div.lf-weeks', {}, W.map((x, w) => {
    const rate = all ? Math.round((x.m / all) * 100) : null, g = x.n ? grade(rate) : ['', '미측정'];
    return h('button' + (s.open?.week === w + 1 ? '.on' : ''), { title: tip(w), 'aria-label': `${w + 1}주, 합계 ${one(x.m) ?? '미측정'}개, ${g[1]}`, onclick: () => to({ open: { week: w + 1 }, text: '' }) },
      h('i.g.' + (g[0] || 'x'), { style: x.n ? `height:${Math.max(3, Math.round((Math.min(120, rate ?? 0) / 120) * 52))}px` : null }), L.ch.map((_, c) => { const v = val(c, w); return h('i', { style: v === null ? null : `--v:${Math.min(1, v / peak[c])}`, class: v === null ? 'none' : v === 0 ? 'zero' : '' }); }), h('span', {}, [1, 4, 8, 12].includes(w + 1) || (w + 1) % 12 === 0 ? String(w + 1) : ''));
  }))));
  const spanRows = spans.map(([r, p]) => { const [g, t] = grade(p.rate); return tr([h('b', {}, span(r)), h('b', {}, one(p.m)), p.rate === null ? na('기준 없음') : `${p.rate}%`, [h('span.ds-tag.' + (g || 'x'), {}, r[0] === 1 ? '기준' : t)], ...p.f.map((x) => num(x)), p.low === null ? h('span.ds-na', { title: '한 방식을 고르면 보여요' }, '–') : one(p.low), one(p.zero), comma(p.n)]); });
  const density = sec('lf-heat', '주차마다의 밀도', '한 판에서 한 주에 만나는 수', seg('show', SHOW, '무엇을 셀지'), heat,
    h('div.ds-legend', {}, h('span', {}, h('i.lf-k'), '진할수록 그 채널에서 많은 주'), h('span', {}, h('i.lf-zero'), '0개'), '맨 윗줄은 합계를 1~2주와 견준 높이예요. 초록 85% 이상, 파랑 70% 이상, 주황 50% 이상, 빨강은 그 아래예요. 주를 누르면 자세히 보여요.'),
    wide(table(['구간', '합계', '1~2주 대비', ['판정'], ...L.ch, '적은 판(P10)', '빈 날', '판'], spanRows)),
    h('p.ds-note', {}, `1주 ${one(W[0].m)}개, 2주 ${one(W[1].m)}개를 같은 무게로 평균 내 기준 ${one(all)}개로 잡았어요. 첫날 아침 한꺼번에 깔려 있는 ${one(W[0].open)}개를 빼면 기준은 ${one(all - W[0].open / 2)}개예요. 게임이 밤마다 자동으로 채우는 게시판 글은 9주부터 한 주 ${one(part(L, s.way, [9, 12])?.n ? W.slice(8, 12).reduce((n, x) => n + x.board, 0) / 4 : null) ?? '–'}개라 따로 두고 세지 않았어요. 화면을 열어 보는 것까지는 잴 수 없어 「확인」은 미측정이에요.`));

  // 8주 → 9주
  const K = CUTS[s.cut], x = cut(L, s.way, s.cut), row2 = (name, r, whole) => r && tr([name, ...[r[0], r[1]].map((v) => (whole ? comma(Math.round(v)) : one(v))), h(r[1] < r[0] ? 'b.lf-down' : 'b', {}, `${r[1] > r[0] ? '+' : r[1] < r[0] ? '−' : ''}${whole ? comma(Math.round(Math.abs(r[1] - r[0]))) : one(Math.abs(r[1] - r[0]))}`), r[0] ? `${sign(Math.round((r[1] / r[0] - 1) * 100))}%` : na('기준 없음'), `${Math.round(r[2] * 100)}%`]);
  const step = sec('lf-cut', '무료가 끝난 뒤 달라지는 것', `두 구간을 모두 지낸 같은 ${comma(x.n)}판끼리`, seg('cut', Object.fromEntries(Object.entries(CUTS).map(([k, [a, b]]) => [k, `${a} → ${b}`])), '견줄 구간'),
    wide(table(['', ...K, '차이', '비율', '줄어든 판'], [row2('처음 보는 접점', x.all), ...L.ch.map((n, c) => row2(n, x.ch[c])), row2('새 접점이 없는 날', x.zero), row2('고정 사건이 없는 날', x.hold), row2('답할 것', x.ask), row2('읽는 글자', x.chars, true), row2('자동 게시판 글(따로)', x.board)])));

  // ① 보유량 대비 소비량
  const F = L.funnel, runs = Object.values(L.ways).reduce((n, w) => n + w.runs, 0), cell = (n, d) => [comma(n), h('small', {}, d ? ` ${Math.round((n / d) * 100)}%` : '')];
  const funnel = sec('lf-funnel', '가진 원고 가운데 나온 것', `원고 번호 기준 · ${comma(runs)}판을 합쳐서`, null, wide(table(['채널', '등록', '연결', '기간 후보', '조건 충족(적어도)', '발생', '열람', '끝까지', '미측정'], F.map((f) => tr([f.name, comma(f.made), h('span', {}, cell(f.linked, f.made)), h('span', {}, cell(f.inTime, f.linked)), h('span', {}, cell(f.met, f.inTime)), h('span', {}, cell(f.out, f.inTime)), f.open || !f.dark ? h('span', {}, comma(f.open), f.dark ? h('small', {}, ` 모름 ${comma(f.dark)}`) : '') : na('미측정'), h('span', {}, cell(f.done, f.out)), f.blind ? link(comma(f.blind), () => to({ open: { why: '미측정' }, more: 40, text: '' })) : '0'])))),
    h('p.ds-note', {}, '%는 바로 앞 단계에서 넘어온 비율이고, 「발생」은 기간 후보로 나눠요. 조건을 채웠지만 밀린 원고는 게임이 남기지 않아 확인된 것만 셌어요. 「열람」은 자동 플레이가 실제로 연 것만 세고, 열지 않는 PULSE 같은 곳은 모름으로 따로 적어요. 글만 남는 팬 글은 첫 줄이 같은 원고로 찾았어요.'));

  // ③ 안 나온 까닭
  const causes = sec('lf-why', '한 번도 안 나온 까닭', '까닭을 누르면 원고가 보여요', null, h('div.ds-list.lf-why', {}, Object.entries(CAUSES).filter(([k]) => miss[k]).sort((a, b) => (a[0] === '미측정' || a[0] === '옛 저장 전용') - (b[0] === '미측정' || b[0] === '옛 저장 전용') || miss[b[0]].length - miss[a[0]].length).map(([k, fix]) => h('div.ds-row', {}, h('button.ds-go', { onclick: () => to({ open: { why: k }, more: 40, text: '' }) }, h('b', {}, k), h('span', {}, `${comma(miss[k].length)}편`), h('small', {}, fix))))),
    h('p.ds-note', {}, `${comma(runs)}판에서 못 봤다는 뜻이고, 절대 안 나온다는 뜻은 아니에요. 자료에 적힌 조건과 기간으로 나눈 1차 분류예요.`));

  // ④ 소진 예상
  const wayKeys = s.way === ALL ? Object.keys(L.ways) : [s.way], avg = (p, k) => { const l = wayKeys.map((w) => p.by[w]?.[k]).filter((v) => v !== null && v !== undefined); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : null; };
  const pool = sec('lf-pool', '언제 떨어지나', '같은 자리에서 꺼내 쓰는 원고 묶음', null, wide(table(['묶음', '가진 것', '한 판에서 쓴 것', '남는 것', '첫 공백', '마지막으로 나온 주', '다 쓴 판', ['상태']], L.pools.map((p) => { const used = avg(p, 'used'), gap = avg(p, 'gap'), last = avg(p, 'last'); return tr([link(p.name, () => to({ open: { pool: p.name }, more: 40, text: '' })), comma(p.stock), one(used), one(p.stock - used), gap === null ? '–' : `${Math.round(gap)}주`, last === null ? '–' : `${Math.round(last)}주`, `${Math.round((avg(p, 'out') ?? 0) * 100)}%`, [h('span.ds-tag' + ({ '공급 기간 종료': '.P1', '원고 소진': '.P1', '조건 잠김': '.P2' }[p.state] ?? ''), {}, p.state)]]); }))),
    h('p.ds-note', {}, '첫 공백은 두 주 이어서 새 원고가 안 나온 첫 주예요. 「공급 기간 종료」는 원고가 남았는데 나올 수 있는 날이 끝난 것이에요.'));

  // ⑤ 반복과 신선도
  const news = (p) => { const f = p.f.reduce((a, b) => a + b, 0), a = p.a.reduce((x, y) => x + y, 0); return a ? Math.round((f / a) * 100) : null; }, longest = wayKeys.map((w) => L.ways[w].longest);
  const again = sec('lf-again', '반복과 새로움', `새 접점이 없는 날이 가장 길게 이어진 길이 ${Math.min(...longest) === Math.max(...longest) ? longest[0] : `${Math.min(...longest)}~${Math.max(...longest)}`}일(판의 가운데 값)`, null,
    wide(table(['구간', '새로 보는 비율', '반복', '빈 날(한 주)'], spans.map(([r, p]) => { const n = news(p); return tr([span(r), n === null ? na() : `${n}%`, n === null ? na() : `${100 - n}%`, `${one(p.zero)}일`]); }))),
    h('h3', {}, '자주 되풀이되는 것'), wide(table([['원고'], '한 판에 나온 날', '가장 짧은 간격', '보통 간격', '나온 판'], L.again.slice(0, s.open?.again ? 60 : 8).map((r) => tr([EV.has(r.id) ? link(EV.get(r.id).title, () => openItem('이벤트', r.id)) : [`${L.ch[r.ch]} · 자동으로 만든 글`], `${one(r.n)}일`, `${r.min}일`, `${r.gap}일`, comma(r.runs)])))),
    L.again.length > 8 && h('button.btn.line.ds-more', { onclick: () => to({ open: s.open?.again ? null : { again: true } }) }, s.open?.again ? '접기' : `더 보기 · ${L.again.length - 8}개 남음`), h('p.ds-note', {}, '이름만 바뀐 같은 글은 한 원고로 봤어요. 소재가 비슷한 글은 사람이 봐야 해요.'));

  // ⑥ 선택 부담
  const tired = sec('lf-load', '선택 부담', '읽기 55 · 선택 답변 30 · 결정 15를 견줄 값으로 봤어요', null, wide(table(['구간', ['읽기 · 선택 답변 · 결정'], '읽기', '선택 답변', '결정', '답한 것', '하루에 겹친 결정', '쌓인 미답'], spans.map(([r, p]) => { const m = mix(p); return tr([span(r), [m ? h('div.lf-mix', { role: 'img', 'aria-label': `읽기 ${m[0]}%, 선택 답변 ${m[1]}%, 결정 ${m[2]}%` }, m.map((v, i) => h('i.m' + i, { style: `flex:${v}` }, v >= 8 ? String(v) : ''))) : na()], one(p.read), one(p.reply), one(p.decide), one(p.said), one(p.busy), one(p.wait)]); }))),
    h('p.ds-note', {}, '결정은 답에 따라 값이나 다음 이야기가 달라지는 것이에요. 겹친 결정은 그 구간에서 가장 많은 주의 평균이에요.'));

  // ⑦ 새로 쓸 양
  const Lk = lack(L, s.way, s.goal), rows = Lk.flatMap((l, i) => l.map((v, c) => ({ ...v, r: L.spans[i + 1], c, i }))).filter((v) => v.lack >= .5).sort((a, b) => (b.r[0] === 9) - (a.r[0] === 9) || b.net / (b.r[1] - b.r[0] + 1) - a.net / (a.r[1] - a.r[0] + 1)), t = L.tries.at(-1);
  const range = (p) => (p === null ? na('환산 보류') : p[0] === p[1] ? comma(p[0]) : `${comma(p[0])}~${comma(p[1])}`), key = (v) => `${v.i}-${v.c}`;
  const need = sec('lf-lack', '새로 써야 할 양', `어림 ${comma(T.n)}편 · 여섯 방식의 부족을 더하지 않고 가운데 값만 썼어요`, null, h('div.lf-goal', {}, seg('goal', GOALS, '목표')),
    wide(table(['구간', ['채널'], '목표', '잰 값', '부족', '있는 원고로 회복', '남는 부족', '새 원고(편)'], rows.slice(0, s.more).map((v) => tr([span(v.r), [link(L.ch[v.c], () => to({ open: { lack: key(v) }, text: '' }))], one(v.goal), one(v.now), one(v.lack), v.back === null ? na('미검증') : one(v.back), h('b', {}, one(v.net)), range(pieces(L, v.c, v.net))])))),
    rows.length > s.more && h('button.btn.line.ds-more', { onclick: () => to({ more: s.more + 30 }) }, `더 보기 · ${rows.length - s.more}줄 남음`), !rows.length && h('p.ds-none', {}, '이 목표에서는 부족한 곳이 없어요.'),
    h('p.ds-note', {}, t ? `회복은 원고를 새로 쓰지 않고 「${L.tries.map((y) => y.name).join('」, 「')}」를 차례로 겹쳐 본 실험(${t.runs}판, 같은 시드)의 결과예요. 실험은 ${t.until ?? 52}주까지만 돌려 그 뒤는 미검증이에요. ` : '회복 실험이 없어 미검증이에요. ', '접점은 구간을 다 더한 수예요. 편수는 한 편이 한 판에서 실제로 나온 비율로 나눈 어림이고, 근거가 적은 채널은 환산하지 않았어요.'));

  return [head, top, density, step, need, h('div.ds-two', {}, causes, pool, funnel, h('div', {}, tired, again)), h('p.ds-note', {}, '다시 재려면 ', h('button.ds-a', { onclick: () => copy(RUN, '재는 명령을') }, '명령 복사'), '. 화면을 열 때는 저장된 결과만 읽어요.')];
}

/** 오른쪽 자세히 */
export function lifePane({ st, set, table, tr, na }) {
  const s = st().life, o = s?.open; if (!L || !o || o.again) return null;
  const to = (more) => set({ life: { ...st().life, ...more } }), close = () => to({ open: null, text: '' }), head = (tag, title) => [h('div.ds-ph', {}, h('span.ds-tag', {}, tag), iconBtn('x', '닫기', close)), h('h2', {}, title)];
  const send = (t) => h('button.btn.main.ds-main', { onclick: async () => { if (await copyText(t)) toast('지시문을 복사했어요. 작업자에게 붙여 넣어 주세요.'); else to({ text: t }); } }, '지시문 복사');
  const text = (t) => [h('button.btn.line.ds-s', { 'aria-expanded': String(!!s.text), onclick: () => to({ text: s.text ? '' : t }) }, s.text ? '지시문 접기' : '지시문 보기'), s.text && h('pre', { tabIndex: 0 }, t)];
  const list = (ids, note) => [h('div.ds-list', {}, ids.slice(0, s.more).map((id) => h('div.ds-row', {}, h('button.ds-go', { onclick: () => openItem('이벤트', id) }, h('span.ds-tag', {}, codeOf(id)), h('b', {}, EV.get(id)?.title ?? id), h('small', {}, [EV.get(id)?.when, note?.(id)].filter(Boolean).join(' · '))))), !ids.length && h('p.ds-none', {}, '해당하는 원고가 없어요.')), ids.length > s.more && h('button.btn.line.ds-more', { onclick: () => to({ more: s.more + 100 }) }, `더 보기 · ${comma(ids.length - s.more)}편 남음`)];
  // 바로 써 볼 수 있는 것(날짜만 끝났거나 차례에 밀린 것)을 앞에, 조건 · 앞 이벤트를 고쳐야 하는 것을 뒤에
  const rank = (x) => ({ '기간이 짧거나 끝남': 0, '다른 원고와 경쟁': 1 }[x] ?? 2);
  const unseen = (r, c) => Object.entries(L.items).filter(([id, x]) => typeof x === 'string' && !['미측정', '옛 저장 전용', '그림 대기', '멤버가 남아 있어 안 나옴'].includes(x) && EV.has(id) && (c === undefined || L.seat[id] === c) && within(EV.get(id), r, rank(x) === 0)).sort((a, b) => rank(a[1]) - rank(b[1])).map(([id]) => id);
  const cal = (w) => h('button.btn.line', { onclick: () => { setWeek(w); ui.scroll.week = 0; setView('week'); } }, '캘린더에서 열기');
  if (o.week) {
    const w = o.week, x = weeks(L, s.way)[w - 1], B = base(L, s.way), all = B.reduce((a, b) => a + b, 0), rate = x.n && all ? Math.round((x.m / all) * 100) : null, [g, t] = x.n ? grade(rate) : ['', '미측정'], ids = unseen([w, w]);
    const t2 = order({ kind: 'place', when: [w, w], ids, need: `한 주에 처음 보는 접점 ${one(x.m) ?? '미측정'}개, 1~2주의 ${rate ?? '–'}%.` });
    return [head(names(L).find(([k]) => k === s.way)[1], `${w}주`), h('p', {}, h('span.ds-tag.' + (g || 'x'), {}, t), x.n ? ` 처음 보는 접점 ${one(x.m)}개 · 1~2주의 ${rate}% · 새 접점 없는 날 ${one(x.zero)}일` : ' 이 주까지 간 판이 없어요.'), x.p && h('small', {}, `적은 판 ${one(x.p[0])} · 가운데 ${one(x.p[1])} · 많은 판 ${one(x.p[2])}`),
      table(['채널', '잰 값', '1~2주', '차이'], L.ch.map((n, c) => tr([n, x.f[c] === null ? na() : one(x.f[c]), one(B[c]), x.f[c] === null ? '' : sign(x.f[c] - B[c])]))), h('div.ds-bar', {}, send(t2)), h('div.ds-acts', {}, cal(w)), text(t2), h('h3', {}, `이 주에 쓸 만한 안 나온 원고 ${comma(ids.length)}편`), list(ids, (id) => L.items[id])];
  }
  if (o.why) { const ids = missed(L)[o.why] ?? [], t = order({ kind: 'cause', ids, why: `${o.why}. ${CAUSES[o.why]}` }); return [head('안 나온 까닭', o.why), h('p', {}, CAUSES[o.why]), h('div.ds-bar', {}, send(t)), text(t), h('h3', {}, `원고 ${comma(ids.length)}편`), list(ids)]; }
  if (o.pool) {
    const p = L.pools.find((x) => x.name === o.pool), ids = p.ids ?? [], t = order({ kind: p.state === '공급 기간 종료' ? 'place' : 'cause', ch: p.name, ids, need: `${p.stock}편 가운데 모든 판에서 안 나온 것 ${p.never}편. 상태: ${p.state}.` });
    return [head(p.state, p.name), table(['방식', '한 판에서 쓴 것', '첫 공백', '마지막 주'], Object.entries(p.by).map(([k, x]) => tr([L.ways[k].name, one(x.used), x.gap === null ? '–' : `${Math.round(x.gap)}주`, x.last === null ? '–' : `${Math.round(x.last)}주`]))), h('div.ds-bar', {}, send(t)), text(t), h('h3', {}, `모든 판에서 안 나온 원고 ${ids.length}편`), list(ids, (id) => (typeof L.items[id] === 'string' ? L.items[id] : ''))];
  }
  if (o.lack) {
    const [i, c] = o.lack.split('-').map(Number), r = L.spans[i + 1], v = lack(L, s.way, s.goal)[i][c], n = pieces(L, c, v.net), ids = unseen(r, c), say = `목표(${GOALS[s.goal]}) ${one(v.goal)}회 · 잰 값 ${one(v.now)}회 · 부족 ${one(v.lack)}회${v.back === null ? '' : ` · 있는 원고로 회복 ${one(v.back)}회`} · 남는 부족 ${one(v.net)}회.`;
    const write = order({ kind: 'write', when: r, ch: L.ch[c], need: `${say} 새 원고 어림 ${n ? n.join('~') + '편' : '환산 보류'}.` }), place = order({ kind: 'place', when: r, ch: L.ch[c], ids, need: say });
    return [head(span(r), L.ch[c]), h('dl', {}, [['목표', `${one(v.goal)}회(구간 합)`], ['잰 값', `${one(v.now)}회`], ['부족', `${one(v.lack)}회`], ['있는 원고로 회복', v.back === null ? na('미검증') : `${one(v.back)}회`], ['남는 부족', `${one(v.net)}회`], ['새 원고', n ? `${n[0] === n[1] ? n[0] : n.join('~')}편` : na('환산 보류')]].map(([a, b]) => [h('dt', {}, a), h('dd', {}, b)])),
      h('div.ds-bar', {}, h('button.btn.main.ds-main', { onclick: async () => { if (await copyText(write)) toast('집필 지시문을 복사했어요.'); else to({ text: write }); } }, '집필 지시문 복사')), h('div.ds-acts', {}, h('button.btn.line', { onclick: async () => { if (await copyText(place)) toast('배치 지시문을 복사했어요.'); else to({ text: place }); } }, '있는 원고 쓰기 지시문'), cal(r[0]), h('button.btn.line', { onclick: async () => { if (await copyText(RUN)) toast('재는 명령을 복사했어요.'); else to({ text: RUN }); } }, '다시 재는 명령')),
      text(write), h('h3', {}, `먼저 써 볼 안 나온 원고 ${ids.length}편`), list(ids, (id) => L.items[id])];
  }
  return null;
}
/** 그 구간에 나올 수 있는가. late = 날짜가 이미 끝난 것도 기간을 늘리면 되므로 넣는다 */
function within(v, [a, b], late) {
  const after = /데뷔 (\d+)일 뒤/.exec(v.when ?? ''), [x, y] = v.day ?? [after ? DEBUT + +after[1] : null];
  return x === null || x === undefined || x <= b * 7 - 1 && (late || !v.day || (y ?? x) >= (a - 1) * 7);
}
