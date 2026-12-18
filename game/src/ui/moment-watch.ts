// 큰 순간 감시: 상태가 바뀔 때 연출(fx) · 진동을 정한다. 소리는 sfx-watch가 따로 내므로 여기서 다시 내지 않고,
// 진동은 같은 우선순위(sfxForChange)를 따라 고른다. 화면에 보이는 값만 읽는다 — 숨김 값(기질 · 화법 · 포텐 · 콤비 · 크랙 · 충성 · 성공 확률 · 대표 신임 · 대표 성향)은 스냅샷에 넣지 않음.
// 우선순위: S 카드(데뷔 > 첫 1위 > 탈퇴) > A 도장(승급 > 월말 장부 > 대성공) > 장면 전환(사건 > 새 주 > 아침 > 밤) > B 숫자 떠오름.
// S · 장면 전환은 혼자, A 도장은 숫자와 함께 나올 수 있음.
import { useEffect, useRef } from 'preact/hooks';
import { points } from '../core/points';
import type { GameState, Grade } from '../core/model';
import { windowOf } from '../core/activity';
import { calOf } from '../core/calendar';
import { F, R } from '../game';
import { emitFx } from './fx-bus';
import type { FloatItem, FxEvent } from './fx-core';
import { haptic, type HapticName } from './haptic';
import { jingleFor } from './jingle-map';
import { playJingle } from './jingle';
import { resultView } from './resultView';
import { sfxForChange, snapOf, type SfxSnap } from './sfx-watch';

export interface MomentSnap {
  base: SfxSnap;
  wins: number; // 활동 결산 1위 횟수(화면에 보이는 순위 결과)
  exits: number; // 떠난 멤버 수
  incs: string[]; // 열린 사건 uid
  resultId: string | null; grade: Grade | null; floats: FloatItem[]; // 마지막 결과 카드의 큰 변화(공개 값만)
  ids: string[]; group: string; exitName: string;
  news: number; // 소식(기사) 글 수
  booked: number; // 확정된 제안(POST) 수
  comeback: number | null; // 지금 활동 중인 컴백일(달력에 보이는 날, 활동기가 아니면 null)
}

const sgn = (v: number) => `${v > 0 ? '+' : ''}${v}`;

/** 결과 카드 → 떠오르는 숫자. resultView가 이미 걸러 준 화면용 변화만, 돈(원)은 뺌. 최대 3개. */
export function floatsOf(s: GameState, c: GameState['results'][number]): FloatItem[] {
  const v = resultView(s, c, R.hand.view?.topChanges ?? 3);
  const items = [...v.members.flatMap((m) => m.items), ...v.others].filter((i) => i.x.unit !== '원');
  const out: FloatItem[] = [];
  for (const { x } of items) {
    const n = x.from === undefined ? Math.round(x.by * 10) / 10 : points(x.by, R);
    if (!Number.isFinite(n) || n === 0) continue;
    out.push({ text: sgn(n), up: n > 0 });
    if (out.length >= 3) break;
  }
  return out;
}

/** 지금 활동(라이브) 중인 컴백일. 달력만 보며 못 읽으면 null. */
function liveComeback(s: GameState): number | null {
  try { const w = windowOf(s.day, calOf(s, F), R); return w.phase === 'live' ? w.comeback : null; } catch { return null; }
}

const floatCache = new WeakMap<object, FloatItem[]>(); // 결과 카드마다 한 번만 계산(그릴 때마다 다시 하지 않음)
export function momentSnapOf(s: GameState): MomentSnap {
  const last = s.results.length ? s.results[s.results.length - 1]! : null;
  // 데뷔 자체는 이미 확정됐다. 첫 무대 연출만 평가 결과를 확인할 때까지 기다린다.
  const awaitingDebutEval = s.opening?.evals?.some(e => e.debut && e.pass && e.day === s.company.debutDay && !e.seen);
  return {
    base: { ...snapOf(s), debuted: s.company.debutDay != null && s.day >= s.company.debutDay && !!s.naming?.group && !awaitingDebutEval },
    wins: s.activity?.stats?.wins ?? 0,
    exits: s.life?.exits?.length ?? 0,
    incs: s.incidents.filter((i) => i.status === 'open').map((i) => i.uid),
    resultId: last?.id ?? null, grade: last?.roll?.grade ?? null, floats: last ? (floatCache.get(last) ?? (floatCache.set(last, floatsOf(s, last)), floatCache.get(last)!)) : [],
    ids: s.members.map((m) => m.id), group: s.group.name,
    exitName: s.life?.exits?.length ? s.life.exits[s.life.exits.length - 1]!.name : '',
    news: s.inbox.reduce((n, m) => n + (m.channel === 'news' ? 1 : 0), 0),
    booked: Object.values(s.post?.cases ?? {}).reduce((n, c) => n + (c.status === 'booked' ? 1 : 0), 0),
    comeback: liveComeback(s),
  };
}

