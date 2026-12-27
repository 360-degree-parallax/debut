import { isDebuted } from './notebook';
import {shortIntro} from './tutorial-b';
// 첫 이틀 튜토리얼(고정 4인, DEC-114 · 07-ideation/first-two-days-tutorial-flow.md (지움 — git 기록)). 화면 · 브라우저 API 없음.
// 새 저장(opening.flow 'fixed4')만. 상태 = opening.t4(소개 · 카드 보장 날 · 첫 결과 · 둘째 날 결과 · LINK) — 각각 따로 저장해 불러와도 다시 만들지 않음.
// 글 = data/tutorial.json(문서 원고 그대로, 없는 글은 「(자리글)」) · 담당 4명 · 소개 줄 = data/first-cast.json · 첫인사 = data/opening.json select.teamCard.
// 일정 · 방식 · 판정은 기존 엔진 그대로(손패 · 업무 큐 · 판정) — 여기는 기록 · 연락 · 보여 줄 것만 정한다. 숨김 값은 내보내지 않음.
import firstCast from '../../data/first-cast.json';
import tutorialJson from '../../data/tutorial.json';
import { absNow, ensureChat, liveCall, ringing, type Tpl } from './chat';
import { RULES, type Rules } from './config';
import { faceSpec, type FaceSpec } from './face';
import { hasBlocking } from './incidents';
import type { ChatThread } from './chat-model';
import type { FixedState, GameState, Grade, JointRecord } from './model';
import { OPENING_TEXT, featureOpen, isFixed4, jointLine, unlockDay } from './opening';
import { week1Day } from './weekly-prologue';
import { NAMING_TEXT, cleanName, ensureNaming, nameGroup } from './naming';
import { render } from '../text/josa';
import { recShown, scenesOn, tutAfterReply, tutCardGreet, tutIntroMark, tutLinkLines, tutLinkMinute, tutLinkRewards, tutLinkReplies, tutMarkNamed, tutPick } from './tutscene';

export const TUT = tutorialJson;
const ROLE = { ceo: '대표', trainer: '트레이너', member: '멤버' } as const;
export const JOINT = 'train_joint';
export const TEAM4 = 'train_team4'; // 첫 이틀 네 명 합동 연습(DEC-117)
/** 둘째 날 21:47 LINK(표승재). 예전 둘째 날 LINK(안준희)는 옛 저장의 방 보존용 id. */
export const LINK_THREAD = 'tut:link2'; // tutscene.ts LINK_NEW와 같은 값(순환 import라 값을 서로 읽지 않고 같은 글자를 씀)
export const LEGACY_LINK = 'tut:link1';

/** 새 저장의 튜토리얼 기록(없으면 null). */
export const fixedOf = (st: GameState): FixedState | null => (isFixed4(st) ? st.opening?.t4 ?? null : null);

// ── 소개(첫 출근 · 단체 인사) ─────────────────────────
type Line = { who: string; role: string; text: string };
export interface FixedIntroView {
  /** door 첫 출근 → greet 단체 인사 → name 그룹 이름 입력 → named 이름 카드(DEC-117) */
  step: 'door' | 'greet' | 'name' | 'named';
  narration: string;
  lines: Line[];
  members: { id: string; name: string; position: string | null; face: FaceSpec; greet: string }[];
  open: string;
  skip: string;
  /** Codex 대본으로 시작한 새 저장(소개 장면은 화면이 tutscene에서 읽음) */
  script: boolean;
  /** step 'name' · 'named'일 때만(이름 칸 글 · 카드) */
  name?: { placeholder: string; confirm: string; maxLen: number; title: string; text: string };
}
// 불러오는 순서가 돌아 opening이 아직 안 읽혔을 수 있어 쓸 때 읽음
const teamCard = () => (OPENING_TEXT.select as unknown as { teamCard: { lead: string[]; greet: Record<string, string[]> } }).teamCard;

