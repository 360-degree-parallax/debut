// 상태가 바뀔 때 나는 소리(화면 전용). 화면에 보이는 값만 읽고, 한 번 갱신에 소리는 최대 하나.
// 숨김 값(기질 · 화법 · 포텐 · 콤비 · 크랙 · 충성 · 성공 확률 · 대표 신임 · 대표 성향)은 스냅샷에 넣지 않는다.
// 호감도 = chemi · 신뢰도 = rapport · 경계심 = guard(관계 세 값은 공개). 경계심은 오르면 나쁨.
import { arrivals, newAlert, playAlert, type Arrivals } from './channel-alerts';
import { useEffect, useRef } from 'preact/hooks';
import { calOf, weekday } from '../core/calendar';
import { linkOpen, ringing } from '../core/chat';
import { postLock } from '../core/first-week08';
import { SKILL_NAME, skillLevel } from '../core/manager';
import type { GameState } from '../core/model';
import { F, R } from '../game';
import { jingleRecent } from './jingle';
import { JINGLE_COVERS } from './jingle-map';
import { playSign, senderOf } from './member-sign';
import { play, playIfQuiet, type SfxName } from './sfx';
import { livePlay } from './live-play';

/** 보이는 값만 모은 모양. 이름 그대로 화면에 나오는 것만. */
export interface SfxSnap {
  day: number; phase: string; weekday: number;
  tier: number; // 회사 체급 순서(신생 0 …). 모르는 이름은 -1
  debuted: boolean; balance: number; reportDay: number; goals: number;
  levels: number; // 매니저 기술 단계 합
  linkOpen: boolean; mailOpen: boolean; ringing: boolean; alerts: Arrivals;
  due?: number; // 가장 가까운 사건 기한까지 남은 게임 분(기한은 화면에 공개된 값)
  members: Record<string, { skill: number; vit: [number, number, number]; stamina: number }>; // 실력 합 · [체력, 멘탈, 의욕]
  rel: Record<string, [number, number, number]>; // [호감도, 신뢰도, 경계심] 반올림
}

/** 낮음 기준(체력): 이 아래로 처음 내려갈 때 주의 소리 */
export const LOW = 20;
/** 컨디션(체력 · 멘탈 · 의욕) 한 칸이 이만큼 바뀌면 소리 */
export const VIT_STEP = 8;
/** 실력 합이 이만큼 바뀌면 소리 */
export const SKILL_STEP = 0.5;
/** 관계 세 값의 좋아진 합 − 나빠진 합이 이만큼이면 소리 */
export const REL_STEP = 3;
/** 돈이 이만큼 늘면 coin, 이 이상이면 reward */
export const COIN_MIN = 100_000;
export const REWARD_MIN = 1_000_000;

/** 사건 기한이 이만큼(게임 분) 안으로 들어오면 시곗바늘 소리 */
export const DUE_SOON = 60;

const r1 = (v: number): number => (Number.isFinite(v) ? v : 0);

export function snapOf(s: GameState): SfxSnap {
  const tiers: readonly string[] = R.company?.tiers ?? [];
  const members: SfxSnap['members'] = {};
  const rel: SfxSnap['rel'] = {};
  for (const m of s.members) {
    members[m.id] = {
      skill: Object.values(m.skills).reduce((a, v) => a + r1(v), 0),
      vit: [r1(m.state.stamina), r1(m.state.mental), r1(m.state.motivation)],
      stamina: r1(m.state.stamina),
    };
    const x = s.rel.mgr[m.id];
    if (x) rel[m.id] = [Math.round(r1(x.chemi)), Math.round(r1(x.rapport)), Math.round(r1(x.guard))];
  }
  return {
    day: s.day, phase: s.phase, weekday: weekday(s.day, calOf(s, F)),
    tier: tiers.indexOf(s.company.tier),
    debuted: s.company.debutDay != null, balance: r1(s.company.balance), reportDay: s.reports?.length ? s.reports[s.reports.length - 1]!.day : -1, // 월말 장부를 마지막으로 낸 날
    goals: Object.keys(s.goals ?? {}).length,
    levels: Object.keys(SKILL_NAME).reduce((a, k) => a + skillLevel(s, k, R), 0),
    linkOpen: linkOpen(s, R), mailOpen: !postLock(s), ringing: !!ringing(s), alerts: arrivals(s),
    due: Math.min(Infinity, ...s.incidents.filter((i) => i.status === 'open').map((i) => i.deadline - (s.day * 1440 + s.minute)).filter((x) => x > 0)),
    members, rel,
  };
}

