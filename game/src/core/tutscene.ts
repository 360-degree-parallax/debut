// 첫 주(DAY 1~7) 대본 장면(Codex 대본 2026-12-12, docs/text-handoff/codex-day1~7-*.md). 화면 · 브라우저 API · 난수 없음 — 상태를 읽어 「어느 장면 · 어느 분기」만 고르고, 고른 답 · 장면 끝 기록만 저장한다.
// 글 = data/tutorial-scenes.json(Codex 원문 그대로, 줄만 나눔). 분기 칸 = FixedState.flags(문자열 칸, 선택 · 없으면 기본 분기). 새 저장(FixedState.script)만 — 옛 저장 · 시험용 직접 시작은 예전 흐름 그대로.
// 숨김 값(관계 · 기질 · 포텐 · 성공 확률 등)은 조건에도 글에도 쓰지 않는다. 조건은 실제로 일어난 일(기록 · 선택 · 게시 · 연락)만 읽는다.
import scenesJson from '../../data/tutorial-scenes.json';
import tutorialJson from '../../data/tutorial.json';
import { render } from '../text/josa';
import { absNow, callOpen, ensureChat, firstLeft, isClosed, liveCall, ringing, sendFirst, sentFirstToday } from './chat';
import type { ChatLine, ChatThread } from './chat-model';
import type { Rules } from './config';
import { isTired, shown } from './feed';
import { handActive } from './hand';
import { hasBlocking } from './incidents';
import type { FixedState, GameState } from './model';
import { isFixed4, openWeekReport } from './opening';
import { hashStr } from './rng';

export type TutSlot = 'prologue' | 'intro' | 'morning' | 'night' | 'report';
export interface TutLine { speakerphone?: boolean; who: string; text: string; mood?: string; when?: string; rec?: string; name?: string; note?: boolean }
export interface TutOpt { id: string; label: string; set?: Record<string, string>; apt?: string; when?: string; lines?: TutLine[]; _todo?: string }
export interface TutEnd { input?: string; go?: string; label?: string }
export interface TutScene {
  id: string; day?: number; dayMin?: number; dayMax?: number; slot: TutSlot; art?: string; chapter?: string; when?: string; set?: Record<string, string>;
  end?: TutEnd; calluse?: boolean; lines: TutLine[]; choice?: { id: string; options: TutOpt[] }; after?: TutLine[];
}
interface TutLink { lines: TutLine[]; replies: { id: string; label: string; set?: Record<string, string>; after: TutLine[] }[] }
interface TutData {
  roles: Record<string, string>; cards: Record<string, Record<string, string>>; scenes: TutScene[]; links: Record<string, TutLink>;
  /** 카드 표식(아침 합동 카드) · 공식 글 고르기 속말(Codex DAY 3 · DAY 5) */
  marks: Record<string, string>; post: { thought: Record<string, string> };
}
export const TS = scenesJson as unknown as TutData;

/** 이 판의 분기 칸(없으면 빈 칸). 읽기만. */
export const fixedOfT = (st: GameState): FixedState | null => (isFixed4(st) ? st.opening?.t4 ?? null : null);
export const tutFlags = (st: GameState): Record<string, string> => fixedOfT(st)?.flags ?? {};
function setFlag(st: GameState, k: string, v: string): void {
  const f = fixedOfT(st);
  if (f) (f.flags ??= {})[k] = v;
}
export const tutSeen = (st: GameState, id: string): boolean => !!tutFlags(st)[`s:${id}`];
/** 대본 장면이 켜진 판: 새 저장 · 대본으로 시작함 · 「안내 건너뛰기」 아님 · 첫 주 안내 건너뛰기 아님. */
export function scenesOn(st: GameState): boolean {
  const f = fixedOfT(st);
  return !!f && !!f.script && !f.skipped && !st.opening?.skipTips;
}