export interface Moments { fx: FxEvent[]; haptic: HapticName | null }
const NONE: Moments = { fx: [], haptic: null };

/** 앞 모습 → 지금 모습, 낼 연출과 진동. 첫 모습(prev 없음) · 날이 거꾸로 간 것(불러오기)은 아무것도 없음. */
export function momentsForChange(prev: MomentSnap | null | undefined, next: MomentSnap): Moments {
  if (!prev || next.base.day < prev.base.day) return NONE;
  const a = prev.base, b = next.base;
  const newResult = next.resultId !== null && next.resultId !== prev.resultId;
  const sfx = sfxForChange(a, b);

  // S 카드
  let card: FxEvent | null = null;
  if (b.debuted && !a.debuted) card = { kind: 'card', card: 'debut', ids: next.ids, title: next.group, day: b.day };
  else if (next.wins > prev.wins && prev.wins === 0) card = { kind: 'card', card: 'win', ids: next.ids, title: next.group, day: b.day };
  else if (next.exits > prev.exits) card = { kind: 'card', card: 'exit', ids: [], title: next.exitName, day: b.day };

  // A 도장
  const stamp = (b.tier > a.tier && a.tier >= 0) || (b.reportDay !== a.reportDay && b.reportDay >= 0) || (newResult && next.grade === 'great');

  // 장면 전환
  let tr: FxEvent | null = null;
  if (next.incs.some((u) => !prev.incs.includes(u))) tr = { kind: 'transition', t: 'incident' };
  else if (b.day > a.day) tr = { kind: 'transition', t: b.weekday === 0 ? 'week' : 'morning', day: b.day };
  else if (b.phase === 'night' && a.phase !== 'night') tr = { kind: 'transition', t: 'night', day: b.day };

  const float: FxEvent | null = newResult && next.floats.length ? { kind: 'float', items: next.floats } : null;
  const fx: FxEvent[] = card ? [card] : stamp ? (float ? [{ kind: 'stamp' }, float] : [{ kind: 'stamp' }]) : tr ? [tr] : float ? [float] : [];

  // 진동: 전화 > S(데뷔 · 1위) > 사건 · 결과 실패 > 결과 성공 · 도장 > 소리 규칙
  let h: HapticName | null = null;
  if (sfx === 'ring') h = 'phone';
  else if (card) h = card.kind === 'card' && card.card !== 'exit' ? 'celebrate' : null;
  else if (tr?.kind === 'transition' && tr.t === 'incident') h = 'long';
  else if (newResult && (next.grade === 'fail' || next.grade === 'botch')) h = 'long';
  else if (newResult && (next.grade === 'success' || next.grade === 'great')) h = 'tokTok';
  else if (stamp) h = 'tokTok';
  else if (sfx === 'warn') h = 'long';
  else if (sfx === 'reward' || sfx === 'coin') h = 'tokTok';
  return { fx, haptic: h };
}

/** FxStage가 부름. 그릴 때마다 앞 모습과 견줌. 불러오기 · 새 판(상태 통째 교체)과 첫 그리기는 아무것도 없음. */
export function useMomentWatch(s: GameState): void {
  const last = useRef<{ obj: GameState; snap: MomentSnap } | null>(null);
  useEffect(() => {
    try {
      const snap = momentSnapOf(s);
      const p = last.current;
      last.current = { obj: s, snap };
      if (!p || p.obj !== s) return;
      const m = momentsForChange(p.snap, snap);
      const j = jingleFor(p.snap, snap);
      if (j && j !== 'debut-fanfare' && j !== 'first-place') playJingle(j); // 징글이 나오면 같은 몫의 효과음은 sfx-watch가 양보
      if (m.haptic) haptic(m.haptic);
      for (const ev of m.fx) emitFx(ev);
    } catch { /* 연출은 없어도 게임은 그대로 */ }
  });
}
