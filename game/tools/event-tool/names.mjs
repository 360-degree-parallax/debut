// 갈래들이 함께 쓰는 이름표와 작은 도구. 게임에 있는 이름은 게임에서 가져온다.
import { core, data, seatOf } from './load.mjs';
import { it, v as val, whoId } from './val.mjs';

const { labels, manager } = core;
const swap = (o) => Object.fromEntries(Object.entries(o).map(([a, b]) => [b, a]));
export const NAME = { T01: '표승재', T02: '진태건', T03: '남도하', T20: '안준희' };
export const IDS = Object.keys(NAME), ID = swap(NAME);
export const SHORT = Object.fromEntries(Object.values(NAME).flatMap((n) => [[n.slice(1), n], [n[1], n]])); // 승재 · 승 → 표승재
export const SKILL = manager.SKILL_NAME, APT = manager.APT_NAME, GROW = { ...labels.SKILL_LABEL, weakest: '가장 약한 쪽' };
export const TASK = { ...Object.fromEntries(data('tasks').tasks.map((t) => [t.id, t.name])), practice_group: '단체 연습', rest_dorm: '숙소에서 쉼', rest_out: '밖에서 쉼' };
export const WEEK = '월화수목금토일', NTH = ['첫 소식', '두 번째 소식', '그 뒤 소식'];

// ── 글
export const josa = core.josa.josa, jo = (w, pair) => w + josa(w.replace(/[^가-힣0-9]+$/, ''), pair);
export const given = (id) => NAME[id].slice(1);
export const uniq = (a) => [...new Set(a)];
export const clip = (t, n = 26) => { const s = blank(t).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n).trim() + '…' : s; };
export const quote = (t, n = 34) => `“${clip(t.replace(/^[“"]|[”"]$/g, ''), n)}”`;
export const num = (v) => (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v).toLocaleString('ko-KR', { maximumFractionDigits: 3 });
export const won = (v) => (v < 0 ? '−' : '+') + (Math.abs(v) >= 1e4 ? (Math.abs(v) / 1e4).toLocaleString('ko-KR') + '만' : Math.abs(v).toLocaleString('ko-KR')) + '원';

/** 누가 될지 정해지지 않은 자리. 게임이 채우는 {칸}을 읽을 수 있는 말로 바꾼다 */
const FEED = data('feed'), NHF = core.rival.fixedRival({ opening: { flow: 'fixed4' } }, { opening: { fixed4Schedule: {} } }); // 새 저장의 라이벌은 늘 NHF
const BLANK = {
  상대: '상대 멤버',
  이름: '○○', 이름A: '○○', 이름B: '△△', A: '○○', B: '△△', 닉: '○○', 곡: '○○', 앨범: '○○', 콘셉트: '○○', 날짜: '○', '남은 날': '○', '곡 목록': '01 ○○  /  02 △△', 축: '실력', 유형: '메인 보컬', 업무: '연습', 출신: '연습생 출신',
  그룹: '우리 팀', 회사: data('start-ui').office, 라이벌: NHF.name, 라이벌멤버: NHF.members[0], 라이벌회사: FEED.rivalCompany, 기자: FEED.reporter, 무대: FEED.shows[0],
};
const holes = (t, value) => t.replace(/\{([^{}":\n]{1,14})(?::([^{}"]+))?\}/g, (m, k, pair) => { const v = value(k); return v == null ? m : pair ? jo(v, pair) : v; });
/** 아는 칸만 채운다. 남은 칸은 build.mjs가 blank로 채운다(자료에 그대로 있어 고칠 수 있는 글은 칸을 남긴다) */
export const fill = (t, vars = {}) => holes(t, (k) => vars[k]);
export const blank = (t) => smooth(holes(t, (k) => BLANK[k]));
/** 받침 없는 말로 채운 자리 뒤의 조사: 그 멤버이 → 그 멤버가 */
export const smooth = (t) => t.replace(/(멤버|[○△])(이|은|을|과|아)(?=\s)/g, (_, w, j) => w + { 이: '가', 은: '는', 을: '를', 과: '와', 아: '야' }[j]);