// ── 조건 ────────────────────────────────────────────
const okGrade = (g: string | undefined) => g === 'success' || g === 'great';
const GRADE_RANK: Record<string, number> = { botch: 0, fail: 1, success: 2, great: 3 };
const LINK_ID = 'tut:link1';

/** 준희 부탁에 한 답: time 시간 확인 · front 다 같이 앞부분 · read 열었지만 답 안 함(나중에 · 선 긋기) · none 첫 연락 자체가 없음. */
export function junheeAns(st: GameState): 'time' | 'front' | 'read' | 'none' {
  const f = fixedOfT(st);
  if (!f || f.link === 'none') return 'none';
  const a = tutFlags(st)['junhee.ans'];
  if (a === 'time' || a === 'front') return a;
  const c = st.chat?.threads.find((t) => t.id === LINK_ID)?.chosen[0];
  return c === 'time' || c === 'front' ? c : 'read';
}
const roomOk = (st: GameState, R: Rules): boolean => hashStr(`room:${st.company.name}:${st.group.name}`) % 100 < R.opening.fixed4Script.roomOkPercent;
const plannerKnows = (st: GameState, R: Rules): boolean => hashStr(`planner:${st.company.name}:${st.group.name}`) % 100 < R.opening.fixed4Script.plannerKnowsPercent;
const busy = (st: GameState): boolean => hasBlocking(st) || !!ringing(st) || !!liveCall(st);

/** 대표 보고 비교: 첫 합동 연습과 가장 최근을 판정 순위로(up · same · down), 한 번뿐 one, 기록 없음 none. */
export function compareKind(st: GameState): 'up' | 'same' | 'down' | 'one' | 'none' {
  const f = fixedOfT(st);
  if (!f?.first) return 'none';
  if (!f.recent || f.recent.event === f.first.event) return 'one';
  const d = (GRADE_RANK[f.recent.grade] ?? 0) - (GRADE_RANK[f.first.grade] ?? 0);
  return d > 0 ? 'up' : d < 0 ? 'down' : 'same';
}

// ── 업무 기록: 첫 7일에 마친 업무(날 · 업무 · 멤버 · 판정)를 칸으로 남김 — 「오늘 혼자 연습을 했나」 같은 사실만 읽게 ──
const tkKeys = (fl: Record<string, string>, day: number, task: string, member?: string): string[] => {
  const pre = `tk.${day}.${task}.`;
  return member ? (fl[pre + member] !== undefined ? [pre + member] : []) : Object.keys(fl).filter((k) => k.startsWith(pre));
};
/** `task[:멤버][@날]`(날 = 내부 날, 없으면 오늘). 그 업무를 마쳤나 · 그 중 성공(대성공)이 있나. */
function tkAtom(st: GameState, fl: Record<string, string>, spec: string, okOnly: boolean): boolean {
  const [head, dayS] = spec.split('@');
  const [task, member] = head!.split(':');
  const keys = tkKeys(fl, dayS === undefined ? st.day : Number(dayS), task!, member);
  return okOnly ? keys.some((k) => okGrade(fl[k])) : keys.length > 0;
}
const T2 = (R: Rules) => R.opening.fixed4Tut2;
const STATE_DAY5 = 4;
/** DAY 5에 올린 공식 글(올린 사실이 칸에 있고 글이 실제로 있을 때만). */
function officialPost(st: GameState) {
  if (!tutFlags(st)['d5.photo']) return undefined;
  return st.feed?.posts.find((p) => p.kind === 'official' && Math.floor(p.at / 1440) === STATE_DAY5 && !!p.signal?.startsWith('official_'));
}
/** 공식 글에 실제로 보인 반응: 게시 시각이 지났고 댓글이 실제로 보일 때만(없으면 null — 반응을 지어내지 않음). tired 걱정 · honest 응원 · good 그 밖. */
export function officialReaction(st: GameState, R: Rules): 'tired' | 'honest' | 'good' | null {
  if (!scenesOn(st)) return null;
  const p = officialPost(st);
  const now = absNow(st);
  if (!p || p.at > now || !p.lines.length || shown(p.comments, p.at, now, R) < T2(R).reactMinComments) return null;
  return p.signal === 'official_tired' ? 'tired' : p.signal === 'official_honest' ? 'honest' : 'good';
}
/** 걱정 반응이 달린 글 속 멤버(DAY 5 공식 글 신호). */
const tiredMember = (st: GameState): string | null => tutFlags(st)['d5.tired.who'] ?? st.feed?.signals.find((x) => x.kind === 'official_tired' && x.day === STATE_DAY5)?.members[0] ?? null;
/** 지금 그 멤버에게 먼저 연락할 수 있나(LINK 먼저 연락 횟수 · 방 · 오늘 같은 말 중복). */
const canAsk = (st: GameState, R: Rules): boolean => {
  const w = tiredMember(st);
  return !!w && firstLeft(st, R) > 0 && !isClosed(st, w) && !sentFirstToday(st, w, 'hi');
};
/** 이번 주 7일째 밤 준희 전화를 실제로 놓쳤나(진짜 부재중 기록이 있을 때만). */
const missedT20 = (st: GameState): ChatThread | undefined => st.chat?.threads.find((t) => t.room === 'T20' && /^call\d+:T20:missed$/.test(t.id) && Math.floor(t.at / 1440) === 6);
/** 놓친 뒤 매니저가 준희 방에 이미 답을 남겼나. */
const answeredAfter = (st: GameState, t: ChatThread): boolean => !!st.chat?.threads.some((x) => x.room === 'T20' && x.lines.some((l) => l.from === 'manager' && l.at > t.at));

