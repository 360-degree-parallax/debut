// 떠난 멤버 근황(DEC-098)의 밤 · 소식 · 톡 · 목표 장부 줄. life-night.ts lifeNight가 밤마다 부름(공백기 주간도 같은 길).
// 소식 한 번 = 기사(소식 탭 기사 줄) + PULSE(팬 계정이 퍼 옴) + BUZZ 한 글. 가끔 LINK 톡(바깥 인물, DEC-089 모양)이 다음 날 도착.
// 라이벌 길은 이미 있는 라이벌(feed rival · activity nova)과 이어짐: 그 그룹 명단에 이름이 있으면 그 그룹으로 데뷔한 소식 · 음방 순위 소식.
// 화면 · 브라우저 API를 쓰지 않는다. 화면 글은 alumniView만(숨은 갈 길은 첫 소식 전엔 안 보임, 숫자 · 숨김 값 이름 없음).
import rosterJson from '../../data/roster-seeds.json';
import type { Rules } from './config';
import { chatOpen, ensureChat } from './chat';
import { FEED_DATA, feedAlumni } from './feed';
import type { GameState } from './model';
import { hashStr } from './rng';
import { render } from '../text/josa';
import {
  ALUMNI_TEXT, AR, alumRng, between, ensureAlumni, noteAlumni,
  type Alum, type AlumNews, type AlumPath, type AlumWhy,
} from './alumni';

const T = ALUMNI_TEXT;
const fill = (t: string, v: Record<string, string>) => render(t, v) ?? t.replace(/\{[^}]*\}/g, '').trim();
const OC_WHY: Record<string, AlumWhy> = { '셀렉 탈락': 'select', '거절': 'pass', '놓침': 'miss', '데뷔조 탈락': 'cut' };

/** 옛 저장 · 기록 전에 떠난 사람: otherCompany · 탈퇴 기록에서 이름만으로 채움(숨김 값이 없으니 기본 무게). */
function sync(st: GameState, R: Rules): void {
  const a = ensureAlumni(st);
  const known = new Set(a.people.map((p) => p.id));
  for (const o of st.otherCompany ?? []) if (!known.has(o.id)) noteAlumni(st, R, [{ id: o.id, name: o.name }], OC_WHY[o.why] ?? 'miss', []);
  for (const l of st.life?.left ?? []) if (!known.has(l.member)) noteAlumni(st, R, [{ id: l.member, name: l.name }], 'exit', []);
}

/** 라이벌 그룹(이미 있는 라이벌 명단에 이름이 있을 때만): 데뷔했으면 그 그룹 이름. */
function rivalGroupOf(st: GameState, p: Alum): { name: string; debuted: boolean } | null {
  const fr = st.feed?.rival;
  if (fr?.members.includes(p.name)) return { name: fr.name, debuted: fr.debuted !== null && fr.debuted <= st.day };
  const nv = st.activity?.nova;
  if (nv?.members.includes(p.name)) return { name: nv.name, debuted: st.day >= nv.debut };
  return null;
}
/** 최근 7일 음방 순위 카드 상위에 그 그룹이 있나(activity 주간 순위). */
function groupRanked(st: GameState, group: string): boolean {
  return (st.activity?.ranks ?? []).some((r) => st.day - r.day <= 7 && r.top.includes(group));
}

function vars(st: GameState, p: Alum, group: string | null): Record<string, string> {
  const base = { 그룹: st.group.name || '우리 팀', 회사: st.company.name || '회사' };
  return {
    ...base, 이름: p.name, 출신: fill(T.origin[p.why], base),
    라이벌: group ?? FEED_DATA.rivalGroups[0]!, 라이벌회사: FEED_DATA.rivalCompany, 기자: FEED_DATA.reporter,
  };
}

/** 이번 소식 글: 갈 길 · 단계(소식 수) · 라이벌이면 그룹 · 순위. */
function newsOf(st: GameState, p: Alum, rg: { name: string; debuted: boolean } | null): AlumNews {
  const pick = <X>(xs: X[], salt: string): X => xs[hashStr(`${ensureAlumni(st).seed}|${p.id}|${p.news}|${salt}`) % xs.length]!;
  if (p.path === 'rival' && rg?.debuted) {
    if (p.group && groupRanked(st, rg.name)) return pick(T.news.rivalRank, 'rank');
    const stages = T.news.rivalGroup;
    const i = p.group ? Math.min(stages.length - 1, 1) : 0; // 그룹으로 처음 = 데뷔 소식
    return pick(stages[i]!, 'g');
  }
  const stages = T.news[p.path];
  return pick(stages[Math.min(p.news, stages.length - 1)]!, 's');
}

/** 지금 보이는 길 글(첫 소식 뒤에만). */
function nowText(st: GameState, p: Alum): string {
  if (!p.seen) return T.none;
  if (p.path === 'rival') return fill(p.group ? T.rivalGroup : T.rivalTrainee, { 라이벌회사: FEED_DATA.rivalCompany, 라이벌: p.group ?? '' });
  return T.path[p.path];
}

