import rivalWeek from '../../data/rival-week8.json';
import { applyEdits, NAMES, optionText } from './event-edits';
import { eventChoose, eventDone, eventView, isEvent, ready, watchRel, type RelMove } from './event-run';
import { gaugeOf, joinGauges, type FxGauge } from './stat';
import { has, note, open } from './story-mark';
import {pulseLinkLife} from './link-life';
import {tutorialChannels} from './story-inbox';
import {adaptWeekly,scriptScene} from './weekly-scripts';
import {firstRehearsal} from './first-rehearsal';
import {beatCopy,firstCopy,greetingDay,partSource,placed as spotIds,placeScene,week1Day,weekly,weeklyCopy,weeklyScenes,WEEK1_FLAG,WEEK4_FLAG,WEEK8_FLAG,type Spot} from './weekly-prologue';
import speechEdits from '../../data/speech-edits.json';
import {editScene,fridayStory,shortIntro,sideScene,extras} from './tutorial-b';
import {firstWeekend,introCopy,materialLabel} from './first-week08';
import week08 from '../../data/first-week08.json';
// 첫 주(DAY 1~7) 대본 장면(Codex 대본 2026-12-12, docs/text-handoff/codex-day1~7-*.md). 화면 · 브라우저 API · 난수 없음 — 상태를 읽어 「어느 장면 · 어느 분기」만 고르고, 고른 답 · 장면 끝 기록만 저장한다.
// 글 = data/tutorial-scenes.json(Codex 원문 그대로, 줄만 나눔). 분기 칸 = FixedState.flags(문자열 칸, 선택 · 없으면 기본 분기). 새 저장(FixedState.script)만 — 옛 저장 · 시험용 직접 시작은 예전 흐름 그대로.
// 숨김 값(관계 · 기질 · 포텐 · 성공 확률 등)은 조건에도 글에도 쓰지 않는다. 조건은 실제로 일어난 일(기록 · 선택 · 게시 · 연락)만 읽는다.
import { REL_LABEL, SKILL_LABEL } from './labels';
import scenesJson from '../../data/tutorial-scenes.json';
import tutorialJson from '../../data/tutorial.json';
import { render } from '../text/josa';
import { CHAT, absNow, callOpen, ensureChat, firstLeft, isClosed, liveCall, ringing, sendFirst, sentFirstToday, stageDef, stageOfMember } from './chat';
import { savedName } from './link-status';
import type { ChatLine, ChatThread } from './chat-model';
import { RULES, type Rules } from './config';
import { addNote, clueReady } from './notes';
import { markSeen } from './replay';
import { addTodo, syncTodos } from './todo';
import { isTired, shown } from './feed';
import { handActive } from './hand';
import { hasBlocking } from './incidents';
import type { FixedState, GameState } from './model';
import { isFixed4, openWeekReport } from './opening';
import { hashStr } from './rng';
import { skillName, payTalk, rewardOf, skillHint, type RelBy, type RewardMeta } from './talk';

export type TutSlot = 'prologue' | 'intro' | 'morning' | 'night' | 'report';
/** kind · emote · cam = 대본 로그 줄 표시(DEC-150, 없으면 who 빈 글 = 지문 · 있으면 대사). emote = 머리 위 감정 아이콘 · cam = 이 사람 쪽으로 살짝 */
// 투명 상반신 위치만 바꾼다. 생략하면 기본 호흡.
export type StandingCue = 'idle' | 'talk' | 'nod' | 'bounce' | 'shock' | 'flinch' | 'shake' | 'tilt' | 'lean' | 'sigh' | 'laugh' | 'freeze';
/** 이벤트 관리자로 고친 줄: n = 원래 대본의 몇 번째 줄 · add = 새로 넣은 줄 · was = 고치기 전 글 */
export interface Edited { n?: number; add?: true; was?: string }
export interface TutLine extends Edited { standingCue?: StandingCue; page?: string; focus?: string; speakerphone?: boolean; who: string; text: string; mood?: string; when?: string; rec?: string; name?: string; note?: boolean; kind?: 'note' | 'inner'; emote?: string; cam?: string }
/** 답 하나. sub = 고르기 버튼의 작은 글 · rel · skill = 이 답의 보상(관계 · 매니저 기술, 대본 효과표) · free = 하루 경험 한도 밖에서 줌 · noExp = 경험 없음 */
export interface TutOpt { id: string; label: string; sub?: string; set?: Record<string, string>; apt?: string; when?: string; lines?: TutLine[]; _todo?: string; rel?: RelBy; skill?: string; free?: boolean; noExp?: boolean }
export interface TutEnd { input?: string; go?: string; label?: string }
export interface TutScene {
  id: string; day?: number; dayMin?: number; dayMax?: number; slot: TutSlot; art?: string; chapter?: string; when?: string; set?: Record<string, string>;
  /** 화면 시계(예: "15:10") — 없으면 그때 시각 */
  time?: string;
  /** 수첩(DEC-153): 장면이 끝나면 적히는 것 — todo = 업무 장부 키(data/notebook-pages.json todos) */
  book?: { todo?: string[]; note?: string[] };
  /** to = 이 장면 답의 관계 보상을 받는 멤버 */
  end?: TutEnd; calluse?: boolean; lines: TutLine[]; choice?: { id: string; to?: string; options: TutOpt[] }; after?: TutLine[];
  /** 이벤트 관리자로 고친 장면이면 고치기 전 원고 */
  raw?: TutScene;
}
/** 저녁 LINK 한 통. 새 틀(표승재 21:47): before = 고른 글 앞에 끼는 줄 · after = 고른 글 뒤 줄 · call = 이어지는 통화(out = 매니저가 걸어 바로 연결 · in = 승재가 걸어 옴) · post = 통화가 끝난 뒤 줄. 옛 틀(안준희, links.d2legacy)은 after · set만. */
export interface TutLinkReply {
  id: string; label: string; sub?: string; set?: Record<string, string>; after: TutLine[]; before?: TutLine[]; post?: TutLine[];
  call?: { mode: 'out' | 'in'; ring?: string; lines: TutLine[] }; rel?: RelBy; skill?: string; free?: boolean; noExp?: boolean;
}
interface TutLink { time?: string; from?: string; lines: TutLine[]; replies: TutLinkReply[] }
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
  if (f) {
    (f.flags ??= {})[k] = v;
    syncTodos(st, (e) => tutCond(st, RULES, e)); // 공개 칸이 바뀌면 끝난 할 일에 체크(DEC-153 N3)
  }
}
export const tutSeen = (st: GameState, id: string): boolean => !!tutFlags(st)[`s:${id}`];
/** 대본 장면이 켜진 판: 새 저장 · 대본으로 시작함 · 「안내 건너뛰기」 아님 · 첫 주 안내 건너뛰기 아님. */
export function scenesOn(st: GameState): boolean {
  const f = fixedOfT(st);
  // 자유 편성은 조작 안내만 끈다. 도입부를 생략했던 기존 저장도 오늘부터 사건을 받는다.
  if (weekly(st) && st.day<=63) return !!f;
  return !!f && !!f.script && !f.skipped && !st.opening?.skipTips;
}

// ── 조건 ────────────────────────────────────────────
const okGrade = (g: string | undefined) => g === 'success' || g === 'great';
const GRADE_RANK: Record<string, number> = { botch: 0, fail: 1, success: 2, great: 3 };
/** 둘째 날 21:47 LINK(표승재) · 예전 둘째 날 LINK(안준희 — 옛 저장의 방을 그대로 보존) */
export const LINK_NEW = 'tut:link2';
export const LINK_OLD = 'tut:link1';
export const isTutLink = (tpl: string): boolean => tpl === LINK_NEW;