function atom(st: GameState, R: Rules, a: string): boolean {
  const f = fixedOfT(st);
  if (!f) return false;
  const flags = f.flags ?? {};
  if (a.startsWith('tk:')) return tkAtom(st, flags, a.slice(3), false);
  if (a.startsWith('tkok:')) return tkAtom(st, flags, a.slice(5), true);
  if (a.startsWith('tired:')) return isTired(st.members.find((m) => m.id === a.slice(6)), R);
  if (a.startsWith('f:')) {
    const [k, v] = a.slice(2).split('=');
    return v === undefined ? !!flags[k!] : flags[k!] === v;
  }
  if (a.startsWith('seen:')) return tutSeen(st, a.slice(5));
  const ans = junheeAns(st);
  const done = !!flags['junhee.done'];
  switch (a) {
    case 'j0': return f.first?.day === 0;
    case 'j0ok': return f.first?.day === 0 && okGrade(f.first.grade);
    case 'j1': return f.second?.day === 1;
    case 'j1ok': return f.second?.day === 1 && okGrade(f.second.grade);
    case 'jd': return f.recent?.day === st.day;
    case 'appr:order': return f.second?.approach === 'order';
    case 'appr:free': return f.second?.approach === 'free';
    case 'ans:time': return ans === 'time';
    case 'ans:front': return ans === 'front';
    case 'ans:read': return ans === 'read';
    case 'done': return done;
    case 'pend': return (ans === 'time' || ans === 'front') && !done;
    case 'ansA': return ans === 'time' && done;
    case 'ansB': return ans === 'front' && done;
    case 'ansC': return (ans === 'time' || ans === 'front') && !done;
    case 'ansD': return ans === 'read' || ans === 'none';
    case 'roomok': return roomOk(st, R);
    case 'plannerKnows': return plannerKnows(st, R);
    case 'official:posted': return st.feed?.officialDay === st.day;
    case 'official:any': return st.feed?.officialDay != null && st.feed.officialDay < st.day;
    case 'fan:team': {
      const sig = st.feed?.signals ?? [];
      return !!st.feed?.posts.some((p) => p.kind === 'fan' && p.at <= absNow(st) && sig.some((x) => x.id === p.signal && x.kind === 'team'));
    }
    case 'met:done': return !!flags['met'];
    // DAY 2 §5 퇴근: 같이 있었다 = 둘째 날 안에 답했고 오늘 합동 연습을 함. 따로 = 단체방이 있을 때만(없으면 장면 없음)
    case 'tog': return (ans === 'time' || ans === 'front') && flags['junhee.ansday'] === '1' && f.recent?.day === 1;
    case 'apart': return (ans === 'time' || ans === 'front') && flags['junhee.ansday'] === '1' && f.recent?.day !== 1 && !!st.chat?.threads.some((t) => t.room === 'group');
    // DAY 3 §4 촬영: 오늘 네 명 합동 연습 · 그룹 촬영을 함 / 끝 동작까지 찍힘(오늘 판정이 성공) / 단체 영상이 나옴(찍었고 끝까지 찍었거나 다시 찍음)
    case 'shoot4': return tkAtom(st, flags, 'train_team4', false) || tkAtom(st, flags, 'field_shoot', false);
    case 'shootok': return tkAtom(st, flags, 'train_team4', true) || tkAtom(st, flags, 'field_shoot', true);
    case 'take:full': return flags['d3.shoot'] === 'go' && (tkAtom(st, flags, 'train_team4@2', true) || tkAtom(st, flags, 'field_shoot@2', true) || flags['d3.reshoot'] === '1');
    case 'take:cut': return flags['d3.shoot'] === 'go' && !(tkAtom(st, flags, 'train_team4@2', true) || tkAtom(st, flags, 'field_shoot@2', true) || flags['d3.reshoot'] === '1');
    // 준희 시간 확인으로 실제로 방이 났던 날(= 추가 사용 시간이 실제로 확보됨)
    case 'extra': return flags['junhee.how'] === 'avail';
    // DAY 5: 올린 글 · 예약 · 반응
    case 'official:sched': return !!flags['d5.sched'];
    case 'official:due': { const p = officialPost(st); return !!p && p.at <= absNow(st); }
    case 'react:tired': case 'react:honest': case 'react:good': return officialReaction(st, R) === a.slice(6);
    case 'canask': return canAsk(st, R);
    // DAY 6 §3 도하 이력: 4일차 동의가 없을 때만 묻는다(이미 이 장면에서 답했으면 답한 장면은 끝까지 보임)
    case 'dohaask': return flags['d4.consent'] !== '1' || flags['c:d6.doha.doha'] !== undefined;
    // DAY 7: 준희 전화를 실제로 놓쳤나 · 놓친 뒤 이미 답했나 · 준희 방이 닫혀 있나
    case 'miss:t20': return !!missedT20(st);
    case 'miss:open': { const t = missedT20(st); return !!t && !answeredAfter(st, t); }
    case 'closed:t20': return isClosed(st, 'T20');
    case 'callfree': return callOpen(st, R) && ensureChat(st).callDay !== st.day && !busy(st);
    case 'cmp:up': case 'cmp:same': case 'cmp:down': case 'cmp:one': case 'cmp:none': return compareKind(st) === a.slice(4);
    default: return false;
  }
}
/** `&`로 묶은 조건(각각 `!`로 부정 가능). 빈 조건 = 참. */
export function tutCond(st: GameState, R: Rules, expr: string | undefined): boolean {
  if (!expr) return true;
  return expr.split('&').every((t) => (t.startsWith('!') ? !atom(st, R, t.slice(1)) : atom(st, R, t)));
}

