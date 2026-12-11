// 시험 플레이 기록 저장 층(브라우저). 엔진 쪽 형식 · 함수는 src/core/playlog.ts.
// 게임 저장(`debut-save…`)과 따로 localStorage `debut-playlog`에 둔다 — 저장 글이 커지지 않고, 저장 옮기기(내보내기)에 기록이 섞이지 않음.
// 끄기는 `debut-playlog-off`(기기 설정). 개발자 모드(#dev)면 숨김 값을 `dev` 칸에 함께 적고, 받기는 기본으로 `dev`를 뺀다.
import { setPlayLogSink } from '../game';
import type { GameState } from '../core/model';
import { openReport } from '../core/notebook';
import { openWeekReport } from '../core/opening';
import { pendingActivity } from '../core/activity';
import { exportPlayLog, logState, newPlayLog, parsePlayLog, type PlayLog } from '../core/playlog';


const companyOffer = (s: GameState) => s.ops?.offer ?? null; // ui/Company.tsx와 같은 뜻(순환 import 피함)
export const PLAYLOG_KEY = 'debut-playlog';
export const PLAYLOG_OFF_KEY = 'debut-playlog-off';

const store = () => { try { return localStorage; } catch { return null; } };
let log: PlayLog | null = null;
let devMode = false;
let timer: ReturnType<typeof setTimeout> | null = null;

function save(now = false) {
  if (timer) { clearTimeout(timer); timer = null; }
  const w = () => { try { if (log) store()?.setItem(PLAYLOG_KEY, JSON.stringify(log)); } catch { /* 자리가 없으면 이번 창에서만 */ } };
  if (now) w(); else timer = setTimeout(w, 800);
}

export const playLogOn = () => store()?.getItem(PLAYLOG_OFF_KEY) !== '1';
export function setPlayLogOn(on: boolean): void {
  try { if (on) store()?.removeItem(PLAYLOG_OFF_KEY); else store()?.setItem(PLAYLOG_OFF_KEY, '1'); } catch { /* 무시 */ }
}

/** 창을 열 때 한 번. fresh = 저장이 없어 새 판으로 시작했으면 지난 기록을 새로. */
export function startPlayLog(st: GameState, dev: boolean, fresh: boolean): void {
  devMode = dev;
  log = fresh ? null : parsePlayLog(store()?.getItem(PLAYLOG_KEY) ?? null);
  if (!log) { log = newPlayLog(st.rng, Date.now()); if (playLogOn()) logState(log, st, Date.now(), 'new', 'start', [], {}, devMode); }
  else if (playLogOn()) logState(log, st, Date.now(), 'load', 'open', [], {}, devMode);
  save();
  setPlayLogSink((s, c) => {
    if (!log || !playLogOn()) return;
    const k = c.path === 'endDay' || c.path === 'weekNext' ? 'day' : 'act';
    logState(log, s, Date.now(), k, c.path, c.args, c.extra, devMode);
    save();
  });
}

/** 새 판(개발자 도구 새 판 · 빠른 시작): 기록을 새로. */
export function playLogNewGame(st: GameState): void {
  log = newPlayLog(st.rng, Date.now());
  if (playLogOn()) logState(log, st, Date.now(), 'new', 'start', [], {}, devMode);
  save(true);
}
/** 저장 불러오기: 같은 기록에 한 줄. */
export function playLogLoaded(st: GameState): void {
  if (log && playLogOn()) { logState(log, st, Date.now(), 'load', 'import', [], {}, devMode); save(); }
}

let lastScreen = '';
/** 지금 열린 화면(탭 · 떠 있는 창). 바뀔 때만 한 줄. */
export function logScreen(st: GameState, name: string): void {
  if (!log || !playLogOn() || name === lastScreen) return;
  lastScreen = name;
  logState(log, st, Date.now(), 'screen', name, [], {}, devMode);
  save();
}

/** 화면 이름: 맨 위에 떠 있는 창 > 탭. */
export function screenOf(s: GameState, tab: string): string {
  const o = s.opening?.stage;
  if (o === 'prologue' || o === 'select') return o;
  if (openReport(s)) return 'notebook';
  if (openWeekReport(s)) return 'week-report';
  if (companyOffer(s)) return 'company-offer';
  const urgent = s.incidents.find((i) => i.status === 'open' && i.blocking);
  if (urgent) return `incident:${urgent.id}`;
  const p = pendingActivity(s);
  if (p) return `activity:${p.kind}`;
  if (s.week) return `${tab}:week`;
  return `tab:${tab}`;
}

export const playLogCount = () => log?.entries.length ?? 0;
export const playLogDropped = () => log?.dropped ?? 0;
export const playLogText = (dev = false) => (log ? exportPlayLog(log, { dev: dev && devMode, now: Date.now() }) : '');
export function clearPlayLog(st: GameState): void {
  log = newPlayLog(st.rng, Date.now());
  lastScreen = '';
  save(true);
}
