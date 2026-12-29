// 대시보드의 「대조」: 기획과 게임 값 · 안 쓰는 파일 · 열린 PR끼리 겹치는 곳. 셋 다 읽기만 하고 고치거나 지우지 않는다.
import { DATA } from './data.mjs';
import { comma, h, toast } from './dom.mjs';
import { ui } from './state.mjs';
import { EV } from './model.mjs';
import { openItem } from './database.mjs';
import { changes, copyText } from './changes.mjs';
import { REPO } from './github.mjs';
import { NAMES, clash, clashOf, readClash } from './pr-clash.mjs';
import { repaint } from './frame.mjs';

const P = DATA.dash?.plan, A = DATA.dash?.assets;
const out = (url, text) => h('a.ds-a', { href: url, target: '_blank', rel: 'noopener' }, text);
const at = (file, line) => out(`${REPO}/blob/main/${file}${line ? `#L${line}` : ''}`, `${file.split('/').slice(-2).join('/')}${line ? `:${line}` : ''}`);
const copy = async (text) => toast(await copyText(text) ? '지시문을 복사했어요. 작업자에게 붙여 넣어 주세요.' : '복사하지 못했어요. 브라우저의 복사 권한을 확인해 주세요.');
const more = (name, n, ...kids) => h('details.da-more', {}, h('summary', {}, name, h('small', {}, `${comma(n)}개`)), ...kids);

// ── 기획 대조
const VERDICT = { doc: ['bad', '문서가 달라요'], judge: ['P2', '정해 주세요'], none: ['', '적힌 문서 없음'], ok: ['ok', '✓ 같아요'] };
const planBrief = (r) => [`# [DEBUT 기획 대조] ${r.name}`, '', `- 게임 값: ${r.real ?? '못 읽음'} (${r.from}, ${r.state ?? '상태 없음'})`, `- 최신 결정: ${r.dec ? `${r.dec} · ${r.decState}` : '연결된 결정 없음'}`, ...r.docs.map((d) => `- 문서: ${d.file}${d.line ? `:${d.line}` : ''} → ${d.says ?? '값을 못 찾음'}${d.ok ? '' : ' (다름)'}`), ...(r.ask ? ['', r.ask] : []), '', '최신 결정을 먼저 확인하고, 결정과 게임 값이 같으면 문서를 고쳐 주세요. 결정과 게임 값이 다르면 고치지 말고 먼저 물어봐 주세요.', '고친 뒤 이벤트 맵을 다시 만들면 이 줄이 「같아요」로 바뀌어야 해요.', ''].join('\n');
function planPart({ sect, table, tr }) {
  if (!P) return sect('기획 대조', '', null, h('p.ds-none', {}, '문서를 읽지 못해 미측정이에요.'));
  const rows = [...P.rows].sort((a, b) => Object.keys(VERDICT).indexOf(a.verdict) - Object.keys(VERDICT).indexOf(b.verdict)), n = (k) => rows.filter((r) => r.verdict === k).length;
  const cells = (r) => tr([[h('b', {}, r.name), h('small', {}, r.group)], [r.real ?? '못 읽음', h('small', {}, r.state ?? '')], [r.dec ? h('span', { title: r.decState }, r.dec) : '없음'], [r.docs.length ? r.docs.map((d) => h('div', {}, at(d.file, d.line), ` ${d.says ?? '값을 못 찾음'}${d.ok ? '' : ' ✕'}`)) : '없음', r.ask && h('small.da-ask', {}, r.ask)], [h('span.ds-tag' + (VERDICT[r.verdict][0] && '.' + VERDICT[r.verdict][0]), {}, VERDICT[r.verdict][1]), (r.verdict === 'doc' || r.verdict === 'judge') && h('button.ds-a', { onclick: () => copy(planBrief(r)) }, '지시문 복사')]]);
  const head = [['항목'], ['게임 값'], ['결정'], ['문서에 적힌 값'], ['결과']], hot = rows.filter((r) => r.verdict === 'doc' || r.verdict === 'judge');
  return sect('기획 대조', `문서가 다름 ${n('doc') + P.stale.length} · 정할 것 ${n('judge')} · 같음 ${n('ok')} · 적힌 문서 없음 ${n('none')}`, null,
    hot.length ? table(head, hot.map(cells), '.da-t') : h('p.ds-none', {}, '문서와 게임 값이 다른 것이 없어요.'),
    P.stale.length > 0 && [h('h3', {}, '지난 무료 구간(4주차)이 남은 문서'), P.stale.map((x) => h('p.da-line', {}, at(x.file, x.line), ' ', x.text))],
    P.basis.length > 0 && more('근거로 적은 결정이 대체된 게임 값', P.basis.length, P.basis.map((x) => h('p.da-line', {}, h('b', {}, x.at), ' ', x.decs.join(' · ')))),
    more('같은 것과 적힌 문서가 없는 것', rows.length - hot.length, table(head, rows.filter((r) => !hot.includes(r)).map(cells), '.da-t')));
}

// ── 안 쓰는 파일
const isPic = (p) => /\.(webp|png|svg)$/.test(p), kb = (n) => (n >= 1024 ? `${(n / 1024).toFixed(1)}MB` : `${comma(n)}KB`), total = (l) => l.reduce((n, x) => n + x.kb, 0);
function assetPart({ sect }) {
  if (!A) return sect('안 쓰는 파일', '', null, h('p.ds-none', {}, '파일을 읽지 못해 미측정이에요.'));
  const line = (x) => h('p.da-line', {}, isPic(x.path) && h('img', { src: './' + x.path, alt: '', loading: 'lazy' }), h('span', {}, h('b', {}, x.path), h('small', {}, `${kb(x.kb)} · ${x.why}`)));
  const part = (name, l, note) => more(`${name} · ${kb(total(l))}`, l.length, h('p.ds-note', {}, note), l.map(line));
  const ask = () => copy(['# [DEBUT 파일 정리 요청]', '', '아래는 이름을 적은 코드와 자료를 찾지 못한 파일이에요. 지우기 전에 옛 저장과 준비 중인 화면에서 쓰는지 확인해 주세요. 확인하지 못한 것은 남겨 주세요.', '', ...A.unused.map((x) => `- game/public/${x.path} (${kb(x.kb)})`), ''].join('\n'));
  return sect('안 쓰는 파일', `파일 ${comma(A.total)}개 · ${comma(A.mb)}MB를 살폈어요. 자동으로 지우지 않아요.`, A.unused.length > 0 && h('button.btn.line.ds-s', { onclick: ask }, '정리 지시문 복사'),
    part('쓰는 곳을 못 찾음', A.unused, '코드와 자료 어디에도 이름이 없어요. 지울 후보예요.'),
    part('확인 필요', A.check, '코드가 이름을 이어 붙여 만들어서, 실제로 부르는지 글만 보고는 알 수 없어요.'),
    more('옛 저장에서만 씀', A.old.length, A.old.length ? A.old.map(line) : h('p.ds-note', {}, '지금은 없어요.')),
    more('내용이 똑같은 파일', A.same.length, A.same.length ? A.same.map((x) => h('p.da-line', {}, x.paths.join(' = '), ` · ${kb(x.kb)}`)) : h('p.ds-note', {}, '지금은 없어요.')),
    more('이름은 있는데 파일이 없음', A.broken.length, h('p.ds-note', {}, '아직 안 그린 그림이면 게임은 대신 쓸 그림을 보여 줘요. 그림을 넣거나 이름을 지우면 사라져요.'), A.broken.map((x) => h('p.da-line', {}, h('b', {}, x.path), h('small', {}, x.from.join(', '))))));
}

// ── 열린 PR끼리 겹침
const evName = (id) => EV.get(id)?.title ?? id;
const side = (s, prs) => { const p = prs.find((x) => x.no === s.no); return h('div.da-side', {}, out(p.url, `PR #${p.no}`), h('small', {}, p.title), s.units.slice(0, 12).map((u) => h('pre' + (u.sign === '+' ? '.add' : '.del'), {}, `${u.sign === '+' ? '+' : '−'} ${u.text}`)), s.units.length > 12 && h('small', {}, `그 밖에 ${s.units.length - 12}줄`)); };
const clashBrief = (x, prs) => [`# [DEBUT 작업 겹침] ${evName(x.ev)}`, '', `- 대상: ${x.ev}`, `- 겹치는 것: ${x.k ? NAMES[x.k] : '내가 고치는 이벤트'}`, '', ...x.sides.flatMap((s) => [`## PR #${s.no} ${prs.find((p) => p.no === s.no).title}`, ...s.units.map((u) => `${u.sign} ${u.text}`), '']), '먼저 병합할 PR을 정하고, 나중 PR은 최신 main에서 다시 맞춘 뒤 검사해 주세요.', ''].join('\n');
function clashPart({ sect, kst }) {
  const c = clash(), go = h('button.btn.line.ds-s', { disabled: c.busy, onclick: () => readClash(() => ui.page === '대시보드' && repaint()) }, c.busy ? '읽는 중' : !c.at ? '열린 PR 읽기' : c.left ? `남은 ${c.left}개 이어 읽기` : '다시 읽기');
  if (!c.at) return sect('작업 겹침', '', go, h('p.ds-none', {}, c.failed ? '지금은 GitHub에서 확인할 수 없어요. 조회 횟수가 차면 한 시간 안에 풀려요.' : '누르면 열린 PR이 고친 이벤트를 서로 견줘요.'));
  const prs = c.prs.filter((p) => p.files), { hit, note } = clashOf(prs, [...new Set(changes().map((x) => x.id).filter(Boolean))]), blind = prs.filter((p) => p.blind?.length);
  return sect('작업 겹침', `열린 PR ${c.prs.length}개 가운데 ${prs.length}개 대조 · ${kst(new Date(c.at).toISOString())}`, go,
    c.failed && h('p.ds-note', {}, '일부는 GitHub에서 읽지 못했어요. 잠시 뒤 이어 읽어 주세요.'),
    hit.length ? hit.map((x) => h('details.da-more', {}, h('summary', {}, h('span.ds-tag.bad', {}, x.k ? NAMES[x.k] : '내 변경'), h('b', {}, evName(x.ev)), h('small', {}, x.sides.map((s) => `#${s.no}`).join(' · '))), h('div.da-sides', {}, x.sides.map((s) => side(s, prs))), h('div.ds-acts', {}, EV.has(x.ev) && h('button.btn.line', { onclick: () => openItem('이벤트', x.ev) }, '이벤트 열기'), h('button.btn.line', { onclick: () => copy(clashBrief(x, prs)) }, '지시문 복사')))) : h('p.ds-none', {}, '같은 원고나 효과를 함께 고치는 PR이 없어요.'),
    note.length > 0 && more('참고 · 겹치지 않아요', note.length, note.map((x) => h('p.da-line', {}, h('b', {}, x.ev ? evName(x.ev) : x.file), h('small', {}, `${x.nos.map((n) => `#${n}`).join(' · ')} · ${x.why}`)))),
    blind.length > 0 && more('바뀐 줄을 못 읽은 PR', blind.length, blind.map((p) => h('p.da-line', {}, out(p.url, `PR #${p.no}`), ' ', p.blind.join(', ')))));
}
export const auditPage = (kit) => h('div.da', {}, clashPart(kit), planPart(kit), assetPart(kit));