// ── 장면 보기 ────────────────────────────────────────
export interface TutLineView { speakerphone?: boolean; who: string; name: string; text: string; mood?: string }
export interface TutOptView { id: string; label: string; lines: TutLineView[] }
export interface TutView {
  id: string; slot: TutSlot; art: string; chapter: string;
  lines: TutLineView[]; choice: { id: string; options: TutOptView[]; picked: string | null } | null; after: TutLineView[];
  end: TutEnd | null;
  /** 기록 한 줄(rec)이 이 장면에 보였나 — 끝나면 밤 화면의 「오늘 기록」 상자는 겹치지 않게 접음 */
  rec: boolean;
}
const NAMED_NPC = TS.roles;

function tokens(st: GameState): Record<string, string> {
  return { 이름: st.manager.name, 그룹: st.group.name };
}
function recLine(st: GameState, kind: string): { who: string; text: string } | null {
  const f = fixedOfT(st);
  const rec = kind === 'day0' ? (f?.first?.day === 0 ? f.first : null) : f?.second?.day === 1 ? f.second : null;
  if (!rec) return null;
  const T = scenesRecord(kind === 'day0', rec.grade, rec.approach);
  return T;
}
// 기록 글은 data/tutorial.json record (opening.jointLine과 같은 규칙 — 순환 import를 피해 같은 표를 직접 읽음)
function scenesRecord(first: boolean, grade: string, approach: string | null): { who: string; text: string } {
  const T = tutorialJson.record;
  if (first) return { who: '', text: okGrade(grade) ? T.day0.ok : T.day0.bad };
  if (!okGrade(grade)) return { who: 'T20', text: T.day1.bad }; // T06: 준희가 한 말이 곧 기록
  return { who: '', text: approach === 'free' ? T.day1.free : T.day1.order };
}