/** 소식 한 번(기사 + PULSE + BUZZ, 가끔 LINK 톡). force = 개발자 시험(톡 확률 · 간격 무시, 지금 도착). */
export function alumniNews(st: GameState, R: Rules, p: Alum, force = false): void {
  const A = AR(R);
  const rg = rivalGroupOf(st, p);
  if (rg && p.path !== 'rival' && !p.seen) p.path = 'rival'; // 이미 라이벌 명단에 있는 사람은 라이벌 길(feed · activity와 맞춤)
  const n = newsOf(st, p, rg);
  if (p.path === 'rival' && rg?.debuted) p.group = rg.name;
  const v = vars(st, p, p.group ?? rg?.name ?? null);
  const id = `alumni:${p.id}:${p.news}`;
  if (!st.inbox.some((m) => m.id === id)) st.inbox.push({ id, day: st.day, minute: st.minute, channel: 'news', from: 'system', to: 'manager', text: fill(n.press, v), read: false });
  if (n.pulse) {
    const cs = T.comments[p.path];
    const lines = cs[hashStr(id) % cs.length]!.map((l) => fill(l, v));
    feedAlumni(st, R, id, n.photo ? fill(n.photo, v) : null, fill(n.pulse, v), lines, A.pulse.likes, n.buzz ? { tag: n.buzz.tag, title: fill(n.buzz.title, v) } : null);
  }
  p.news += 1;
  p.seen = true;
  p.last = st.day;
  maybeLink(st, R, p, force);
}

/** 가끔 LINK 톡: 함께 지낸 멤버가 남아 있고 채팅이 열려 있을 때. 다음 날 낮에 도착(force면 지금). */
function maybeLink(st: GameState, R: Rules, p: Alum, force: boolean): void {
  const L = AR(R).link;
  const a = ensureAlumni(st);
  const here = p.met.filter((id) => st.members.some((m) => m.id === id));
  if (!here.length || !chatOpen(st, R)) return;
  if (!force) {
    if (p.linkLast !== null && st.day - p.linkLast < L.minGap) return;
    if (a.lastLink !== null && st.day - a.lastLink < L.globalGap) return;
    const chance = L.chance + (p.warm ? L.warmBonus : 0) + (p.path === 'retire' ? L.retireBonus : 0);
    if (alumRng(st, 'link', p.id, st.day).next() >= chance) return;
  }
  const defs = T.link[p.path];
  const i = hashStr(`${a.seed}|${p.id}|link|${p.links}`) % defs.length;
  const def = defs[i]!;
  const ch = ensureChat(st);
  const at = force ? st.day * 1440 + st.minute : (st.day + 1) * 1440 + L.arriveMinute;
  const room = `alumni:${p.id}`;
  const v = vars(st, p, p.group);
  const eff = { miss: { me: L.effects.miss.mental, mo: L.effects.miss.motivation }, spur: { mo: L.effects.spur.motivation, me: L.effects.spur.mental } };
  const texts = fill(def.open, v).split('|').map((x) => x.trim()).filter(Boolean);
  const lines = def.fmt === 'photo'
    ? [{ at, from: room, text: texts[0] ?? '', kind: 'photo' as const, meta: def.meta }, ...texts.slice(1).map((x, k) => ({ at: at + 1 + k, from: room, text: x }))]
    : texts.map((x, k) => ({ at: at + k, from: room, text: x }));
  ch.threads.push({
    id: `alumni:${p.id}:${st.day}:${p.links}`, kind: 'outsider', room, tpl: `alumni:${p.path}:${i}`, members: here, at, lines,
    turn: 0, status: 'wait', read: false, chosen: [], vars: { 이름: p.name, _eff: JSON.stringify(eff) },
  });
  p.links += 1;
  p.linkLast = st.day;
  a.lastLink = st.day;
}

// ── 밤 ───────────────────────────────────────────
export function alumniNight(st: GameState, R: Rules): void {
  if (!R.alumni) return;
  if (!st.alumni && !(st.otherCompany?.length) && !(st.life?.left.length)) return;
  sync(st, R);
  const a = ensureAlumni(st);
  const A = AR(R);
  if (a.today.day !== st.day) a.today = { day: st.day, n: 0 };
  const due = a.people.filter((p) => p.next <= st.day).sort((x, y) => x.next - y.next || x.left - y.left || (x.id < y.id ? -1 : 1));
  for (const p of due) {
    if (a.today.n >= A.timing.perDayMax) break; // 밀린 사람은 다음 날
    alumniNews(st, R, p);
    a.today.n += 1;
    p.next = st.day + between(alumRng(st, 'next', p.id, p.news), A.timing.every);
  }
}

/** 개발자 도구: 떠난 사람이 없으면 한 명 만들고(함께 지낸 = 지금 멤버), 첫 사람 소식 + LINK 톡을 지금. */
export function devAlumni(st: GameState, R: Rules): void {
  sync(st, R);
  const a = ensureAlumni(st);
  if (!a.people.length) {
    const used = new Set([...st.members.map((m) => m.id), ...(st.otherCompany ?? []).map((o) => o.id)]);
    const r = (rosterJson as { members: { id: string; name: string }[] }).members.find((m) => !used.has(m.id));
    noteAlumni(st, R, [{ id: r?.id ?? 'alumni-dev', name: r?.name ?? T.dev[0]! }], 'select', st.members.map((m) => m.id));
  }
  const p = a.people[0]!;
  if (!p.met.some((id) => st.members.some((m) => m.id === id))) p.met = st.members.map((m) => m.id);
  alumniNews(st, R, p, true);
  p.next = st.day + between(alumRng(st, 'next', p.id, p.news), AR(R).timing.every);
}

// ── 화면이 읽는 것(목표 장부 「거쳐 간 사람」) ─────────────
export interface AlumniRow { id: string; name: string; left: string; now: string; seen: boolean }
export function alumniView(st: GameState): { title: string; empty: string; hint: string; rows: AlumniRow[] } {
  const rows = (st.alumni?.people ?? []).slice().sort((x, y) => x.left - y.left).map((p) => ({
    id: p.id, name: p.name, left: fill(T.ledger.left, { 날: String(p.left + 1), 어떻게: T.why[p.why] }), now: nowText(st, p), seen: p.seen,
  }));
  return { title: T.ledger.title, empty: T.ledger.empty, hint: T.ledger.hint, rows };
}

export type { AlumPath };
