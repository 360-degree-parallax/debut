// 시험 플레이 기록(playtest log). 화면 · 브라우저 API를 쓰지 않는다(저장은 화면 층 src/ui/playlog-store.ts가 localStorage `debut-playlog`에).
// 한 판에 한 기록: 날 · 시각 · 단계 · 한 일(행동 id · 고른 id) · 보이는 결과 몇 개 · 연 화면. 고리 버퍼(cap 넘으면 오래된 것부터 버림).
// 숨김 값(관계 숫자 · 포텐 · 기질 · 대표 성향 · 대중 인지/코어팬 · 앨범 완성도 · 신임 숫자)은 `dev` 칸에만, 개발자 모드일 때만 넣는다.
// 내보내기는 기본으로 `dev`를 뺀다(exportPlayLog(log, { dev: true })일 때만 남김).
import type { GameState } from './model';

export const PLAYLOG_FORMAT = 1;
export const PLAYLOG_CAP = 3000;

/** 기록 한 줄(짧은 키: 3000줄이어도 수백 KB 안). */
export interface PlayLogEntry {
  /** 순번(버린 줄 포함, 0부터) */ i: number;
  /** 기록 시작부터 실제 초 */ s: number;
  /** 게임 날(0부터) · 시각(분) */ d: number; m: number;
  /** 게임 단계(phaseOf) */ p: string;
  /** 종류: act 행동 · screen 화면 · day 하루 끝 · new 새 판 · load 불러오기 */ k: 'act' | 'screen' | 'day' | 'new' | 'load';
  /** 행동 이름(act.hand.place 같은 경로) 또는 화면 이름 */ a: string;
  /** 고른 것(id · 짧은 글만) */ x?: string[];
  /** 보이는 결과(잔고 · 기력 · 결과 카드 등급 · 열린 사건 id …) */ r?: Record<string, string | number | boolean | string[]>;
  /** 개발자 전용 숨김 값(개발자 모드일 때만 기록, 기본 내보내기에서 빠짐) */ dev?: Record<string, unknown>;
}

export interface PlayLog {
  game: 'DEBUT'; kind: 'playlog'; format: number;
  seed: number | null; // 판 구분(st.activity 전이라 시작 난수 상태로)
  started: number; // 실제 시각(ms) — 화면 층이 넣음
  cap: number;
  dropped: number; // cap 때문에 버린 줄 수
  next: number;
  entries: PlayLogEntry[];
}

export function newPlayLog(seed: number | null, now: number, cap = PLAYLOG_CAP): PlayLog {
  return { game: 'DEBUT', kind: 'playlog', format: PLAYLOG_FORMAT, seed, started: now, cap, dropped: 0, next: 0, entries: [] };
}

/** 게임 단계 이름(기록 · 보고서용, 플레이어에게 보이는 구분만). */
export function phaseOf(st: GameState): string {
  const o = st.opening?.stage;
  if (o === 'prologue' || o === 'select') return o;
  const debuted = typeof st.company.debutDay === 'number' && st.day >= st.company.debutDay;
  if (!debuted) return st.week ? 'trainee-week' : 'trainee';
  if (st.week || st.mode === 'offseason') return 'gap-week';
  const a = st.activity?.phase;
  return a === 'prep' ? 'prep' : a === 'live' ? 'live' : 'gap';
}

/** 보이는 값만: 잔고 · 매니저 기력 · 멤버 수 · 열린 연락 수(화면 위 상태 줄에 보이는 것). */
export function visibleOf(st: GameState): Record<string, number> {
  return {
    bal: st.company.balance, en: Math.round(st.manager.energy), n: st.members.length,
    open: st.incidents.filter((i) => i.status === 'open').length,
  };
}