function memberName(st: GameState, who: string): string | null {
  return st.members.find((m) => m.id === who)?.name ?? null;
}
function view1(st: GameState, R: Rules, l: TutLine, vars: Record<string, string>, out: { rec: boolean }): TutLineView | null {
  if (l.when && !tutCond(st, R, l.when)) return null;
  if (l.rec) {
    const r = recLine(st, l.rec);
    if (!r) return null;
    out.rec = true;
    return { who: r.who, name: r.who ? memberName(st, r.who) ?? '' : '', text: r.text };
  }
  const text = render(l.text, vars) ?? l.text.replace(/\{[^}]*\}/g, '');
  const name = l.name ?? (l.who ? memberName(st, l.who) ?? NAMED_NPC[l.who] ?? '' : '');
  return { who: l.who, name, text, ...(l.speakerphone ? { speakerphone: true } : {}), ...(l.mood ? { mood: l.mood } : {}) };
}
const lines = (st: GameState, R: Rules, ls: TutLine[] | undefined, out: { rec: boolean }): TutLineView[] => {
  const v = tokens(st);
  return (ls ?? []).flatMap((l) => { const x = view1(st, R, l, v, out); return x ? [x] : []; });
};

/** 장면 하나를 화면용으로(조건에 안 맞는 줄은 뺌, 이미 고른 답은 picked). */
export function tutView(st: GameState, R: Rules, sc: TutScene): TutView {
  const out = { rec: false };
  const ch = sc.choice;
  const picked = ch ? tutFlags(st)[`c:${sc.id}.${ch.id}`] ?? null : null;
  return {
    id: sc.id, slot: sc.slot, art: sc.art ?? 'tut/office', chapter: sc.chapter ?? '',
    lines: lines(st, R, sc.lines, out),
    choice: ch ? { id: ch.id, picked, options: ch.options.filter((o) => o.id === picked || tutCond(st, R, o.when)).map((o) => ({ id: o.id, label: o.label, lines: lines(st, R, o.lines, out) })) } : null,
    after: lines(st, R, sc.after, out),
    end: sc.end ?? null,
    rec: out.rec,
  };
}
export const tutScene = (id: string): TutScene | undefined => TS.scenes.find((s) => s.id === id);
/** 소개 · 프롤로그처럼 화면이 직접 부르는 장면(이미 본 장면이면 null). */
export function tutGet(st: GameState, R: Rules, id: string): TutView | null {
  const sc = tutScene(id);
  if (!sc || tutSeen(st, id)) return null;
  const f = fixedOfT(st);
  if (!f || !f.script || (sc.slot !== 'prologue' && (f.skipped || st.opening?.skipTips))) return null;
  return tutView(st, R, sc);
}