/**
 * 앞 모습 → 지금 모습, 낼 소리 하나(없으면 null). 첫 모습(prev 없음) · 날이 거꾸로 간 것(불러오기)은 null.
 * 높은 것부터: 전화 > 등급 > 데뷔 > 단계 > 새로 열림 > 목표 > 새 주 > 새 날 > 밤 > 주의 > 서비스 수신 > 실력 · 컨디션 > 관계 > 돈
 */
export function sfxForChange(prev: SfxSnap | null | undefined, next: SfxSnap): SfxName | null {
  if (!prev || next.day < prev.day) return null;
  if (next.ringing && !prev.ringing) return 'ring';
  if (next.tier > prev.tier && prev.tier >= 0) return 'rankUp';
  if (next.debuted && !prev.debuted) return 'trophy';
  if (next.levels > prev.levels) return 'levelUp';
  if ((next.linkOpen && !prev.linkOpen) || (next.mailOpen && !prev.mailOpen)) return 'unlock';
  if (next.goals > prev.goals) return 'reward';
  if (next.day > prev.day) return next.weekday === 0 ? 'weekStart' : 'dayStart';
  if (next.phase === 'night' && prev.phase !== 'night') return 'dayEnd';

  let skill = 0, vitUp = false, vitDown = false, lowNow = false, relNet = 0;
  for (const [id, n] of Object.entries(next.members)) {
    const p = prev.members[id];
    if (!p) continue;
    skill += n.skill - p.skill;
    for (let i = 0; i < 3; i++) {
      const d = n.vit[i]! - p.vit[i]!;
      if (d >= VIT_STEP) vitUp = true;
      if (d <= -VIT_STEP) vitDown = true;
    }
    if (n.stamina < LOW && p.stamina >= LOW) lowNow = true;
    const a = next.rel[id], b = prev.rel[id];
    if (a && b) relNet += (a[0] - b[0]) + (a[1] - b[1]) - (a[2] - b[2]); // 경계심은 내려가야 좋아짐
  }
  if (lowNow || (next.balance < 0 && prev.balance >= 0)) return 'warn';
  const alert = newAlert(prev.alerts, next.alerts);
  if (alert) return alert;
  if ((next.due ?? Infinity) <= DUE_SOON && (prev.due ?? Infinity) > DUE_SOON && (prev.due ?? Infinity) < Infinity) return 'tick';
  if (skill >= SKILL_STEP || vitUp) return 'statUp';
  if (skill <= -SKILL_STEP || vitDown) return 'statDown';
  if (relNet >= REL_STEP) return 'relUp';
  if (relNet <= -REL_STEP) return 'relDown';
  const gain = next.balance - prev.balance;
  if (gain >= COIN_MIN && next.reportDay === prev.reportDay) return gain >= REWARD_MIN ? 'reward' : 'coin'; // 월말 정산 입금은 월말 노트가 직접 소리 냄
  return null;
}

/** App에서 한 번 부름. 그릴 때마다 앞 모습과 견줌. 불러오기 · 새 판(상태 통째 교체)과 첫 그리기는 소리 없음. */
export function useSfxWatch(s: GameState): void {
  const last = useRef<{ obj: GameState; snap: SfxSnap } | null>(null);
  useEffect(() => {
    try {
      const snap = snapOf(s);
      const p = last.current;
      last.current = { obj: s, snap };
      if (!p || p.obj !== s) return;
      const n = sfxForChange(p.snap, snap);
      if (n === 'trophy') return; // 첫 무대가 회상과 팡파르를 직접 재생한다.
      if (n === 'receive' && livePlay(s)) return; // 연습 라이브 중에는 그 연락의 시각에 알림이 한 번 울림(PracticeLive)
      if (n === 'receive' || n === 'postAlert' || n === 'pulseAlert') {
        if (playAlert(n) && n === 'receive') playSign(senderOf(p.snap.alerts, snap.alerts, s));
        return;
      }
      if (n === 'tick') { // 째깍 네 번
        for (let k = 0; k < 4; k++) setTimeout(() => play('tick'), k * 260);
        return;
      }
      if (n && !(JINGLE_COVERS.has(n) && jingleRecent(400))) playIfQuiet(n, 120); // 화면이 같은 순간에 직접 소리를 냈으면 양보
    } catch { /* 소리는 없어도 게임은 그대로 */ }
  });
}
