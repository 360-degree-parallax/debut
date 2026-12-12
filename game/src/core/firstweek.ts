// 첫 7일 대화형 튜토리얼(DEC-100 · Codex 대본). 화면 · 브라우저 API · 난수 · 효과 없음 — 상태를 읽어 「어느 장면 · 어느 분기」만 고른다.
// 글 = data/firstweek.json. 화면 = ui/FirstWeek.tsx. 본 장면은 opening.fw.seen에 키로 남김(선택 칸, 판 번호 그대로 6).
// 날(day)이 정확히 맞을 때만 뜬다 → 빠른 진행 · 이어하기로 지난 날을 건너뛰어도 지난 장면이 연달아 뜨지 않음.
// 버튼은 기존 화면으로 이동만(자원 · 슬롯 · 제안을 건드리지 않음). 누를 때 조건을 다시 확인하고 막혔으면 탭 기본 목록으로.
import fwJson from '../../data/firstweek.json';
import tutorialJson from '../../data/tutorial.json';
import { handActive, rerollsLeft } from './hand';
import { arrived, chatOpen, liveCall, ringing, waitingCount } from './chat';
import type { Rules } from './config';
import { castStage, featureOpen, isFixed4, teamSize } from './opening';
import { feedBadge, feedOpen } from './feed';
import { offer4Card } from './fixed-offer';
import { fixedOfT } from './tutscene';
import type { GameState, HandCard } from './model';
import { approachOpen, taskDef } from './tasks';

export type FwGo = 'close' | 'today' | 'offer' | 'approach' | 'chat' | 'group' | 'news' | 'casting' | 'report';
export type FwPhase = 'intake' | 'confirmed' | 'open' | 'close';
/** mood = 이 줄의 표정(선택, 큰 그림 상반신이 바뀜). 값은 data/expression-alias.json 공통 이름표 · moodMap 키. 숨김 값으로 고르지 않음. */
export interface FwLine { who: string; text: string; when?: string; mood?: string }
export interface FwAction { label: string; go: FwGo; when?: string }
export interface FwVariant { id: string; phase?: FwPhase; when?: string; lines: FwLine[]; actions: FwAction[] }
export interface FwScene { id: string; day: number; variants: FwVariant[] }
interface FwData { roles: Record<string, string>; ui: { next: string; skip: string; head: string; vn: { log: string; auto: string; skip: string; close: string; me: string; logHead: string; menu: string; save: string; memo: string; chapterDay: string; chapterIntro: string } }; scenes: FwScene[] }
export const FW = fwJson as unknown as FwData;

const SHOOT_TASK = 'field_shoot';
const JOINT_TASKS = ['train_joint', 'train_team4']; // 합동 연습(둘 · 새 저장 첫 이틀은 네 명, DEC-117)

/** 오늘 칸에 아직 안 놓은 손패 카드(DayHand와 같은 기준). */
function freeCards(s: GameState): HandCard[] {
  const h = s.hand;
  if (!h) return [];
  const used = new Set([h.slots.am, h.slots.pm].flatMap((p) => (p?.type === 'card' ? [p.card] : [])));
  return h.cards.filter((c) => !used.has(c.uid));
}
const shootCard = (s: GameState) => freeCards(s).find((c) => c.task === SHOOT_TASK && c.expires >= s.day);
const jointCard = (s: GameState, R: Rules) => {
  if (!featureOpen(s, 'approach', R)) return undefined;
  return freeCards(s).find((c) => {
    const t = JOINT_TASKS.includes(c.task) ? taskDef(c.task) : undefined;
    return !!t && c.expires >= s.day && t.approaches.some((a) => approachOpen(s, a, R));
  });
};
/** 마감이 오늘 · 내일인 기회(섭외 · 촬영 · 행사) 카드. */
const deadlineCard = (s: GameState) => freeCards(s).find((c) => c.kind === 'chance' && c.expires >= s.day && c.expires <= s.day + 1);
const vacancy = (s: GameState, R: Rules) => castStage(s, R) && s.members.length < teamSize(s, R);

/** 답을 기다리는 연락이 이미 도착한 방(없으면 null). 단톡 잡담 · 전화는 뺌(chat.waitingCount와 같은 기준). */
export function waitingRoom(s: GameState): string | null {
  const t = (s.chat?.threads ?? []).find((x) => x.status === 'wait' && x.kind !== 'group' && x.kind !== 'call' && arrived(s, x));
  return t?.room ?? null;
}
const groupRoom = (s: GameState): string | null =>
  (s.chat?.threads.some((t) => t.room === 'group') || s.inbox.some((m) => m.channel === 'group')) ? 'group' : null;

/** 지금 맞는 조건 이름. 읽기만 한다. */
export function fwConds(s: GameState, R: Rules): Set<string> {
  const c = new Set<string>();
  if (shootCard(s)) c.add('shoot');
  if (jointCard(s, R)) c.add('joint');
  if (featureOpen(s, 'reroll', R) && rerollsLeft(s, R) > 0 && !!s.hand?.cards.some((x) => x.kind !== 'urgent')) c.add('reroll');
  if (chatOpen(s, R)) c.add('chat');
  if (feedOpen(s, R)) c.add('feed');
  if (isFixed4(s)) c.add('fixed4'); // 새 저장: 캐스팅 대신 선배 방문 + 첫 섭외 제안(DEC-117)
  if (vacancy(s, R)) c.add('vacancy');
  else if (deadlineCard(s)) c.add('deadline'); // 빈자리가 없을 때만(정원 유지 + 마감 임박 제안)
  return c;
}
const holds = (when: string | undefined, c: Set<string>) => !when || (when.startsWith('!') ? !c.has(when.slice(1)) : c.has(when));