const dayOk = (st: GameState, sc: TutScene): boolean => (sc.dayMin !== undefined ? st.day >= sc.dayMin && (sc.dayMax === undefined || st.day <= sc.dayMax) : sc.day === st.day);
/** 지금 보일 장면(없으면 null): 날 · 시간대가 맞고, 안 봤고, 조건이 맞고, 급한 사건 · 전화가 없을 때. 하루에 여러 장면이면 파일 순서대로 하나씩. */
export function tutPick(st: GameState, R: Rules, slot: Exclude<TutSlot, 'prologue' | 'intro'>): TutView | null {
  if (!scenesOn(st) || st.opening?.stage !== 'play' || fixedOfT(st)?.intro !== 'done' || busy(st)) return null;
  if (slot === 'morning') {
    if (st.phase !== 'morning' && st.phase !== 'queue') return null;
    if (st.day > 0 && handActive(st, R) && st.hand?.day !== st.day) return null;
  } else if (slot === 'night') {
    if (st.phase !== 'night') return null;
  } else {
    const rep = openWeekReport(st);
    if (!rep || rep.day !== st.day) return null;
  }
  const sc = TS.scenes.find((x) => x.slot === slot && dayOk(st, x) && !tutSeen(st, x.id) && tutCond(st, R, x.when));
  return sc ? tutView(st, R, sc) : null;
}
/** 코치 · 안내가 비켜야 하나: 지금 보일 대본 장면이 있음. */
export const tutPending = (st: GameState, R: Rules): boolean =>
  (st.phase === 'night' ? !!tutPick(st, R, 'night') : !!tutPick(st, R, 'morning') || !!tutPick(st, R, 'report'));

// ── 저장 ────────────────────────────────────────────
/** 답 고르기(장면마다 한 번 — 다시 불러도 같은 답). 막혔으면 false. 몇 답은 실제 일을 함께 한다: 걱정 반응 글 속 멤버를 칸에 남기고, 「지금 물어본다」는 그 멤버에게 LINK로 먼저 연락(실제 먼저 연락 횟수를 씀). */
export function tutChoose(st: GameState, sceneId: string, optId: string, R?: Rules): boolean {
  const sc = tutScene(sceneId);
  const opt = sc?.choice?.options.find((o) => o.id === optId);
  if (!sc || !sc.choice || !opt || !fixedOfT(st)) return false;
  const key = `c:${sc.id}.${sc.choice.id}`;
  if (tutFlags(st)[key]) return false;
  if (sc.id === 'd5.react-tired') {
    const who = tiredMember(st);
    if (opt.id === 'now' && (!R || !who || !canAsk(st, R))) return false; // 연락할 수 없으면 고를 수 없음(화면에서도 안 보임)
    if (who) setFlag(st, 'd5.tired.who', who);
    if (opt.id === 'now' && R && who) sendFirst(st, who, 'hi', R);
  }
  setFlag(st, key, opt.id);
  for (const [k, v] of Object.entries(opt.set ?? {})) setFlag(st, k, v);
  return true;
}
/** 장면 끝: 장면의 set · 봤음 · (통화 장면이면) 오늘 통화 사용 · (기록 줄이 보였으면) 오늘 기록 상자 접기. 두 번 불러도 한 번. */
export function tutDone(st: GameState, R: Rules, id: string): boolean {
  const sc = tutScene(id);
  if (!sc || !fixedOfT(st) || tutSeen(st, id)) return false;
  if (id === 'd1.dm' && !tutFlags(st)['c:d1.dm.heart']) return false;
  if (id === 'd1.group' && !tutSeen(st, 'd1.dm')) return false;
  setFlag(st, `s:${id}`, '1');
  for (const [k, v] of Object.entries(sc.set ?? {})) setFlag(st, k, v);
  if (sc.calluse) ensureChat(st).callDay = st.day;
  const view = tutView(st, R, sc);
  if (id === 'd1.dm' || id === 'd1.group') saveIntroThread(st, view);
  if (view.rec) setFlag(st, `rec.${st.day}`, '1');
  return true;
}
// 첫날 밤에 읽은 내용과 선택한 답만 LINK에 보관. 혼잣말·다음 날의 연락 기회는 제외한다.
function saveIntroThread(st: GameState, v: TutView): void {
  const chat = ensureChat(st);
  const id = 'intro:' + v.id;
  if (chat.threads.some(t => t.id === id)) return;
  const group = v.id === 'd1.group';
  const picked = v.choice?.options.find(o => o.id === v.choice?.picked);
  const at = absNow(st);
  const lines: ChatLine[] = [...v.lines, ...(picked ? [{ who: 'manager', text: picked.label }, ...picked.lines] : []), ...v.after]
    .filter(l => l.who)
    .map(l => ({ from: l.who, at, text: l.text, ...(l.who === 'system' ? { kind: 'note' as const } : {}) }));
  chat.threads.push({
    id, tpl: id, kind: group ? 'group' : 'member', room: group ? 'group' : 'T20',
    members: group ? st.members.map(m => m.id) : ['T20'], at, lines,
    turn: -1, status: 'done', read: true, chosen: picked ? [picked.id] : [], vars: {},
  });
}
/** 밤 화면의 「오늘 기록」 상자: 대본 장면이 이미 그 줄을 보여 줬으면 접음(같은 글이 두 번 나오지 않게). */
export const recShown = (st: GameState): boolean => !!tutFlags(st)[`rec.${st.day}`];