/** 소개 화면이 열려야 하나(새 저장 · 연습생기 · 아직 안 마침). 아니면 null. */
export function fixedIntroView(st: GameState, R: Rules = RULES): FixedIntroView | null {
  const f = fixedOf(st);
  if (!f || f.intro === 'done' || st.opening?.stage !== 'play') return null;
  const A = firstCast.assignment;
  const fill = (t: string, name: string) => render(t, { 이름: name, 회사: st.company.name }) ?? t.replace(/\{[^}]*\}/g, '');
  if (f.intro === 'door') {
    return {
      step: 'door', script: !!f.script, narration: TUT.door.narration,
      lines: A.intro.map((text) => ({ who: 'ceo', role: ROLE.ceo, text })),
      members: [], open: A.action, skip: TUT.door.skip,
    };
  }
  if (f.intro === 'name') {
    const named = !!st.naming?.group;
    return {
      step: named ? 'named' : 'name', script: !!f.script, narration: TUT.name.narration, lines: [], members: [], open: TUT.greet.open, skip: '',
      name: {
        placeholder: TUT.name.placeholder, confirm: TUT.name.confirm, maxLen: R.naming.maxLen, title: TUT.name.title,
        text: render(NAMING_TEXT.group.brief, { 그룹: st.group.name }) ?? '',
      },
    };
  }
  return {
    step: 'greet', script: !!f.script, narration: teamCard().lead[0] ?? '',
    lines: [],
    members: st.members.map((m) => ({
      id: m.id, name: m.name, position: m.position ?? null, face: faceSpec(m.id),
      greet: (f.script ? tutCardGreet(st, m.id) : null) ?? fill((teamCard().greet[m.id] ?? teamCard().greet['default']!)[0]!, m.name),
    })),
    open: shortIntro(st) ? '첫 일정 잡기' : st.naming?.group ? TUT.greet.open : TUT.greet.nameGroup, skip: TUT.door.skip,
  };
}

/** 첫 출근 → 단체 인사. 이미 넘어갔으면 아무것도 안 함. */
export function introNext(st: GameState): boolean {
  const f = fixedOf(st);
  if (!f || f.intro !== 'door') return false;
  f.intro = 'greet';
  tutIntroMark(st, ['d1.door', 'd1.call', 'd1.call-b']); // 문 앞 · 연습실 전화 · 번호를 봤음(7일째 대관 · 현관 장면이 읽음)
  return true;
}
/**
 * 소개 버튼 · 「안내 건너뛰기」: 단체 인사 다음은 그룹 이름 짓기(DEC-117) — 건너뛰기여도 이름은 지어야 함(칸 하나).
 * 이름이 아직 없으면 'name' 단계로, 이미 지었으면(이름 카드에서 누름) 오늘 일정으로. 자원 · 일정 · 상태는 안 바뀜 — 기록만.
 */
export function introDone(st: GameState, skip: boolean): boolean {
  const f = fixedOf(st);
  if (!f || f.intro === 'done') return false;
  if (shortIntro(st) && !skip) {
    if(f.intro!=='greet')return false;
    tutIntroMark(st,['d1.meet']);
    f.intro='done';
    return true;
  }
  if (skip) f.skipped = true;
  else if (!f.skipped) tutIntroMark(st, [st.naming?.group ? 'd1.greet' : 'd1.meet']);
  f.intro = st.naming?.group ? 'done' : 'name';
  return true;
}

/** 그룹 이름 짓기(새 저장 DAY 1, 'name' 단계). 잘못된 이름이면 오류 글, 되면 null. 단톡 투표 없이 이름 칸(st.group.name)에 바로 들어가 글 칸 {그룹}이 씀. */
export function nameGroupFixed(st: GameState, raw: string, R: Rules): string | null {
  const f = fixedOf(st);
  if (!f || f.intro !== 'name' && !week1Day(st) || st.naming?.group) return NAMING_TEXT.errors.empty;
  const err = nameGroup(st, raw, R);
  if (err) return err;
  if(shortIntro(st)||week1Day(st))tutIntroMark(st,['d1.name']);
  const text = render(NAMING_TEXT.group.brief, { 그룹: st.group.name }) ?? '';
  st.results.push({ id: 't4:name', day: st.day, minute: st.minute, title: TUT.name.title, approach: null, text, roll: null, changes: [], relationNotes: [] });
  return null;
}

