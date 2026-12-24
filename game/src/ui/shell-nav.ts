// 전체 메뉴 · 바로가기 요청(UX 인계 02-shell §2). 서비스 안쪽 상태(주간표 · PULSE 첫 화면)를 바깥에서 열 때 쓰는 신호.
// 요청은 받을 화면이 아직 없으면 잠깐 쥐고 있다가(마운트 때 꺼냄) 곧 버린다 — 나중에 엉뚱하게 열리지 않게.
import { paidMode } from './edition-store';
import { useEffect, useRef } from 'preact/hooks';
import { pulseLock } from '../core/first-week08';
import { inOpening } from '../core/opening';
import { companyDay } from './day-arc-view';
import type { GameState } from '../core/model';
import { R } from '../game';

export type ShellTarget = 'weekly' | 'pulse';
export const LINK_ROOM_EVENT = 'debut:link-room';
export const requestLinkRoom = (room: string) =>
  window.dispatchEvent(new CustomEvent<string>(LINK_ROOM_EVENT, { detail: room }));

export type MenuId = ShellTarget | 'front' | 'attend' | 'record' | 'cash' | 'book';

type Destination = ShellTarget | "front" | "home" | "menu" | "resources" | "settings";
let pending: { t: Destination } | null = null;
const subs = new Set<() => void>();

export function requestShell(t: Destination): void {
  const mine = { t };
  pending = mine;
  subs.forEach((fn) => fn());
  setTimeout(() => { if (pending === mine) pending = null; }, 600);
}

/** 받을 수 있는 요청만 꺼내 fn에 넘김. 마운트 때 이미 쌓인 요청도 한 번 받음. */
export function useShellRequest<T extends Destination>(kinds: readonly T[], fn: (t: T) => void): void {
  const latest = useRef(fn);
  latest.current = fn;
  useEffect(() => {
    const take = () => {
      const t = kinds.find(id => id === pending?.t);
      if (!t) return;
      pending = null;
      latest.current(t);
    };
    subs.add(take);
    take();
    return () => { subs.delete(take); };
  }, []);
}

/** 보상 알림(하단 STORE 점 · HOME 안내)을 보여도 되는 때: 오프닝과 첫 이틀(튜토리얼) 동안은 숨김. */
export const rewardAlertsOn = (s: GameState): boolean => !inOpening(s) && !(s.firstWeek08 && s.day < 2);

export interface MenuItem { id: MenuId; label: string; locked: boolean; lockNote?: 'day2' | 'practice' }

/** 전체 메뉴 줄. 잠긴 서비스는 줄은 보이되 눌러도 열리지 않음(딥링크도 App이 같은 규칙으로 막음). */
export function menuItems(s: GameState): MenuItem[] {
  const gate = pulseLock(s);
  return [
    { id: 'weekly', label: '주간표', locked: false },
    { id: 'book', label: '수첩', locked: false }, // DEC-223: 저장을 게임 중 여는 곳
    { id: 'record', label: '팀 기록', locked: false }, // DEC-225: 업무 기록 · 최근 7일 · 목표 · 재화를 하나로
    // DEC-247: 앞에 선 사람이 있는 HOME(데뷔 전 모양)인 날만. 주말은 매니저의 방, 회사 일정 날은 두 장면이라 없음
    ...(s.phase !== 'running' && s.day % 7 < 5 && !companyDay(s) ? [{ id: 'front' as const, label: '앞에 설 멤버', locked: false }] : []),
    { id: 'pulse', label: 'PULSE', locked: !!gate, lockNote: gate ?? undefined },
    ...(paidMode() ? [] : [{ id: 'attend' as const, label: '출석', locked: false }]),
  ];
}

/** 주간표를 열면서 고를 칸을 미리 정함(일정은 바꾸지 않음). 'pop' = 밖에서 · 'skill' = 넷이(DEC-219 열흘 전) ·
 *  {day, act} = 그 블록에 그 활동(DEC-225 팀 기록 「이대로 넣기」). 주간 블록이 마운트 때 한 번 가져감. */
export type WeekPickHint = 'pop' | 'skill' | { day: number; act: string };
export const WEEK_PICK_EVENT = 'debut:week-pick';
let hint: WeekPickHint | null = null;
export function askWeekPick(k: WeekPickHint): void {
  hint = k;
  window.dispatchEvent(new Event(WEEK_PICK_EVENT));
  setTimeout(() => { hint = null; }, 600);
}
export const takeWeekPick = (): WeekPickHint | null => { const k = hint; hint = null; return k; };