/** 숨김 값 묶음(개발자 모드 전용). */
export function devOf(st: GameState): Record<string, unknown> {
  const r1 = (v: number) => Math.round(v * 10) / 10;
  const a = st.activity;
  return {
    trust: r1(st.company.trust), ceo: st.company.ceoStyle, tier: st.company.tier,
    group: { pop: r1(st.group.popularity), fan: r1(st.group.fandom), op: r1(st.group.opinion) },
    low: st.members.length ? r1(Math.min(...st.members.map((m) => Math.min(m.state.stamina, m.state.mental)))) : null,
    album: a ? r1(a.album) : undefined,
    rng: st.rng,
  };
}

/** 한 줄 넣기(고리 버퍼). 기록이 꺼져 있으면 화면 층이 부르지 않는다. */
export function pushEntry(log: PlayLog, e: Omit<PlayLogEntry, 'i'>): PlayLogEntry {
  const full: PlayLogEntry = { i: log.next++, ...e };
  if (!full.x?.length) delete full.x;
  if (!full.r || !Object.keys(full.r).length) delete full.r;
  if (!full.dev) delete full.dev;
  log.entries.push(full);
  const over = log.entries.length - log.cap;
  if (over > 0) { log.entries.splice(0, over); log.dropped += over; }
  return full;
}

/** 게임 판 st에서 한 줄을 만들어 넣음. dev = 개발자 모드면 숨김 값 묶음을 붙임. */
export function logState(
  log: PlayLog, st: GameState, now: number, k: PlayLogEntry['k'], a: string,
  x: string[] = [], r: PlayLogEntry['r'] = {}, dev = false,
): PlayLogEntry {
  return pushEntry(log, {
    s: Math.max(0, Math.round((now - log.started) / 1000)), d: st.day, m: st.minute, p: phaseOf(st), k, a, x,
    r: { ...visibleOf(st), ...r }, dev: dev ? devOf(st) : undefined,
  });
}

/** 행동 인자 → 짧은 글(판 · 함수 · 큰 값은 빼고 id · 숫자 · 참거짓만). */
export function argText(args: unknown[]): string[] {
  const out: string[] = [];
  for (const v of args) {
    if (typeof v === 'string') out.push(v.length > 40 ? v.slice(0, 40) : v);
    else if (typeof v === 'number' || typeof v === 'boolean') out.push(String(v));
    else if (Array.isArray(v) && v.every((x) => typeof x === 'string')) out.push(v.join('+'));
    else if (v && typeof v === 'object' && 'type' in v) out.push(String((v as { type: unknown }).type) + ('approach' in v && (v as { approach?: unknown }).approach ? `.${String((v as { approach: unknown }).approach)}` : ''));
  }
  return out;
}

/** 내보내기 글(JSON). 기본은 dev 칸을 뺀다. */
export function exportPlayLog(log: PlayLog, opt: { dev?: boolean; now?: number } = {}): string {
  const entries = opt.dev ? log.entries : log.entries.map(({ dev: _dev, ...e }) => e);
  return JSON.stringify({
    game: log.game, kind: log.kind, format: log.format, seed: log.seed, started: log.started,
    exported: opt.now ?? null, dev: !!opt.dev, cap: log.cap, dropped: log.dropped, entries,
  });
}

/** 저장해 둔 글 → 기록(망가졌으면 null). */
export function parsePlayLog(text: string | null): PlayLog | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text) as Partial<PlayLog>;
    if (o.game !== 'DEBUT' || o.kind !== 'playlog' || !Array.isArray(o.entries)) return null;
    const cap = typeof o.cap === 'number' && o.cap > 0 ? o.cap : PLAYLOG_CAP;
    const entries = o.entries.slice(-cap);
    return {
      game: 'DEBUT', kind: 'playlog', format: o.format ?? PLAYLOG_FORMAT, seed: o.seed ?? null, started: o.started ?? 0, cap,
      dropped: (o.dropped ?? 0) + (o.entries.length - entries.length), next: o.next ?? (entries.at(-1)?.i ?? -1) + 1, entries,
    };
  } catch { return null; }
}