/** 프롤로그 끝(새 저장 DAY 1): 성별 · SET 2 답은 장면 flags에 있음. */
export const PRO_GENDER = 'd1.gender';
export const PRO_ANSWER = 'd1.set2';
export function tutSetGender(st: GameState, g: 'f' | 'm'): void { setFlag(st, PRO_GENDER, g); }
export function tutSetMarker(st: GameState): void { const f = fixedOfT(st); if (f) f.script = true; }
/** 매니저 이름을 지었다는 표시(소개 2장 전화 장면의 이름 칸, 시험의 직접 시작도 이름이 있으면 지은 것). */
export const managerNamed = (st: GameState): boolean => !!tutFlags(st)['named'];
export function tutMarkNamed(st: GameState): void { setFlag(st, 'named', '1'); }

/** 매니저가 먼저 연락한 멤버(DAY 4만, 처음 한 명) — chat.sendFirst가 부름. 6일째 자료 검토 · 4일째 저녁 짧은 장면이 읽음. */
export function tutFirst(st: GameState, to: string): void {
  const f = fixedOfT(st);
  if (!f || !f.script || st.day !== 3 || f.flags?.['d4.first']) return;
  setFlag(st, 'd4.first', to);
}
/** 업무를 끝낸 뒤 호출: 지역 행사 미팅을 열었다 · 첫 7일에 마친 업무(날 · 업무 · 멤버 · 판정)를 칸에 남김(대본 판만). */
export function tutTask(st: GameState, task: string, members: string[] = [], grade = ''): void {
  const f = fixedOfT(st);
  if (!f?.script) return;
  if (task === 'ext_meeting' && !tutFlags(st)['met']) setFlag(st, 'met', String(st.day));
  if (st.day <= 8) for (const id of members.length ? members : ['-']) setFlag(st, `tk.${st.day}.${task}.${id}`, grade || '-');
}

/** 소개 · 프롤로그 장면을 봤음으로 적음(화면이 `keep`으로 직접 다뤄 장면 끝 기록이 없던 것) — 7일째 「인계」 · 「현관」 장면의 조건이 읽음. */
export function tutIntroMark(st: GameState, ids: string[]): void {
  const f = fixedOfT(st);
  if (f?.script) for (const id of ids) setFlag(st, `s:${id}`, '1');
}