/** 준희 부탁에 한 답: time 시간 확인 · front 다 같이 앞부분 · read 열었지만 답 안 함(나중에 · 선 긋기) · none 첫 연락 자체가 없음. */
export function junheeAns(st: GameState): 'time' | 'front' | 'read' | 'none' {
  if (!fixedOfT(st)) return 'none';
  // 18:12 대면에서 고른 답(선택 즉시 칸에 기록)이 먼저 — 21:47 승재 LINK를 열었는지 · 답했는지와 상관없음. 옛 저장은 예전 안준희 톡 칸 · 답이 같은 칸에 있음
  const a = tutFlags(st)['junhee.ans'];
  if (a === 'time' || a === 'front') return a;
  const old = st.chat?.threads.find((t) => t.id === LINK_OLD);
  if (!old) return 'none';
  const c = old.chosen[0];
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
  const keys = tkKeys(fl, dayS === undefined ? st.day : weekly(st)&&dayS==='2' ? 8 : Number(dayS), task!, member);
  return okOnly ? keys.some((k) => okGrade(fl[k])) : keys.length > 0;
}
const T2 = (R: Rules) => R.opening.fixed4Tut2;

/** DAY 5에 올린 공식 글(올린 사실이 칸에 있고 글이 실제로 있을 때만). */
function officialPost(st: GameState) {
  if (!tutFlags(st)['d5.photo']) return undefined;
  return st.feed?.posts.find((p) => p.kind === 'official' && Math.floor(p.at / 1440) === greetingDay(st) && !!p.signal?.startsWith('official_'));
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
const tiredMember = (st: GameState): string | null => tutFlags(st)['d5.tired.who'] ?? st.feed?.signals.find((x) => x.kind === 'official_tired' && x.day === greetingDay(st))?.members[0] ?? null;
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
  if (a.startsWith('clue:')) return clueReady(st, a.slice(5)); // 수첩 단서가 다 모임(DEC-153 N7)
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
    case 'roomok': return !!st.firstWeek08 || roomOk(st, R);
    case 'plannerKnows': return plannerKnows(st, R);
    case 'official:posted': return weekly(st) ? st.firstWeek08?.decision==='posted' : st.feed?.officialDay === st.day;
    case 'official:any': return st.feed?.officialDay != null && st.feed.officialDay < st.day;
    case 'fan:team': {
      const sig = st.feed?.signals ?? [];
      return !!st.feed?.posts.some((p) => p.kind === 'fan' && p.at <= absNow(st) && sig.some((x) => x.id === p.signal && x.kind === 'team'));
    }
    case 'met:done': return !!flags['met'];
    // DAY 3 §4 촬영: 오늘 네 명 합동 연습 · 그룹 촬영을 함 / 끝 동작까지 찍힘(오늘 판정이 성공) / 단체 영상이 나옴(찍었고 끝까지 찍었거나 다시 찍음)
    case 'shoot4': return tkAtom(st, flags, 'train_team4', false) || tkAtom(st, flags, 'field_shoot', false);
    case 'shootok': if(st.firstWeek08?.day3)return !!st.firstWeek08.video&&!flags['d3.reshoot'];
      return tkAtom(st, flags, 'train_team4', true) || tkAtom(st, flags, 'field_shoot', true);
    case 'take:full': if(st.firstWeek08?.day3)return !!st.firstWeek08.video;
      return flags['d3.shoot'] === 'go' && (tkAtom(st, flags, 'train_team4@2', true) || tkAtom(st, flags, 'field_shoot@2', true) || flags['d3.reshoot'] === '1');
    case 'take:cut': if(st.firstWeek08?.day3)return flags['d3.shoot']==='go'&&!st.firstWeek08.video;
      return flags['d3.shoot'] === 'go' && !(tkAtom(st, flags, 'train_team4@2', true) || tkAtom(st, flags, 'field_shoot@2', true) || flags['d3.reshoot'] === '1');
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
export interface TutLineView extends Edited { standingCue?: StandingCue; page?: string; focus?: string; speakerphone?: boolean; who: string; name: string; text: string; mood?: string; kind?: 'note' | 'inner' | 'result'; /** 고른 답으로 바뀐 지표와 관계(kind 'result') */ gauges?: FxGauge[]; rel?: RelMove[]; emote?: string; cam?: string }
export interface TutOptView { gains?: ChoiceGain[]; id: string; label: string; sub?: string; /** 답 앞의 작은 기술 이름(DEC-138) */ skill?: string; lines: TutLineView[]; size?: number }
export interface TutView {
  /** 아직 시작하지 않은 새 이벤트. 화면이 act.tut.start를 부른다 */
  fresh?: true;
  /** 이벤트 관리자로 고친 장면이면 고치기 전 줄 수 */
  size?: { lines: number; after: number };
  id: string; slot: TutSlot; art: string; chapter: string;
  lines: TutLineView[]; choice: { id: string; options: TutOptView[]; picked: string | null } | null; after: TutLineView[];
  end: TutEnd | null;
  /** 화면 시계(DAY 2 오후 장면 등, 없으면 그때 시각) */
  time?: string;
  /** 고른 뒤 한 줄 결과(관계 · 기술 경험, 이미 준 것만) */
  result?: string;
  /** 고른 답이 실제로 바꾼 공개 관계 값(호감도 c · 신뢰도 r · 경계심 g)만 — 대본 로그 결과 줄용(DEC-150). 숨김 값 없음, 바뀐 게 없으면 없음 */
  rel?: TutRelDelta[];
  /** 고를 때의 관계 단계 전후 · 저장해 둔 이름(연출 DEC-195) */
  relStage?: TutRelStage[];
  /** 고른 답으로 바뀐 지표(LINK 왼쪽 게이지와 같은 그림) */
  gauges?: FxGauge[];
  /** 기록 한 줄(rec)이 이 장면에 보였나 — 끝나면 밤 화면의 「오늘 기록」 상자는 겹치지 않게 접음 */
  rec: boolean;
}
/** 멤버 한 명의 공개 관계 값 변화(0은 빠짐) */
export interface TutRelDelta { who: string; c?: number; r?: number; g?: number }
export interface TutRelStage { id: string; from: number; to: number; was: string; now: string }
const parseGauges = (s: string | undefined): FxGauge[] => { try { return s ? (JSON.parse(s) as FxGauge[]) : []; } catch { return []; } };
const parseRelStage = (s: string | undefined): TutRelStage[] => { try { return s ? (JSON.parse(s) as TutRelStage[]) : []; } catch { return []; } };
/** 칸에 남긴 `T02:c1,r2;T03:g-1` 모양 글 → 변화 목록. 모양이 틀리면 건너뜀 */
export function parseRel(s: string | undefined): TutRelDelta[] {
  const out: TutRelDelta[] = [];
  for (const seg of (s ?? '').split(';')) {
    const cut = seg.indexOf(':');
    if (cut <= 0) continue;
    const d: TutRelDelta = { who: seg.slice(0, cut) };
    for (const b of seg.slice(cut + 1).split(',')) {
      const m = /^([crg])(-?\d+(?:\.\d+)?)$/.exec(b);
      if (m && Number(m[2])) d[m[1] as 'c' | 'r' | 'g'] = Number(m[2]);
    }
    if (d.c || d.r || d.g) out.push(d);
  }
  return out;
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
  return { who: l.who, name, text, ...(l.n === undefined ? {} : { n: l.n, ...(l.add ? { add: l.add } : {}), ...(l.was ? { was: l.was } : {}) }), ...(l.standingCue ? { standingCue: l.standingCue } : {}), page: l.page, focus: l.focus, ...(l.speakerphone ? { speakerphone: true } : {}), ...(l.mood ? { mood: l.mood } : {}), ...(l.kind ? { kind: l.kind } : {}), ...(l.emote ? { emote: l.emote } : {}), ...(l.cam ? { cam: l.cam } : {}) };
}
const lines = (st: GameState, R: Rules, ls: TutLine[] | undefined, out: { rec: boolean }): TutLineView[] => {
  const v = tokens(st);
  return (ls ?? []).flatMap((l) => { const x = view1(st, R, l, v, out); return x ? [x] : []; });
};
/** 고친 장면의 줄 번호를 「원래 이 판에서 보이던 순서」로 바꾼다. size = 원래 보이던 줄 수 */
function placed(st: GameState, R: Rules, ls: TutLine[] | undefined, raw: TutLine[] | undefined, out: { rec: boolean }) {
  const rows = lines(st, R, ls, out), v = tokens(st);
  const shown = (raw ?? []).flatMap((l, i) => (view1(st, R, l, v, { rec: false }) ? [i] : []));
  return { rows: rows.map((l) => ({ ...l, n: Math.max(0, shown.filter((i) => i <= (l.n ?? 0)).length - 1) })), size: shown.length };
}
/** 원래 대본의 from번째 줄부터 until번째 앞까지(음수 = 끝에서). 이벤트 관리자로 줄을 넣거나 빼도 같은 대목을 고른다 */
export function part(ls: TutLineView[], from: number, until = Infinity, size = ls.length): TutLineView[] {
  const [a, b] = [from, until].map((x) => (x < 0 ? size + x : x)) as [number, number];
  return ls.filter((l, i) => (l.n ?? i) >= a && (l.n ?? i) < b);
}

/** 장면 답의 보상 정보(대본 효과표의 rel · skill). 보상이 없는 답이면 null. */
function optMeta(sc: TutScene, o: TutOpt, R: Rules): RewardMeta | null {
  if (!sc.choice?.to || (!o.rel && !o.skill && !o.noExp)) return null;
  return rewardOf({ key: `tut:${sc.id}:${o.id}`, label: o.label, kind: 'member', topic: 'tutorial', inline: { skill: o.skill, rel: o.rel, free: o.free, noExp: o.noExp } }, R);
}
/** 장면 하나를 화면용으로(조건에 안 맞는 줄은 뺌, 이미 고른 답은 picked). */
interface ChoiceGain { label: string; direction: 'up' | 'down' }

/** 같은 지급 함수를 복사본에만 적용해 일일 한도, 재지급 방지, 상한을 반영한다. */
function previewChoice(st: GameState, R: Rules, sc: TutScene, o: TutOpt) {
  const meta = optMeta(sc, o, R);
  if (!meta || !sc.choice?.to) return {};
  const talkId = `tut:${sc.id}`;
  const result = payTalk(structuredClone(st), R, { key: `${talkId}:${o.id}`, talkId, label: o.label, meta, targets: [sc.choice.to] });
  const gains: ChoiceGain[] = [];
  if (result?.exp) gains.push({label: skillName(result.exp.skill), direction: 'up'});
  for (const part of result?.parts ?? []) {
    if (part.skill) gains.push({label: SKILL_LABEL[part.skill.id], direction: 'up'});
    for (const [k, label] of [['c', REL_LABEL.chemi], ['r', REL_LABEL.rapport], ['g', REL_LABEL.guard]] as const) {
      const by = part[k];
      if (by) gains.push({label, direction: by > 0 ? 'up' : 'down'});
    }
  }
  return { skill: skillHint(st, R, meta, talkId), gains };
}

// 이미 진행 중인 수요일 저장은 원래 장면 순서를 따른다.
export function beginCameraDay(st:GameState,R:Rules){
  const w=st.firstWeek08;
  if(st.day!==2||!w||w.day3||!shortIntro(st)||!scenesOn(st)||tutSeen(st,'d3.files'))return;
  w.day3='request';
}
export function cameraAnswer(st:GameState,R:Rules,film:boolean){
  if(st.day!==2||st.firstWeek08?.day3!=='plan'||!tutChoose(st,'d1.greet',film?'B':'A',R))return false;
  tutDone(st,R,'d1.greet');
  tutChoose(st,'d3.shoot',film?'go':'skip',R);
  tutIntroMark(st,['d3.shoot']);
  if(tutCond(st,R,'ans:front&!done'))tutDone(st,R,'d3.front');
  return true;
}
export function answerRetake(st:GameState,R:Rules,id:string){
  if(st.day!==2||st.firstWeek08?.day3!=='retry'||!st.studio||!tutChoose(st,'d3.reshoot',id,R))return false;
  tutDone(st,R,'d3.reshoot');
  st.firstWeek08.day3='plan';
  st.studio.paused=false;
  return true;
}
export function cameraBonus(st:GameState,R:Rules){
  const sc=tutScene('d3.files')!;
  return tutView(st,R,{...sc,chapter:'승재 · 개인 영상',lines:[...sc.lines.slice(7,11),sc.lines.at(-1)!]});
}
// 픽스 대본 보존. 회상과 이동 장면도 현재 날짜가 아니라 장면 속 시점으로 읽는다.
const edits: Record<string, Record<string, Record<string,string>>> = speechEdits;
function spoken(scene: string, rows: TutLine[] | undefined) {
  const source = extras.find(part => part.id === scene)?.source ?? scene;
  return rows?.map(l => {
    const text = edits[scene]?.[l.who]?.[l.text] ?? edits[source]?.[l.who]?.[l.text];
    return typeof text === 'string' ? {...l,text} : l;
  });
}
export function tutView(st: GameState, R: Rules, sc: TutScene): TutView {
  return tutorialChannels(st,fullView(st,R,sc));
}
/** 이 판에서 실제로 읽는 원고(자르기 · 고친 말까지). 이벤트맵 글 대조에도 쓴다 */
export function sceneScript(st: GameState, sc: TutScene): TutScene {
  const first=firstCopy(st,sc);
  if(first)sc=first;
  else{
  const beat=sc.id;
  if(partSource(beat))sc=tutScene(partSource(beat)!)!;
  const friday = sc.id==='d5.office'||sc.id==='d5.held';
  if(friday ? fridayStory(st) : shortIntro(st))sc=editScene(sc,TS.scenes,!!st.firstWeek08?.practiceAnswer,!!st.firstWeek08?.day2);
  if(st.firstWeek08 && sc.id==='d3.time-a')sc={...sc,lines:week08.morning.lines,after:week08.morning.after,time:week08.morning.time};
  if(st.firstWeek08 && (sc.id==='d4.junhee'||sc.id==='d4.junhee-a'))sc={...sc,lines:week08.thanks[sc.id]};
  if(weekly(st)||(st.day===0&&sc.id.startsWith('d1.')&&(!st.firstWeek08||shortIntro(st))))sc=weeklyCopy(sc);
  if(weekly(st))sc=beatCopy(st,beat,adaptWeekly(st,sc,tutScene('d2.practice')!));
  }
  const script = { ...sc, lines: spoken(sc.id, sc.lines)!, ...(sc.choice ? { choice: { ...sc.choice, options: sc.choice.options.map((o) => ({ ...o, ...(o.lines ? { lines: spoken(sc.id, o.lines) } : {}) })) } } : {}), ...(sc.after ? { after: spoken(sc.id, sc.after) } : {}) };
  // 이벤트맵과 게임에서 같은 조건부 지문을 사용한다. 기록이 없는 날은 둘 다 숨긴다.
  if (script.id === 'd1.night') {
    const { ok, bad } = tutorialJson.record.day0;
    script.lines = script.lines.flatMap(l => l.rec === 'day0' ? [
      { who: '', text: ok, when: 'j0ok' },
      { who: '', text: bad, when: 'j0&!j0ok' },
    ] : [l]);
  }
  return applyEdits(script);
}
const AXIS = [['c', 'chemi'], ['r', 'rapport'], ['g', 'guard']] as const;
/** 답과 대본 효과표를 한 줄로(원고가 바뀌면 멈추는 시험이 읽는다): ▸ 답 {표승재::호감도+2}{나::마음+1} */
export function choiceRow(sc: TutScene, o: TutOpt): string {
  const meta = optMeta(sc, o, RULES);
  if (!meta) return optionText(o);
  const rel = AXIS.flatMap(([k, key]) => { const n = meta.rel[k]; return n ? [`${REL_LABEL[key]}${n > 0 ? '+' : ''}${n}`] : []; }).join(', ');
  return `${optionText(o)} ${rel && `{${NAMES[sc.choice!.to!]}::${rel}}`}${meta.noExp ? '' : `{나::${skillName(meta.skill)}+${RULES.talk.expPerTalk}}`}`.trimEnd();
}
function fullView(st: GameState, R: Rules, sc: TutScene): TutView {
  sc=sceneScript(st,sc);
  const out = { rec: sc.id === 'd1.night' && sc.lines.some(l =>
    (l.when === 'j0ok' || l.when === 'j0&!j0ok') && tutCond(st, R, l.when)) };
  const ch = sc.choice;
  const saved = ch ? tutFlags(st)[`c:${sc.id}.${ch.id}`] ?? null : null;
  const picked = saved && !tutSeen(st, sc.id) && !ch!.options.some((o) => o.id === saved) ? null : saved; // 읽던 중에 없어진 답은 다시 고른다
  const result = ch && picked ? tutFlags(st)[`r:${sc.id}.${ch.id}`] : undefined;
  const rel = ch && picked ? parseRel(tutFlags(st)[`rp:${sc.id}.${ch.id}`]) : [];
  const gauges = ch && picked ? parseGauges(tutFlags(st)[`fx:${sc.id}.${ch.id}`]) : [];
  const relStage = rel.length ? parseRelStage(tutFlags(st)[`rs:${sc.id}.${ch!.id}`]) : [];
  const raw = sc.raw;
  const body = raw && placed(st, R, sc.lines, raw.lines, out), tail = raw && placed(st, R, sc.after, raw.after, out);
  const rows = body && tail ? { lines: body.rows, after: tail.rows, size: { lines: body.size, after: tail.size } } : { lines: lines(st, R, sc.lines, out), after: lines(st, R, sc.after, out) };
  const reply = (o: TutOpt) => { const p = raw && placed(st, R, o.lines, raw.choice?.options.find((x) => x.id === o.id)?.lines, out); return p ? { lines: p.rows, size: p.size } : { lines: lines(st, R, o.lines, out) }; };
  return {
    ...(sc.time ? { time: sc.time } : {}), ...(result ? { result } : {}), ...(rel.length ? { rel } : {}), ...(relStage.length ? { relStage } : {}), ...(gauges.length ? { gauges } : {}),
    id: sc.id, slot: sc.slot, art: sc.art ?? 'tut/office', chapter: sc.chapter ?? '',
    ...rows,
    choice: ch ? { id: ch.id, picked, options: ch.options.filter((o) => o.id === picked || tutCond(st, R, o.when)).map((o) => ({ id: o.id, label: o.label, ...(o.sub ? { sub: o.sub } : {}), ...(picked ? {} : previewChoice(st, R, sc, o)), ...reply(o) })) } : null,
    end: sc.end ?? null,
    rec: out.rec,
  };
}
const guestScenes: TutScene[] = rivalWeek as TutScene[];
export const tutScene = (id: string): TutScene | undefined => id===firstRehearsal.id ? firstRehearsal : TS.scenes.find((s) => s.id === id) ?? guestScenes.find(s=>s.id===id) ?? scriptScene(id) ?? sideScene(id,TS.scenes) ?? placeScene(id);
/** 하루 중간에 나올 이야기 가운데 아직 안 본 것. 하루는 이미 끝나 있으므로 밤의 급한 일은 따지지 않는다 */
const over=(st:GameState,id:string)=>isEvent(id)?!ready(st,id):tutSeen(st,id);
export const beatView=(st:GameState,R:Rules,spot:Spot):TutView|null=>{
  const id=spotIds(st,spot).find(x=>!over(st,x));
  return !id?null:isEvent(id)?eventView(st,R,id):tutView(st,R,tutScene(id)!);
};
/** 오늘 연습실 라이브 사이에 나올 이야기가 남았는가 */
export const beatsLeft=(st:GameState):boolean=>(['start','noon','end'] as const).some(k=>spotIds(st,k).some(x=>!over(st,x)));
/** 다시 열었을 때 이어 볼 자리: 0 연습 전 · 1 오전 연습 · 2 점심 · 3 오후 연습 */
export function beatStep(st:GameState):number{
  const seen=(k:Spot)=>spotIds(st,k).filter(x=>over(st,x)).length,all=(k:Spot)=>spotIds(st,k).length;
  if(seen('start')<all('start'))return 0;
  if(all('noon')&&seen('noon')===all('noon'))return 3;
  const noon=spotIds(st,'noon')[0];
  return noon&&over(st,noon)?2:all('start')?1:0;
}
/** 소개 · 프롤로그처럼 화면이 직접 부르는 장면(이미 본 장면이면 null). */
export function tutGet(st: GameState, R: Rules, id: string): TutView | null {
  if(shortIntro(st)&&id==='d1.rehearsal')return null;
  const sc = tutScene(id);
  if (!sc || tutSeen(st, id)) return null;
  const f = fixedOfT(st);
  if (!f || !f.script || (sc.slot !== 'prologue' && (f.skipped || st.opening?.skipTips))) return null;
  return tutView(st, R, sc);
}

const dayOk = (st: GameState, sc: TutScene): boolean => (sc.dayMin !== undefined ? st.day >= sc.dayMin && (sc.dayMax === undefined || st.day <= sc.dayMax) : sc.day === st.day);
/** 지금 보일 장면(없으면 null): 날 · 시간대가 맞고, 안 봤고, 조건이 맞고, 급한 사건 · 전화가 없을 때. 하루에 여러 장면이면 파일 순서대로 하나씩. */
export function tutPick(st: GameState, R: Rules, slot: Exclude<TutSlot, 'prologue' | 'intro'>): TutView | null {
  const t = tutFlags(st)['test:scene']; // 이벤트 툴의 테스트 플레이가 고른 장면(src/dev/test-start.ts)
  if (t && !tutSeen(st, t)) return tutView(st, R, tutScene(t)!);
  // Old saves can finish the first-night contact they already started.
  if(weekly(st)&&!week1Day(st)&&st.day===0&&tutSeen(st,'d1.first-practice'))return null;
  if(weekly(st)&&(st.day>0||week1Day(st))){
    if(!fixedOfT(st)||busy(st))return null;
    for(const id of weeklyScenes(st,slot)){
      if(over(st,id))continue;
      if(isEvent(id))return eventView(st,R,id);
      if(st.mode!=='active')continue; // 본편은 활동기에만, 새 이벤트는 공백기에도
      if(st.day===7&&id.startsWith('d1.')&&!tutSeen(st,'d1.first-practice'))continue;
      if((id.startsWith('w08')||id.startsWith('w10'))&&!st.opening?.t4?.script&&!st.firstWeek08?.edition)continue;
      if(id.startsWith('w10')&&!['T01','T02','T03','T20'].every(who=>st.members.some(m=>m.id===who)))continue;
      if(id.endsWith('.link')&&!tutSeen(st,id==='w02.link'?'w02.office':id.split('.')[0]!))continue;
      const sc=tutScene(id)!;
      if(id==='w03.side-cover' ? !tutSeen(st,'w3.files')&&!tutSeen(st,'d3.files') :
         id!=='d7.exit'&&id!=='d2.doha'&&id!=='d3.front'&&st.day>=7&&!tutCond(st,R,sc.when))continue; // 첫 주 장면은 원고의 조건을 따지지 않는다
      return tutView(st,R,sc);
    }
    return null;
  }
  if (st.firstWeek08 && st.day>=5 && (!shortIntro(st)||st.day>7)) return null;
  if (!scenesOn(st) || st.opening?.stage !== 'play' || fixedOfT(st)?.intro !== 'done' || busy(st)) return null;
  // 첫 주 주말은 오전/오후 개인 일정으로 진행한다. 회사 업무나 손패를 만들지 않는다.
  if(shortIntro(st)&&firstWeekend(st)){
    const w=st.firstWeek08?.weekend;
    const am=w?.day===st.day&&!!w.am,pm=w?.day===st.day&&!!w.pm;
    if(slot==='report'||slot!==(pm?'night':'morning'))return null;
    const ids=st.day===5
      ? !am ? [] : pm ? ['d6.chair','d6.ask','d6.meet-known','d6.meet-known-b','d6.meet-unknown']
        : ['d6.fatigue','d6.visit','d6.doha','d6.pick']
      : !am ? ['d7.report'] : pm ? ['d7.exit']
        : ['d7.rental','d7.rental-pre','d7.call','d7.link'];
    for(const id of ids){
      const sc=tutScene(id)!;
      if(tutSeen(st,id)||!tutCond(st,R,sc.when))continue;
      // 일요일의 대화와 월요일 정산 창은 별개다. 휴무일에는 업무 탭으로 보내지 않는다.
      return tutView(st,R,{...sc,end:undefined});
    }
    return null;
  }
  if (slot === 'morning') {
    if (st.phase !== 'morning' && st.phase !== 'queue') return null;
    if (st.day > 0 && handActive(st, R) && st.hand?.day !== st.day) return null;
  } else if (slot === 'night') {
    if (st.phase !== 'night') return null;
  } else {
    const rep = openWeekReport(st);
    if (!rep || rep.day !== st.day) return null;
  }
  const b=shortIntro(st);
  if(b&&st.day===4&&slot==='morning')return st.firstWeek08?.decision?null:tutGet(st,R,'d5.office');
  if(b&&slot==='night'&&st.day===0&&!week1Day(st)&&!st.naming?.group&&!tutSeen(st,'d1.night'))return tutGet(st,R,'d1.night');
  if(b&&st.day===2&&st.firstWeek08?.day3){
    if(slot==='morning'){
      if(st.firstWeek08.day3==='request'){
        if(tutCond(st,R,'ans:time&!done'))return tutGet(st,R,'d3.time-a');
        if(tutCond(st,R,'!ans:time&!ans:front'))return tutGet(st,R,'d3.none');
      }
      if(st.firstWeek08.day3!=='files')return null;
      const sc=tutScene('d3.files')!;
      return tutView(st,R,{...sc,chapter:'DAY 3 · 사무실',time:tutSeen(st,'d3.time-a')?'09:30':'08:03',
        end:{label:'일정 편성하기'}});
    }
    if(slot==='night'){
      if(st.firstWeek08.day3!=='plan')return null;
      const night=tutGet(st,R,'d3.night');
      if(!night)return null;
      // 실행 중 고른 답은 그대로 읽는다. 결과를 확정하기 전에 촬영 성공이나 재촬영을 가정하지 않는다.
      const before:TutLineView[]=[];
      for(const id of ['d3.shoot','d3.reshoot']){
        const shot=tutView(st,R,tutScene(id)!);
        const answer=shot.choice?.options.find(o=>o.id===shot.choice?.picked);
        if(answer)before.push(...answer.lines,...shot.after);
      }
      return {...night,lines:[...before,...night.lines],chapter:'DAY 3 · 퇴근 직전',time:'퇴근 직전'};
    }
  }
  if(b&&slot==='morning'){
    if(st.day===1&&st.firstWeek08?.day2==='junhee')return tutGet(st,R,'d2.practice');
    if(st.day===2&&tutSeen(st,'d3.files')&&!tutSeen(st,'d1.greet'))return tutGet(st,R,'d1.greet');
    if(st.day===3&&tutFlags(st)['b.doha']==='yes'){
      const next=tutGet(st,R,'b.drama')??tutGet(st,R,'d2.doha');
      if(next)return next;
    }
  }
  // 강제 영상 촬영을 전제로 하는 파일 확인 장면은 자유 편성에서 열지 않는다.
  const sc = TS.scenes.find((x) => !(st.firstWeek08?.free && x.id==='d3.files') && !(b&&x.id==='d2.doha') && x.slot === slot && dayOk(st, x) && !tutSeen(st, x.id) && tutCond(st, R, x.when));
  return sc ? tutView(st, R, sc) : null;
}
/** 코치 · 안내가 비켜야 하나: 지금 보일 대본 장면이 있음. */
export const tutPending = (st: GameState, R: Rules): boolean =>
  (st.phase === 'night' ? !!tutPick(st, R, 'night') : !!tutPick(st, R, 'morning') || !!tutPick(st, R, 'report'));

// ── 저장 ────────────────────────────────────────────
/** 답 고르기(장면마다 한 번 — 다시 불러도 같은 답). 막혔으면 false. 몇 답은 실제 일을 함께 한다: 걱정 반응 글 속 멤버를 칸에 남기고, 「지금 물어본다」는 그 멤버에게 LINK로 먼저 연락(실제 먼저 연락 횟수를 씀). */
export function tutChoose(st: GameState, sceneId: string, optId: string, R: Rules = RULES): boolean {
  if (isEvent(sceneId)) return eventChoose(st, R, sceneId, optId);
  const sc = tutScene(sceneId);
  const script = sc && sceneScript(st, sc).choice?.options, raw = sc?.choice?.options;
  const opt = script?.find((o) => o.id === optId) ?? raw?.find((o) => o.id === optId);
  if (!sc || !sc.choice || !opt || !fixedOfT(st)) return false;
  const key = `c:${sc.id}.${sc.choice.id}`, saved = tutFlags(st)[key];
  if (saved && (tutSeen(st, sc.id) || [...script ?? [], ...raw ?? []].some((o) => o.id === saved))) return false;
  if (sc.id === 'd5.react-tired') {
    const who = tiredMember(st);
    if (opt.id === 'now' && (!who || !canAsk(st, R))) return false; // 연락할 수 없으면 고를 수 없음(화면에서도 안 보임)
    if (who) setFlag(st, 'd5.tired.who', who);
    if (opt.id === 'now' && who) sendFirst(st, who, 'hi', R);
  }
  if (sceneId===firstRehearsal.id && st.firstWeek08 && (optId==='yes'||optId==='no'))
    st.firstWeek08.practiceAnswer=optId;
  setFlag(st, key, opt.id);
  for (const [k, v] of Object.entries(opt.set ?? {})) setFlag(st, k, v);
  if(weekly(st)&&sc.id==='d2.junhee')setFlag(st,'junhee.ansday',String(st.day));
  // 대본 효과표(DAY 2 15:10 · 18:12): 고른 답 하나의 관계 · 기술 경험을 한 번만(같은 키는 다시 안 줌 — 다시 읽기 · 불러오기에도)
  const at = `${sc.id}.${sc.choice.id}`, moved = watchRel(st, R), meta = optMeta(sc, opt, R);
  let got: FxGauge[] = [];
  if (meta && sc.choice.to) {
    const res = payTalk(st, R, { key: `tut:${sc.id}:${opt.id}`, talkId: `tut:${sc.id}`, label: opt.label, meta, targets: [sc.choice.to] });
    if (res?.text) setFlag(st, `r:${at}`, res.text);
    got = [...(res?.parts ?? []).flatMap((x) => AXIS.map(([k, key]) => (x[k] ? gaugeOf(st, R, x.member, key, x[k]!) : null))), ...(res?.exp ? [gaugeOf(st, R, 'manager', res.exp.skill, res.exp.by)] : [])].filter((x) => x !== null);
  }
  const more = note(st, R, 'TUT/' + sc.id, opt.id);
  if (more.length) got = joinGauges(got, more);
  if (got.length) setFlag(st, `fx:${at}`, JSON.stringify(got));
  // 공개 관계 값 변화만 구조로 남김(대본 로그 결과 줄 · DEC-150, 연출 DEC-195). 기술 · 숨김 값은 안 남김
  const rel = moved(got);
  if (rel.length) {
    setFlag(st, `rp:${at}`, rel.map((x) => `${x.id}:${AXIS.flatMap(([k]) => (x[k] ? [k + x[k]] : [])).join(',')}`).join(';'));
    setFlag(st, `rs:${at}`, JSON.stringify(rel.map(({ id, from, to, was, now }) => ({ id, from, to, was, now }))));
  }
  return true;
}
/** 장면 끝: 장면의 set · 봤음 · (통화 장면이면) 오늘 통화 사용 · (기록 줄이 보였으면) 오늘 기록 상자 접기. 두 번 불러도 한 번. */
export function takeDohaStory(st:GameState,R:Rules){
  if((weekly(st)||shortIntro(st))&&tutPick(st,R,'morning')?.id==='d4.morning'&&tutDone(st,R,'d4.morning'))setFlag(st,'b.doha','yes');
}
export function tutDone(st: GameState, R: Rules, id: string): boolean {
  if (isEvent(id)) return eventDone(st, R, id);
  const sc = tutScene(id);
  if (!sc || !fixedOfT(st) || tutSeen(st, id)) return false;
  if ((id === 'd1.name' || id === 'd1.named') && week1Day(st) && !st.naming?.group) return false; // 이름을 지어야 넘어감(DEC-393)
  if (guestScenes.includes(sc) && sc.choice && !tutFlags(st)[`c:${id}.${sc.choice.id}`]) return false;
  if(shortIntro(st)){
    if(id==='d1.greet'&&(st.day!==2||!tutFlags(st)['c:d1.greet.greet']))return false;
    if(id==='d1.named'&&!st.naming?.group)return false;
    // DEC-212 순서: 첫 만남 → 팀 이름 → 첫 연습 → 연습 영상 → 첫 일정. 영상까지 먼저 본 판은 이름을 지으면 소개 끝.
    // DEC-393: 첫 만남이 끝나면 바로 첫 주 일정으로. 팀 이름은 월요일 오전 연습을 마친 오후에 짓는다
    if(st.day===0&&id==='d1.meet'&&!st.naming?.group&&!tutSeen(st,'d1.first-practice')){
      fixedOfT(st)!.intro='done';
      setFlag(st,WEEK1_FLAG,'1');
    }else if(st.day===0&&!week1Day(st)){
      const f=fixedOfT(st)!;
      if((id==='d1.meet'||id==='d1.night')&&!st.naming?.group)f.intro='name';
      else if(id==='d1.night'&&f.intro==='greet')f.intro='done';
    }
    // DEC-391: 이름을 지으면 바로 첫 주 일정으로. 첫 연습 이야기는 월요일 연습 앞뒤에 나온다. 이미 읽기 시작한 저장은 옛 순서대로
    if(id==='d1.named'&&!week1Day(st)){
      const started=tutSeen(st,'d1.first-practice');
      fixedOfT(st)!.intro=started&&!tutSeen(st,'d1.night')?'greet':'done';
      if(!started&&!tutSeen(st,'d1.night'))setFlag(st,WEEK1_FLAG,'1');
    }
    if(id==='d3.files'&&st.firstWeek08?.day3)st.firstWeek08.day3='plan';
    if(id==='d2.practice'&&st.firstWeek08?.day2){
      if(st.day!==1||st.firstWeek08.day2!=='junhee')return false;
      st.firstWeek08.day2='plan';
      st.minute=R.dayStartMinute+R.hand.slotMinutes.am;
    }
  }
  if (scriptScene(id)?.choice&&!tutFlags(st)['c:'+id+'.reply'])return false;
  if (id === 'd1.dm' && !tutFlags(st)['c:d1.dm.heart']) return false;
  if (id === 'd1.group' && !tutSeen(st, 'd1.dm')) return false;
  if(weekly(st)&&id==='d4.morning')setFlag(st,WEEK4_FLAG,'1');
  if(weekly(st)&&id==='w08')setFlag(st,WEEK8_FLAG,'1');
  setFlag(st, `s:${id}`, '1');
  note(st, R, 'TUT/' + id);
  markSeen(st, id);
  if(weekly(st)&&(id==='d6.visit'||id==='w08'))pulseLinkLife(st,R,'morning');
  for (const [k, v] of Object.entries(sc.set ?? {})) setFlag(st, k, v);
  if (sc.calluse) ensureChat(st).callDay = st.day;
  for (const k of sc.book?.todo ?? []) addTodo(st, k);
  for (const k of sc.book?.note ?? []) addNote(st, k);
  syncTodos(st, (e) => tutCond(st, RULES, e));
  const view = tutorialChannels(st,fullView(st,R,sc),true);
  if(id.endsWith('.link')&&id!=='w02.link'&&scriptScene(id)){
    const room=id==='w08.link'?'T01':'T02';
    introLog(st,'intro:'+id,room,view.lines.filter(l=>l.who==='manager'||l.who===room).map(l=>[l.who,l.text]));
  }
  if(weekly(st)&&id==='w02.office'&&open(st,'TUT/w02.link'))tutDone(st,R,'w02.link'); // 단톡은 따로 장면을 띄우지 않고 LINK로 도착(DEC-355)
  if (id === 'd1.dm' || id === 'd1.group') saveIntroThread(st, view);
  if(weekly(st)&&id==='d1.greet'&&st.firstWeek08)st.firstWeek08.video=true;
  if (id==='d3.time-a' && st.firstWeek08) saveIntroThread(st, {...view,lines:[],after:part(view.after,0,week08.morning.after.length,view.size?.after)}, st.day*1440+543);
  if(st.firstWeek08 && id==='d3.files')introLog(st,'intro:files','T01',[['T01',`영상 11개 · 내부 공유　${st.group.name}_표승재.mp4`]]);
  if(st.firstWeek08 && (id==='d3.shoot'||id==='d3.reshoot')){
    st.firstWeek08.video=tutCond(st,R,'f:d3.shoot=go&shootok')||tutFlags(st)['d3.reshoot']==='1';
  }
  if (view.rec) setFlag(st, `rec.${st.day}`, '1');
  return true;
}
// 첫날 밤에 읽은 내용과 선택한 답만 LINK에 보관. 혼잣말·다음 날의 연락 기회는 제외한다.
function saveIntroThread(st: GameState, v: TutView, at=absNow(st)): void {
  const chat = ensureChat(st);
  const id = 'intro:' + v.id;
  if (chat.threads.some(t => t.id === id)) return;
  const group = v.id === 'd1.group';
  // 첫날 보류한 대화는 초대를 읽은 시점부터 답장 시간을 센다.
  if(group && st.day===0){
    for(const t of chat.threads){
      if(t.status!=='wait'||t.at>=at)continue;
      const shift=at-t.at;
      t.at=at;
      for(const line of t.lines)line.at+=shift;
    }
    if(chat.call?.status==='ring')chat.call.at=Math.max(chat.call.at,at);
  }
  const picked = v.choice?.options.find(o => o.id === v.choice?.picked);
  // 초대 뒤에 따로 온 준희의 답장은 개인 대화에만 보관한다.
  const aside = group ? v.lines.find(l => l.who === 'T20' && l.n === (v.size?.lines ?? 0) - 1) : undefined;
  if (aside) chat.threads.find(t => t.id === 'intro:d1.dm')?.lines.push({ from: aside.who, at, text: aside.text });
  const lines: ChatLine[] = [...v.lines.filter(l => l !== aside), ...(picked ? [{ who: 'manager', text: picked.label }, ...picked.lines] : []), ...v.after]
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
  if (!f || !f.script || st.day !== (weekly(st)?23:3) || f.flags?.['d4.first']) return;
  setFlag(st, 'd4.first', to);
}
/** 업무를 끝낸 뒤 호출: 지역 행사 미팅을 열었다 · 첫 7일에 마친 업무(날 · 업무 · 멤버 · 판정)를 칸에 남김(대본 판만). */
export function tutTask(st: GameState, task: string, members: string[] = [], grade = ''): void {
  const f = fixedOfT(st);
  if (!f?.script) return;
  // 외부 수업과 합동 연습을 마친 날에만 복도 장면을 연다.
  if (weekly(st) && members.includes('T20') && ['lesson_ext','train_team4','train_joint'].includes(task)) {
    if (st.day>=28 && st.day<=31) setFlag(st,'side.train','1');
    if (st.day>=35 && st.day<=38) setFlag(st,'side.bill','1');
  }
  if (task === 'ext_meeting' && !tutFlags(st)['met']) setFlag(st, 'met', String(st.day));
  if (st.day <= 8) for (const id of members.length ? members : ['-']) setFlag(st, `tk.${st.day}.${task}.${id}`, grade || '-');
}

/** 소개 · 프롤로그 장면을 봤음으로 적음(화면이 `keep`으로 직접 다뤄 장면 끝 기록이 없던 것) — 7일째 「인계」 · 「현관」 장면의 조건이 읽음. */
export function tutIntroMark(st: GameState, ids: string[]): void {
  const f = fixedOfT(st);
  if (f?.script) for (const id of ids) {
    if (id.startsWith('d1.pro-') && !tutSeen(st, id)) note(st, RULES, 'TUT/' + id); // 프롤로그는 tutDone을 거치지 않는다
    setFlag(st, `s:${id}`, '1'); markSeen(st, id);
  }
}

/** 공식 글을 올렸다(대본 판 DAY 5만): 사진 · 예약 여부를 칸에 남김. 반응 장면 · 예약 대화가 이 칸과 실제 글을 함께 읽음. */
export function tutPosted(st: GameState, R: Rules, photo: string, time: string, minuteBefore: number): void {
  const f = fixedOfT(st);
  if (!f?.script || st.day !== greetingDay(st)) return;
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
  if (weekly(st)?st.day!==8:st.day < T.joinMarkFrom || st.day > T.joinMarkTo) return null;
  if (junheeAns(st) !== 'front' || tutFlags(st)['junhee.done']) return null;
  return st.hand?.cards.find((c) => c.task === 'train_team4')?.uid === uid ? TS.marks.front ?? null : null;
}

// ── 둘째 날 21:47 LINK(표승재, 옛 저장은 안준희) ─────────────────────────
/** 보낼 줄(조건에 맞는 것만, 해설은 알림 줄로). at = 첫 줄의 시각. */
/** 대본 LINK 시각: 첫 줄이 정한 시각, 말하는 사람이 바뀔 때만 1분씩(독백 · 같은 사람이 잇달아 보낸 줄은 같은 분). */
function paceAt(prev: ChatLine | undefined, who: string, t: number): number {
  if (!prev) return t;
  return who === 'system' || prev.from === 'system' || prev.from === who ? prev.at : prev.at + 1;
}
export function tutLinkLines(st: GameState, R: Rules, id: string, from: string, at: number): ChatLine[] {
  const L = TS.links[id];
  if (!L) return [];
  const out: ChatLine[] = [];
  const v = tokens(st);
  let t = at;
  for (const l of L.lines) {
    if (l.when && !tutCond(st, R, l.when)) continue;
    const text = render(l.text, v) ?? l.text;
    const who = l.note ? 'system' : l.who === 'manager' ? 'manager' : l.who || from;
    t = paceAt(out.at(-1), who, t);
    out.push({ at: t, from: who, text, ...(l.note ? { kind: 'note' as const } : {}) });
  }
  return out;
}
/** 이 LINK를 보내는 시각(그날 몇 시 몇 분, 없으면 null). */
export function tutLinkMinute(id: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(TS.links[id]?.time ?? '');
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}
export const tutLinkReplies = (id: string): { id: string; label: string }[] => (TS.links[id]?.replies ?? []).map((r) => ({ id: r.id, label: r.label }));
/** 답 틀(채팅 틀 만들기용): 보상 칸(관계 · 기술 · 한도 밖)을 그대로 넘김. */
export const tutLinkRewards = (id: string): Record<string, { skill?: string; rel?: RelBy; free?: boolean; noExp?: boolean }> =>
  Object.fromEntries((TS.links[id]?.replies ?? []).map((r) => [r.id, { skill: r.skill, rel: r.rel, free: r.free, noExp: r.noExp }]));
const tLine = (l: TutLine, from: string, at: number): ChatLine => ({ at, from: l.note || !l.who ? 'system' : l.who === 'manager' ? 'manager' : l.who || from, text: l.text, ...(l.note || !l.who ? { kind: 'note' as const } : {}) });

/** 고른 답 뒤에 이어 붙는 줄 + 통화. 새 틀(승재): 고른 글 앞의 줄을 글 앞에 끼우고, 뒤 줄을 붙이고, 통화를 시작한다(분기 칸은 승재 전용 `d2.link`). 옛 틀(준희 — 옛 저장)은 뒤 줄 + 준희 부탁 분기 칸. 답 id가 틀이 아니면(선 긋기) 아무것도 안 함. */
export function tutAfterReply(st: GameState, id: string, t: ChatThread, optId: string, at: number): void {
  const r = TS.links[id]?.replies.find((x) => x.id === optId);
  if (!r) return;
  for (const [k, v] of Object.entries(r.set ?? {})) setFlag(st, k, v);
  if (id === 'd2legacy') {
    setFlag(st, 'junhee.ansday', String(st.day)); // 어느 날 답했나(옛 저장)
    r.after.forEach((l, i) => t.lines.push({ at: at + i, from: l.who === 'manager' ? 'manager' : l.who || t.room, text: l.text }));
    return;
  }
  setFlag(st, `${id}.link`, optId); // 승재 LINK에 한 답(준희 답 칸과 따로)
  const from = t.room;
  let li = -1;
  for (let i = t.lines.length - 1; i >= 0; i--) if (t.lines[i]!.from === 'manager' && t.lines[i]!.text === r.label) { li = i; break; }
  let a = li >= 0 ? t.lines[li]!.at : at;
  if (li >= 0 && r.before?.length) { // 고른 글 앞의 줄: 글을 한 칸씩 뒤로
    const tail = t.lines.splice(li);
    r.before.forEach((l) => t.lines.push(tLine(l, from, a++)));
    tail.forEach((l) => { l.at = a++; t.lines.push(l); });
  } else a = Math.max(a, t.lines.at(-1)?.at ?? a) + 1;
  a = Math.max(a, (t.lines.at(-1)?.at ?? a) + 1);
  r.after.forEach((l) => t.lines.push(tLine(l, from, a++)));
  if (r.call) tutCallStart(st, id, t, r, a);
  else r.post?.forEach((l) => t.lines.push(tLine(l, from, a++)));
}

// ── 대본 전화(DAY 2 21:47): 기존 전화 화면 · 흐름을 그대로 쓴다 ────────────────────
/** 전화 id = `tut:call:<LINK 틀>:<답 id>`. */
const CALL_PRE = 'tut:call:';
export const isTutCall = (script: string): boolean => script.startsWith(CALL_PRE);
const callParts = (script: string): { id: string; opt: string } => { const [id, opt] = script.slice(CALL_PRE.length).split(':'); return { id: id!, opt: opt! }; };
const callReply = (script: string): TutLinkReply | undefined => { const { id, opt } = callParts(script); return TS.links[id]?.replies.find((r) => r.id === opt); };
export const tutCallDef = (script: string): { id: string; face: string; choices: { id: string; label: string }[] } | undefined =>
  isTutCall(script) ? { id: script, face: 'flat', choices: [{ id: 'end', label: CHAT.notes.callEnd! }] } : undefined;
/** 통화 줄을 담은 대화(kind 'call') — 받은 뒤 화면 · 대화 기록이 같이 씀. */
function callThread(st: GameState, c: { id: string; member: string; script: string }, r: TutLinkReply, at: number): ChatThread {
  const lines: ChatLine[] = [{ at, from: 'system', text: CHAT.notes.callIn!, kind: 'note' }];
  r.call!.lines.forEach((l, i) => lines.push({ at: at + 1 + i, from: !l.who ? 'system' : l.who === 'manager' ? 'manager' : l.who, text: l.text }));
  return { id: `${c.id}:talk`, kind: 'call', room: c.member, tpl: c.script, members: [c.member], at, lines, turn: 0, status: 'wait', read: true, chosen: [], vars: {} };
}
function tutCallStart(st: GameState, id: string, t: ChatThread, r: TutLinkReply, at: number): void {
  const ch = ensureChat(st);
  const script = `${CALL_PRE}${id}:${r.id}`;
  const c = { id: `tutcall${st.day}:${t.room}`, member: t.room, script, at: Math.max(absNow(st), at), status: 'ring' as const, urgent: false, thread: null as string | null };
  ch.callDay = st.day; // 첫 거절과 다음 연결은 한 사건 — 오늘 통화 한 번을 이 사건이 씀(다른 전화는 하루 한 통 제한 그대로)
  if (r.call!.mode === 'in') {
    if (r.call!.ring) t.lines.push({ at: at, from: 'system', text: r.call!.ring, kind: 'note' });
    ch.call = c; // 울림 — 받기
    return;
  }
  const th = callThread(st, c, r, c.at);
  ch.threads.push(th);
  ch.call = { ...c, status: 'live', thread: th.id }; // 매니저가 걸어 바로 연결(상대는 이미 받을 준비)
}
/** 받기(승재가 걸어 온 전화). */
export function tutCallAnswer(st: GameState): boolean {
  const ch = ensureChat(st);
  const c = ch.call;
  const r = c && callReply(c.script);
  if (!c || !r || (c.status !== 'ring' && c.status !== 'later')) return false;
  const th = callThread(st, c, r, Math.max(absNow(st), c.at));
  ch.threads.push(th);
  c.status = 'live';
  c.thread = th.id;
  return true;
}
function appendPost(st: GameState, c: { member: string; script: string; thread?: string | null }): void {
  const r = callReply(c.script);
  const { id } = callParts(c.script);
  const t = ensureChat(st).threads.find((x) => x.id === (id === 'd2' ? LINK_NEW : `tut:${id}`));
  if (!r || !t) return;
  const call = ensureChat(st).threads.find((x) => x.id === c.thread); // 통화 줄보다 뒤에 오게(방 화면은 시각 순으로 합쳐 보임)
  let a = Math.max(absNow(st), t.lines.at(-1)?.at ?? 0, call?.lines.at(-1)?.at ?? 0) + 1;
  if(call?.chosen.includes('cover')){
    for(const text of ['매니저님','내일 몇 시냐고 자꾸 물어보는데','한 명은 진짜 올 것 같아요'])t.lines.push({at:a++,from:c.member,text});
    return;
  }
  r.post?.forEach((l) => t.lines.push(tLine(l, c.member, a++)));
}
/** 통화 종료(「통화 종료」 한 가지). 끝난 통화 뒤의 줄(대화 · 독백)이 LINK 방에 붙는다. */
// Only new redial scripts pause here. Older saves retain their original lines.
export function redialOptions(st:GameState){
  const c=st.chat?.call;
  if(c?.status!=='live'||c.script!=='tut:call:d2:redial'||c.cursor!==3)return [];
  const t=st.chat?.threads.find(x=>x.id===c.thread);
  if(!t||t.chosen.length||t.lines[5]?.text!=='“차는 집 앞으로 보낼게.”')return [];
  return [{id:'ride',label:'차는 집 앞으로 보낼게.'},{id:'cover',label:'옆에 친구들도 같이 갈래?'}];
}
export function redialPick(st:GameState,id:string){
  const option=redialOptions(st).find(o=>o.id===id);
  if(!option)return false;
  const c=st.chat!.call!,t=st.chat!.threads.find(x=>x.id===c.thread)!;
  if(id==='cover'){
    t.lines[5]!.text='“'+option.label+'”';
    t.lines[6]!.text='“아뇨. 얘들은… 야, 너는 왜 가.”';
  }
  t.chosen.push(id);
  note(st,RULES,'LINK/d2-first',id,'통화');
  c.cursor=4;
  return true;
}
export function tutCallEnd(st: GameState): boolean {
  const ch = ensureChat(st);
  const c = ch.call;
  if (!c || c.status !== 'live' || !isTutCall(c.script)) return false;
  const th = ch.threads.find((x) => x.id === c.thread);
  if (th) {
    th.lines.push({ at: (th.lines.at(-1)?.at ?? absNow(st)) + 1, from: 'system', text: CHAT.notes.callEnd!, kind: 'note' });
    th.chosen.push('end'); th.turn = -1; th.status = 'done';
  }
  c.status = 'done';
  appendPost(st, c);
  return true;
}
/** 날이 넘어갈 때까지 끝내지 못한 대본 전화: 부재중 없이 그대로 마무리하고 뒷줄은 붙임. */
export function tutCallClose(st: GameState): void {
  const c = st.chat?.call;
  if (!c || !isTutCall(c.script)) return;
  if (c.status === 'live') { tutCallEnd(st); return; }
  if (c.status === 'ring' || c.status === 'later') { c.status = 'done'; appendPost(st, c); }
}

/** 소개 2장 카드 첫인사(대본 표). 인사 질문 A · B에 따라 승재만 다름. 분기 칸이 없으면 B(휴대폰으로 찍은 쪽, 표의 기본). */
export function tutCardGreet(st: GameState, id: string): string | null {
  const c = TS.cards[id];
  return c ? c[tutFlags(st)['d1.greet'] === 'A' ? 'A' : 'B'] ?? null : null;
}

// 공식 검수 요청과 별개인 첫 팀 소개. 선택 기록과 실제 게시 시점은 분리한다.
function markIntro(s:GameState, action:string, beat:string){
 const ev='STORY/first-post';
 // 초안을 번갈아 열어 같은 답을 다시 눌러도 선택 보상은 한 번만 준다.
 if(!has(s,{ev,beat,ans:action}))note(s,RULES,ev,action,beat);
}
export function editIntro(s:GameState, action:'profile'|'team'|'ask'|'name'|'group'|'keep'){
 const w=s.firstWeek08;
 if(!w||s.day<(weekly(s)?32:2)||firstWeekend(s)||w.decision==='posted')return;
 if(action==='keep'){
  if(s.day>=4&&w.draft){w.decision='keep';markIntro(s,action,'올리기');note(s,RULES,'STORY/first-post');}
  return;
 }
 if(action==='profile'||action==='team'){
  if((action==='team'&&!w.video)||action===w.draft)return;
  w.draft=action;
  markIntro(s,action,'자료');note(s,RULES,'STORY/first-post');
  delete w.review;
  delete w.decision;
  return;
 }
 if(!w.draft||s.day<3)return;
 const key='intro:check:'+w.draft;
 if(action==='ask'&&!w.review){
  w.review='requested';
  introLog(s,key,'group',[['manager',`${s.group.name} 첫 인사 · ${materialLabel(s)} 확인 부탁해.`],['T01','제 건 이대로요'],['T02','네 저는 괜찮아요. 애들 것도 같이 볼게요'],['T20','헐 이걸로 해요 저 이거요!!']]);
  introLog(s,key+':name','T03',[['T03','매니저님 저 이름이 하나 더 있는데요'],['manager','어디? 남도하 맞는데?'],['T03','네. 그 밑에도 저라서요'],['manager','임재하?'],['T03','네'],['manager','그건 네가 맡았던 역할이잖아'],['T03','알아요'],['T03','근데 아까부터 다들 밑에 것만 읽으셔서…']]);
 }else if((action==='group'||action==='name')&&w.review==='requested'){
  w.review=action==='group'?'team':'name';
  markIntro(s,action,'답');
  introLog(s,key+':approved','T03',[['manager',action==='group'?'그럼 이번엔 이름만 쓰자.':'첫 줄을 네가 써 볼래?'],['T03',action==='group'?'네. 그럼 남도하만 남는 거죠?':introCopy(s).split('\n')[0]!]]);
 }
}
function introLog(s:GameState,id:string,room:string,rows:[string,string][]){
 const chat=ensureChat(s),at=absNow(s),group=room==='group';
 if(chat.threads.some(t=>t.id===id))return;
 chat.threads.push({id,tpl:id,room,kind:group?'group':room==='ceo'?'outsider':'member',members:group?s.members.map(m=>m.id):room==='ceo'?[]:[room],at,
   lines:rows.map(([from,text])=>({from,text,at})),turn:-1,status:'done',chosen:[],vars:{},read:true});
}