// ── 팬덤 이름(DEC-117, 내부 day 4 = DAY 5부터) ────────────────
/** 팬덤 이름을 지을 수 있나: 새 저장 · 소개를 마침 · 데뷔한 뒤 · 아직 안 지음(DEC-218: 데뷔 뒤 첫 PULSE의 팬 글에서). 안 지어도 됨. */
export function fandomNameDue(st: GameState, R: Rules): boolean {
  const f = fixedOf(st);
  return !!f && f.intro === 'done' && st.day >= R.opening.fixed4.fandomNameDay && isDebuted(st) && !st.naming?.fandomName;
}
/** 팬덤 이름 정하기(한 번만). 잘못된 이름이면 오류 글, 되면 null. 이미 지었으면 그대로(두 번째는 무시). */
export function nameFandom(st: GameState, raw: string, R: Rules): string | null {
  if (!fixedOf(st)) return NAMING_TEXT.errors.empty;
  if (st.naming?.fandomName) return null;
  const c = cleanName(raw, R);
  if (!c.ok) return c.error;
  ensureNaming(st).fandomName = c.name;
  return null;
}

// ── 오늘 일정 안내 · 결과 기록 ─────────────────────────
export interface FixedHint { lines: Line[]; hint: string | null }
/** 오늘 탭 첫 이틀 안내(아침 계획 단계). 건너뛴 판은 줄 없이 짧은 도움말만, 그 밖의 날 · 옛 저장은 null. */
export function fixedMorning(st: GameState, R: Rules): FixedHint | null {
  if(st.firstWeek08?.free)return null;
  const f = fixedOf(st);
  if (!f || f.intro !== 'done' || (st.phase !== 'morning' && st.phase !== 'queue')) return null;
  const days = R.opening.fixed4.cardDays;
  const idx = days.indexOf(st.day);
  if (idx < 0) return null;
  const empty = !st.hand || (!st.hand.slots.am && !st.hand.slots.pm);
  if (idx === 0) {
    return {
      lines: f.skipped ? [] : [{ who: 'narr', role: '', text: TUT.schedule.narration }, { who: 'trainer', role: ROLE.trainer, text: TUT.schedule.trainer }],
      hint: empty ? TUT.schedule.hint : null,
    };
  }
  if (f.skipped) return null;
  return { lines: TUT.day2.lines.map((text) => ({ who: 'trainer', role: ROLE.trainer, text })), hint: null };
}

/** 합동 연습 결과를 한 번만 적음: 첫 기록(= DAY 7 비교 기준) · 방식을 고른 둘째 날 기록 · 가장 최근. 같은 결과(event)를 다시 넘겨도 변화 없음. */
export function recordJoint(st: GameState, R: Rules, task: string, approach: string | null, grade: Grade, event: string): void {
  const f = fixedOf(st);
  if (!f || (task !== JOINT && task !== TEAM4) || f.recent?.event === event || f.first?.event === event) return;
  const rec: JointRecord = { day: st.day, grade, approach, event };
  if (!f.first) f.first = rec;
  if (st.day === R.opening.fixed4.cardDays[1] && !f.second) f.second = rec;
  f.recent = rec;
}