/** 공식 글을 올렸다(대본 판 DAY 5만): 사진 · 예약 여부를 칸에 남김. 반응 장면 · 예약 대화가 이 칸과 실제 글을 함께 읽음. */
export function tutPosted(st: GameState, R: Rules, photo: string, time: string, minuteBefore: number): void {
  const f = fixedOfT(st);
  if (!f?.script || st.day !== STATE_DAY5) return;
  setFlag(st, 'd5.photo', photo === 'group' ? 'group' : photo.replace(/^m:/, ''));
  const at = (R.feed.times as Record<string, { minute: number }>)[time]?.minute ?? 0;
  if (at > minuteBefore) setFlag(st, 'd5.sched', '1');
}
/** 공식 글 고르기에서 사진을 열었을 때 짧은 속말(Codex DAY 5 §2). 첫 공식 글에서만(이미 올린 글이 있으면 없음). 없으면 null. */
export function tutPostThought(st: GameState, kind: 'group' | 'task' | 'member'): string | null {
  const f = fixedOfT(st);
  if (!f?.script || f.skipped || st.opening?.skipTips) return null;
  if (st.feed?.posts.some((p) => p.kind === 'official' && !!p.signal?.startsWith('official_'))) return null;
  return TS.post.thought[kind] ?? null;
}
/** 아침 합동 카드의 표식(Codex DAY 3 §1): 「다 같이 앞부분」을 약속했고 아직 이행 전일 때, 손패의 첫 합동(네 명) 카드에만. */
export function tutCardMark(st: GameState, R: Rules, task: string, uid: string): string | null {
  if (!scenesOn(st) || task !== 'train_team4') return null;
  const T = T2(R);
  if (st.day < T.joinMarkFrom || st.day > T.joinMarkTo) return null;
  if (junheeAns(st) !== 'front' || tutFlags(st)['junhee.done']) return null;
  return st.hand?.cards.find((c) => c.task === 'train_team4')?.uid === uid ? TS.marks.front ?? null : null;
}

// ── 둘째 날 저녁 LINK(안준희) ─────────────────────────
/** 보낼 줄(조건에 맞는 것만, 해설은 알림 줄로). at = 첫 줄의 시각. */
export function tutLinkLines(st: GameState, R: Rules, id: string, from: string, at: number): ChatLine[] {
  const L = TS.links[id];
  if (!L) return [];
  const out: ChatLine[] = [];
  const v = tokens(st);
  for (const l of L.lines) {
    if (l.when && !tutCond(st, R, l.when)) continue;
    const text = render(l.text, v) ?? l.text;
    out.push({ at: at + out.length, from: l.note ? 'system' : l.who === 'manager' ? 'manager' : l.who || from, text, ...(l.note ? { kind: 'note' as const } : {}) });
  }
  return out;
}
export const tutLinkReplies = (id: string): { id: string; label: string }[] => (TS.links[id]?.replies ?? []).map((r) => ({ id: r.id, label: r.label }));
/** 고른 답 뒤에 이어 붙는 줄 + 분기 칸(준희 부탁에 한 답). 답 id가 틀이 아니면(선 긋기) 아무것도 안 함. */
export function tutAfterReply(st: GameState, id: string, t: ChatThread, optId: string, at: number): void {
  const r = TS.links[id]?.replies.find((x) => x.id === optId);
  if (!r) return;
  for (const [k, v] of Object.entries(r.set ?? {})) setFlag(st, k, v);
  setFlag(st, 'junhee.ansday', String(st.day)); // 어느 날 답했나(DAY 2 퇴근 장면)
  r.after.forEach((l, i) => t.lines.push({ at: at + i, from: l.who === 'manager' ? 'manager' : l.who || t.room, text: l.text }));
}

/** 소개 2장 카드 첫인사(대본 표). 인사 질문 A · B에 따라 승재만 다름. 분기 칸이 없으면 B(휴대폰으로 찍은 쪽, 표의 기본). */
export function tutCardGreet(st: GameState, id: string): string | null {
  const c = TS.cards[id];
  return c ? c[tutFlags(st)['d1.greet'] === 'A' ? 'A' : 'B'] ?? null : null;
}