/** 한 갈래의 이벤트를 모은다. order가 없으면 같은 가지에 넣은 차례 */
export function bag() {
  const have = new Map(), n = {};
  const put = (e) => {
    if (have.has(e.id)) throw Error('겹친 id ' + e.id);
    const k = [e.area, e.lane, e.sub].join('|');
    n[k] = (n[k] ?? 0) + 1; e.order ??= n[k]; e.who ??= [];
    have.set(e.id, e);
    return e;
  };
  return { have, put };
}

// ── 조건: { t, not?, from? } · { all } · { any }
/** 어느 이벤트의 (어느 대목의) 어느 답에서 오는가 */
export const at = (ev, ans, beat) => ({ ev, ...(beat ? { beat } : {}), ...(ans == null ? {} : { ans: String(ans) }) });
export const T = (t, from) => ({ t, ...(from ? { from } : {}) });
export const N = (t, from) => ({ t, not: true, ...(from ? { from } : {}) });
/** 묶음을 펴고 같은 조건은 하나만 남긴다 */
const join = (k) => (...list) => {
  const got = new Map(list.flat(9).filter(Boolean).flatMap((c) => c[k] ?? [c]).map((c) => [JSON.stringify(c), c]));
  return got.size > 1 ? { [k]: [...got.values()] } : [...got.values()][0];
};
export const all = join('all'), any = join('any');
export const leaves = (c, fn) => (c?.all ?? c?.any ?? (c ? [c] : [])).forEach((x) => (x.all || x.any ? leaves(x, fn) : fn(x)));

// ── 효과 묶음 { 'm.rapport': 2 } → ['그 멤버 신뢰도 +2']
const SCOPE = { m: '그 멤버', all: '모두', others: '나머지 멤버', pair: '둘', team: '함께한 사람끼리', opair: '그 멤버와 나머지', group: '그룹', co: '회사', me: '나', 'pre.group': '데뷔 전이면 그룹' };
export const STAT = { ...labels.REL_LABEL, ...labels.STATE_LABEL, ...labels.SKILL_LABEL, combi: '콤비', battle: '배틀', crack: '크랙', loyal: '로열', grow: '고른 실력', popularity: '인기', fandom: '팬덤', opinion: '여론', balance: '잔고', trust: '대표 신임', conscience: '양심' };
const MEMO = { mem: '기억', pmem: '둘의 기억', cmem: '회사 기억' };
/** 게임의 지표 이름 → 툴의 지표 id */
export const statId = (k) => ({ trust: 'boss', balance: 'cash' })[k] ?? k;
export const effects = (list, who = '그 멤버') => Object.entries(list ?? {}).map(([k, n]) => {
  const [head, tag = '', , lasting] = k.split(':'), memo = `「${tag.replaceAll('_', ' ')}」`;
  if (MEMO[head]) return `${head === 'mem' ? who + ' ' : ''}${MEMO[head]} ${memo}${lasting ? '(풀리지 않음)' : ''}`;
  if (head === 'resolve') return `${memo} 기억 풀림`;
  if (k === 'rival') return n === 2 ? '둘이 서로 라이벌로 여김' : '한쪽이 라이벌로 여김';
  if (k === 'forecast') return '다음에 터질 일을 미리 알게 됨';
  const i = k.lastIndexOf('.'), at = k.slice(0, i), stat = STAT[k.slice(i + 1).split('@').at(-1)];
  if (!SCOPE[at] || !stat) throw Error('모르는 효과 ' + k);
  const key = k.slice(i + 1).split('@').at(-1), to = ['group', 'co', 'pre.group', 'me'].includes(at) ? '' : at === 'm' ? whoId(who) : at === 'all' ? 'all' : at === 'pair' ? 'two' : 'each';
  return val(`${stat === '대표 신임' ? '' : (at === 'm' ? who : SCOPE[at]) + ' '}${stat} ${stat === '잔고' ? won(n) : num(n)}`, it(to, statId(key), key === 'balance' ? n / 1e4 : n, key !== 'balance' && typeof n === 'number' && seatOf(list, k) ? { src: { id: seatOf(list, k), was: n } } : undefined));
});