export interface FixedRecord { head: string; lines: string[] }
/** 「오늘 기록」: 오늘 쓴 합동 연습의 결과 한 줄(밤 화면). 기록에 맞는 줄만 — 결과가 없으면 null(새 사건 · 성공을 만들어 붙이지 않음). */
export function fixedRecord(st: GameState): FixedRecord | null {
  const f = fixedOf(st);
  if (!f || (st.phase !== 'night' && st.phase !== 'running') || recShown(st)) return null; // 대본 장면이 그 줄을 이미 보여 줬으면 접음(겹침 방지)
  const rec = f.second?.day === st.day ? f.second : f.first?.day === st.day ? f.first : null;
  if (!rec) return null;
  return { head: TUT.record.head, lines: [jointLine(rec, rec === f.first && rec !== f.second)] };
}

// ── 첫 LINK(안준희) ──────────────────────────────────
const linkFrom = (R: Rules) => R.opening.fixed4.linkFrom;
const busy = (st: GameState): boolean => hasBlocking(st) || !!ringing(st) || !!liveCall(st);

/** 둘째 날 저녁(밤 단계)이고 긴급 사건 · 전화가 없고 아직 안 보냈나. 긴급한 것이 먼저. */
export function linkDue(st: GameState, R: Rules): boolean {
  const f = fixedOf(st);
  return !!f && f.link === 'none' && st.phase === 'night' && st.day === unlockDay(st, 'link', R) && st.members.some((m) => m.id === linkFrom(R)) && !busy(st) && !(scenesOn(st) && tutPick(st, R, 'night')); // 밤에 볼 대본 장면(합동 연습 · 도하 · 준희)을 다 본 뒤에
}

/** 실제 안준희 방에 메시지를 한 번 넣음(같은 id가 있으면 다시 안 넣음). */
export function sendLink(st: GameState, R: Rules): ChatThread | null {
  const f = fixedOf(st);
  if (!f || f.link !== 'none') return null;
  const ch = ensureChat(st);
  const from = linkFrom(R);
  const have = ch.threads.find((t) => t.id === LINK_THREAD);
  if (have) { f.link = 'sent'; f.linkDay ??= st.day; return null; }
  const min = tutLinkMinute('d2');
  const at = min === null ? absNow(st) : st.day * 1440 + min; // 21:47(밤 단계 안에서는 같은 날 대화가 모두 도착한 것으로 봄)
  const t: ChatThread = {
    id: LINK_THREAD, kind: 'member', room: from, tpl: LINK_THREAD, members: [from], at,
    lines: tutLinkLines(st, R, 'd2', from, at),
    turn: 0, status: 'wait', read: false, chosen: [], vars: {},
  };
  ch.threads.push(t);
  f.link = 'sent';
  f.linkDay = st.day;
  return t;
}

/**
 * DEC-214: 자유 편성으로 넘어온 새 판의 첫 주 화요일 밤에 승재 첫 연락(links.d2)을 한 번 보냄. 글 · 답 · 효과 · 시각(21:47)은 그대로.
 * 이미 방에 있으면(옛 판 · 다른 경로) 다시 보내지 않음. 화요일 밤을 그냥 넘겼으면 첫 주 안 다음 밤에 보냄.
 */
export function weekLinkDue(st: GameState): boolean {
  const f = fixedOf(st);
  if (!f || !st.firstWeek08?.free || (f.link !== 'none' && f.link !== 'later')) return false;
  return st.day >= 1 && st.day < 7 && st.phase === 'night' && !busy(st) && !st.chat?.threads.some((t) => t.id === LINK_THREAD);
}
export function sendWeekLink(st: GameState, R: Rules): boolean {
  const f = fixedOf(st);
  if (!f || !weekLinkDue(st)) return false;
  f.link = 'none';
  return !!sendLink(st, R);
}

/** 때가 되면 보냄(여러 곳에서 불러도 한 번). 돌려주는 값 = 이번에 넣었나. */
export function syncFixed(st: GameState, R: Rules): boolean {
  return linkDue(st, R) && !!sendLink(st, R);
}