export const fwSeen = (s: GameState, key: string): boolean => !!s.opening?.fw?.seen.includes(key);
/** 장면 확인 상태 저장(마지막 버튼 · 닫기 · 건너뛰기). 이미 있으면 그대로. */
export function fwMark(s: GameState, key: string): void {
  const o = s.opening;
  if (!o) return;
  const fw = (o.fw ??= { seen: [] });
  if (!fw.seen.includes(key)) fw.seen.push(key);
}

export interface FwView {
  scene: string;
  variant: string;
  phase: FwPhase | null;
  /** opening.fw.seen에 남기는 키: 장면 id(단계가 있으면 id.단계) */
  key: string;
  lines: { who: string; role: string; text: string; mood?: string }[];
  actions: { label: string; go: FwGo; n: number }[];
  /** 7일째 보고서 앞 대화 — 창으로 띄움(보고서보다 먼저) */
  modal: boolean;
}

/** 지금 보일 장면 단계(없으면 null). */
function phaseNow(s: GameState, scene: FwScene): FwPhase | null | 'none' {
  const o = s.opening!;
  if (scene.id === 'day1-intake') return o.stage === 'select' ? 'intake' : s.day === 0 ? 'confirmed' : 'none';
  if (scene.id === 'day7-report') {
    const r = o.weekReport;
    if (!r || r.day !== s.day) return 'none';
    return r.closed ? 'close' : 'open';
  }
  return null;
}

/** 급한 사건 · 전화가 진행 중이면 대화를 띄우지 않음(기존 우선순위). */
const busy = (s: GameState): boolean => s.incidents.some((i) => i.status === 'open' && i.blocking) || !!ringing(s) || !!liveCall(s);

/**
 * 지금 보일 장면 하나(없으면 null). 순수 함수 — 난수 · 효과 · 쓰기 없음.
 * 조건: 창업 판 · 안내 건너뛰기 아님 · 오늘 날짜의 장면 · 아직 안 봄 · 아침 계획 단계(셀렉 · 보고 단계 제외) · 오늘 손패를 받은 뒤.
 */
export function fwPick(s: GameState, R: Rules): FwView | null {
  const o = s.opening;
  if (!o || o.skipTips) return null;
  if (o.stage !== 'select' && o.stage !== 'play') return null;
  const scene = FW.scenes.find((x) => (o.stage === 'select' ? x.day === 0 : x.day === s.day));
  if (!scene) return null;
  // 새 저장(DEC-114): 첫 이틀은 fixed4 튜토리얼 화면이 맡음 → 옛 DAY 1~3 대화는 안 뜸. 보고서 앞 필수 창(modal)도 없음
  if (isFixed4(s) && (fixedOfT(s)?.script || !tutorialJson.fwScenes.includes(scene.id))) return null; // 대본(script) 저장은 core/tutscene.ts 장면이 맡음
  const phase = phaseNow(s, scene);
  if (phase === 'none') return null;
  const modal = scene.id === 'day7-report' && phase === 'open';
  if (modal && isFixed4(s)) return null;
  if (o.stage === 'play' && !modal) {
    if (s.phase !== 'morning' && s.phase !== 'queue') return null;
    if (busy(s)) return null;
    if (s.day > 0 && handActive(s, R) && s.hand?.day !== s.day) return null; // 오늘 손패가 아직 안 나옴(분기를 못 고름)
  }
  const key = phase ? `${scene.id}.${phase}` : scene.id;
  if (fwSeen(s, key)) return null;
  const conds = fwConds(s, R);
  const v = scene.variants.find((x) => (x.phase ?? null) === phase && holds(x.when, conds));
  if (!v) return null;
  const lines = v.lines.filter((l) => holds(l.when, conds)).map((l) => ({ who: l.who, role: FW.roles[l.who] ?? l.who, text: l.text, ...(l.mood ? { mood: l.mood } : {}) }));
  const acts = v.actions.filter((a) => holds(a.when, conds)).map((a) => ({ label: a.label, go: a.go, n: badge(s, a.go) }));
  if (!acts.length) acts.push({ label: '오늘 일정 열기', go: 'today', n: 0 });
  return { scene: scene.id, variant: v.id, phase, key, lines, actions: acts, modal };
}

/** 버튼 옆 숫자: 실제로 있는 것만(없으면 0 = 안 보임). */
function badge(s: GameState, go: FwGo): number {
  if (go === 'chat') return waitingCount(s);
  if (go === 'news') return feedBadge(s);
  return 0;
}

export interface FwTarget { tab: 'today' | 'chat' | 'news'; room: string | null; focus: 'offer' | 'approach' | 'casting' | null }
/** 버튼을 누른 때 조건을 다시 확인한 이동 목적지. 막혔으면 그 탭의 기본 목록(오늘 · 채팅 방 목록 · 소식). 읽기만. */
export function fwResolve(s: GameState, R: Rules, go: FwGo): FwTarget {
  const today = (focus: FwTarget['focus'] = null): FwTarget => ({ tab: 'today', room: null, focus });
  switch (go) {
    case 'offer': return today(shootCard(s) || deadlineCard(s) || offer4Card(s) ? 'offer' : null);
    case 'approach': return today(jointCard(s, R) ? 'approach' : null);
    case 'casting': return today(vacancy(s, R) ? 'casting' : null);
    case 'chat': return chatOpen(s, R) ? { tab: 'chat', room: waitingRoom(s), focus: null } : today();
    case 'group': return chatOpen(s, R) ? { tab: 'chat', room: groupRoom(s), focus: null } : today();
    case 'news': return feedOpen(s, R) ? { tab: 'news', room: null, focus: null } : today();
    default: return today();
  }
}