export interface LinkPrompt { room: string; name: string; preview: string; open: string; later: string }
/** 보낸 날 저녁에 아직 열지도 미루지도 않았고 급한 일이 없을 때만 보이는 안내. */
export function linkPrompt(st: GameState): LinkPrompt | null {
  const f = fixedOf(st);
  if (!f || f.link !== 'sent' || f.linkDay !== st.day || st.phase !== 'night' || busy(st)) return null;
  const t = st.chat?.threads.find((x) => x.id === LINK_THREAD);
  if (!t || t.status !== 'wait') return null;
  const m = st.members.find((x) => x.id === t.room);
  return { room: t.room, name: m?.name ?? '', preview: t.lines[0]?.text ?? '', open: TUT.link.open, later: TUT.link.later };
}

/** [열기]: 조건을 다시 확인하고 방 id를 돌려줌. 막혔으면(없음 · 만료) null → 화면은 LINK 탭 기본 화면으로. */
export function openLink(st: GameState, R: Rules): string | null {
  const f = fixedOf(st);
  if (!f || (f.link !== 'sent' && f.link !== 'opened' && f.link !== 'later')) return null;
  const t = st.chat?.threads.find((x) => x.id === LINK_THREAD);
  if (!t || !featureOpen(st, 'link', R)) return null;
  if (f.link === 'sent') f.link = 'opened';
  return t.room;
}
/** [나중에]: 메시지는 방에 그대로(안 읽음 표시) — 날짜 넘기기를 막지 않음. */
export function laterLink(st: GameState): boolean {
  const f = fixedOf(st);
  if (!f || f.link !== 'sent') return false;
  f.link = 'later';
  return true;
}

/** chat.ts tplOf: tpl이 'tut:'로 시작하는 대화의 틀 — 답은 문서 원고 두 가지(+ 엔진이 늘 붙이는 선 긋기). 시간 · 카드를 확정했다고 말하지 않음(say 없음). */
export function tutTpl(t: ChatThread): Tpl | undefined {
  if (t.tpl === LINK_THREAD) { // 21:47 표승재 LINK: 답 셋 · 보상(관계 · 기술 · 한도 밖)은 대본 효과표 그대로(tutorial-scenes.json links.d2). 다른 효과는 없음
    const rw = tutLinkRewards('d2');
    return {
      id: t.tpl, trig: 'slot', topic: 'tutorial', open: t.lines[0]?.text ?? '',
      turns: [{ replies: tutLinkReplies('d2').map((r) => ({ id: r.id, label: r.label, eff: {}, ...rw[r.id] })) }],
    };
  }
  if (t.tpl !== LEGACY_LINK) return undefined; // 옛 저장: 안준희 LINK(예전 글 · 효과 그대로)
  return {
    id: t.tpl, trig: 'slot', topic: 'tutorial', open: t.lines[0]?.text ?? TUT.link.lines[0] ?? '',
    turns: [{ replies: tutLinkReplies('d2legacy').map((r) => ({ id: r.id, label: r.label, eff: { r: 1 } })) }],
  };
}

/** 둘째 날 LINK 방에서 답을 고른 직후(chat.replyChat이 부름): 새(승재)는 이어지는 줄 · 전화, 옛 저장(준희)은 이어지는 줄 + 부탁 답 칸. */
export function afterLinkReply(st: GameState, t: ChatThread, optId: string, at: number): void {
  if (t.tpl === LINK_THREAD) tutAfterReply(st, 'd2', t, optId, at);
  else if (t.tpl === LEGACY_LINK) tutAfterReply(st, 'd2legacy', t, optId, at);
}
/** 소개 2장 전화 장면의 이름 칸: 매니저 이름 저장(1~12자, 공백 정리). 잘못된 이름이면 오류 글. */
export function nameManager(st: GameState, raw: string, R: Rules): string | null {
  const f = fixedOf(st);
  if (!f) return NAMING_TEXT.errors.empty;
  const c = cleanName(raw, R);
  if (!c.ok) return c.error;
  st.manager.name = c.name.slice(0, 12);
  tutMarkNamed(st);
  return null;
}
export { scenesOn };
