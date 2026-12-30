import { migrateExchange } from './exchange';
import { restoreLevel } from './member-level';
import firstCast from '../../data/first-cast.json';
// 저장 · 불러오기. 버전 번호 + 변환 함수. 저장소(localStorage)는 화면 층이 맡는다.
import { keepOldPromises } from './life/promise';
import { SKILLS, SAVE_VERSION, type GameState } from './model';
import { settleTeam } from './team-care';
import roster from '../../data/roster-seeds.json';
import { RULES } from './config';
import { hashStr } from './rng';
import { normalizeManagerAddress } from '../text/link-voice';
import { grantPosters } from './team-record';
import { cashRows, closeMonths } from './ledger';

const MIGRATIONS: Record<number, (s: any) => any> = {
  // 3 → 4: 창업 시작 흐름 칸을 붙임. 옛 판은 시험 멤버로 시작한 판 = 이미 데뷔한 팀(debutDay 0)으로 이어 씀
  3: (s) => ({
    ...s, version: 4, opening: null, otherCompany: [], calendar: null,
    company: { ...s.company, debutDay: s.company?.debutDay ?? 0 },
    manager: { ...s.manager, gender: s.manager?.gender ?? null },
  }),
  // 4 → 5: 데뷔조 셀렉(DEC-081). 끝의 데뷔조 고르기('debutPick')를 없앰 → 다음 밤에 데뷔 평가를 다시 돌려
  // 통과하면 본업 평균 상위 5명으로 바로 데뷔(opening.ts finishDebut). 셀렉 · 첫 주 보고 칸은 빈 값.
  4: (s) => {
    const o = s.opening;
    if (!o) return { ...s, version: 5 };
    const pick = o.stage === 'debutPick';
    return {
      ...s, version: 5,
      opening: { ...o, stage: pick ? 'play' : o.stage, select: null, weekStart: null, weekReport: null },
      checkpoint: pick ? { ...s.checkpoint, day: s.day + 1, done: false, result: null } : s.checkpoint,
    };
  },
  // 5 → 6: LINK 채팅 선연락(DEC-084). 채팅 칸은 비워 둠 → 처음 쓸 때 오늘부터 만듦(chat.ts ensureChat). 지난 연락(inbox)은 그대로
  5: (s) => ({ ...s, version: 6, chat: null }),
  // 6 → 7: 톡 보상 기록(DEC-138)은 선택 칸 — 값을 넣지 않고 판 번호만 올림(저장 호환은 배포 전까지 풀어 둠, 옛 판에 시작값을 소급하지 않음)
  6: (s) => ({ ...s, version: 7 }),
  // 7 → 8: 프로필 기록(history) · 관계 단계(stage)는 선택 칸 — 판 번호만 올림(옛 판은 다음 프로필 새로고침 때 채워짐, 호환은 배포 전까지 풀어 둠)
  7: (s) => ({ ...s, version: 8 }),
  // 8 → 9: 예약 공식 글 반응 보류 · 글 주인(FeedPost.sigId · lineIds · rx, FeedSignal.subjects)은 선택 칸 — 판 번호만 올림(옛 글은 사람 연결 읽기만, 호환은 배포 전까지 풀어 둠)
  8: (s) => ({ ...s, version: 9 }),
  // 9 → 10: POST 제안 기록(GameState.post)은 선택 칸 — 판 번호만 올림(호환은 배포 전까지 풀어 둠)
  9: (s) => ({ ...s, version: 10 }),
  // 10 → 11: 경계 상승 날(MgrRel.guardUpDay, DEC-164)은 선택 칸 — 판 번호만 올림(호환은 배포 전까지 풀어 둠)
  10: (s) => ({ ...s, version: 11 }),
  // 11 → 12: 쓸 곳 알림 기록(SignpostState.rich · spendDay, DEC-165 A3)은 선택 칸 — 판 번호만 올림(호환은 배포 전까지 풀어 둠)
  11: (s) => ({ ...s, version: 12 }),
  // 12 → 13: LINK 사진첩(GameState.gallery)은 선택 칸 — 판 번호만 올림(호환은 배포 전까지 풀어 둠)
  12: (s) => ({ ...s, version: 13 }),
  // 13 → 14: 후속 과제 엔진(producing · teasers · albumShelf · concert · costumes · soloCareer · career · facilities)은 선택 칸 — 판 번호만 올림(호환은 배포 전까지 풀어 둠)
  13: (s) => ({ ...s, version: 14 }),
  // 14 → 15: 매니저 개인 기력 폐지(2026-12-17) — 옛 기력 필드 값은 버리고 판 번호만 올림(호환은 배포 전까지 풀어 둠)
  14: (s) => {
    const { energy: _gone, ...manager } = (s.manager ?? {}) as Record<string, unknown>;
    return { ...s, version: 15, manager };
  },
  // 15 → 16: 주간 일정 A+B(practiceFocus · studio.runLog)는 선택 칸 — 판 번호만 올림(호환은 배포 전까지 풀어 둠)
  15: (s) => ({ ...s, version: 16 }),
  // 16 → 17: 매니저 기력 폐지로 효과가 없어진 것 삭제(2026-12-17) — 공백기 휴식 · 가족 행동 칸, 스태프 시설, 업무 맡기기 값을 버림
  16: (s) => {
    const gone = new Set(['p_rest', 'p_family']);
    const week = isObj(s.week) && Array.isArray(s.week.slots)
      ? { ...s.week, slots: s.week.slots.filter((x: any) => !gone.has(x?.action)) }
      : s.week;
    const facilities = Array.isArray(s.facilities) ? s.facilities.filter((f: any) => f?.id !== 'staff') : s.facilities;
    let career = s.career;
    if (isObj(career)) {
      const { delegated: _d, authority: _a, ...rest } = career;
      career = rest;
    }
    return { ...s, version: 17, week, facilities, career };
  },
  // 20 → 21: 생활 대화 기록은 선택 칸이며 기존 초대는 다음 LINK 처리에서 옮긴다.
  20: (s: GameState) => {
    const storedLines = [
      ...(s.chat?.threads ?? []).flatMap(t=>t.lines),
      ...(s.inbox ?? []).filter(m=>m.channel==='dm' || m.channel==='group'),
    ];
    for (const l of storedLines) {
      if (l.from!=='manager' && typeof l.text==='string') l.text = normalizeManagerAddress(l.text);
    }
    return {...s,version:21};
  },
  // 24 → 25: 음악방송 날 화면 상태는 선택 칸 — 판 번호만 올림(DEC-204). 옛 순위 카드는 본 것으로
  24: (s: GameState) => {
    for (const r of s.activity?.ranks ?? []) r.seen = true;
    return { ...s, version: 25 };
  },
  // 23 → 24: 진행 중인 옛 주말 장면은 원래 형태로 마친다. 새 선택은 다음 활동부터.
  23: (s) => ({ ...s, version: 24 }),
  // 25 → 26: 하루 화면 상태 · 주말 방은 선택 칸 — 판 번호만 올림(DEC-197 · 203)
  25: (s) => ({ ...s, version: 26 }),
  // 26 → 27: 월말 평가 화면 기록(EvalScene.month)은 선택 칸 — 판 번호만 올림(DEC-205)
  26: (s) => ({ ...s, version: 27 }),
  // 27 → 28: 둘이 연습 호흡(duoSync)은 선택 칸 — 판 번호만 올림(DEC-210)
  27: (s) => ({ ...s, version: 28 }),
  // 28 → 29: 결과 창 · 오늘의 정산 없앰(Incident.card · answeredAt은 선택 칸) — 확인 전 결과 · 출연료 대기 칸은 버림(DEC-213)
  28: (s) => { const { pendingResult: _r, pendingFees: _f, ...rest } = s as GameState & { pendingResult?: unknown; pendingFees?: unknown }; return { ...rest, version: 29 }; },
  29: (s) => ({ ...s, version: 30 }), // 새 칸은 모두 선택 칸(DEC-214 · 216)
  30: (s) => { try { grantPosters(s, RULES); } catch { /* 모자란 옛 저장은 팀 기록에서 그대로 셈 */ } return { ...s, version: 31 }; }, // DEC-225 이미 넘은 포스터는 창 없이 받은 것으로
  31: (s) => ({ ...s, version: 32 }), // 금요일 퇴근길 상태는 선택 칸(DEC-226)
  // 32 → 33: 달마다 닫아 저장(DEC-239). 남아 있는 최근 4주에서 지난 달을 닫음.
  // 이미 지워진 옛 거래는 되살릴 수 없어 기록이 시작된 날(cashFrom)을 남김 — 첫 달이고 첫날부터 있으면 0.
  32: (s) => {
    const rows = cashRows(s);
    const first = rows.length ? Math.min(...rows.map((r) => r.day)) : s.day;
    const next = { ...s, cashFrom: s.day < 28 && first <= 1 ? 0 : first, version: 33 };
    if (!next.cashHistory && rows.length) next.cashHistory = rows;
    closeMonths(next);
    return next;
  },
  41: (s: GameState) => { keepOldPromises(s); return { ...s, version: 42 }; }, // 옛 운영 창에서 잡은 약속: 만날 시간을 LINK로 먼저 묻고, 묻기 전에는 어긴 것으로 보지 않음
  40: (s: GameState) => { settleTeam(s); return { ...s, version: 41 }; }, // 고정 네 사람: 걸려 있던 보충 캐스팅만 닫음. 일의 기록 · 결말은 선택 칸
  39: (s) => { migrateExchange(s); return {...s,version:40}; },
  38: (s) => ({ ...s, version: 39 }), // LINK 대화 정리 시 누적 기록 생성
  37: (s) => ({...s,version:38}), // 팀 운영 기록은 처음 사용할 때 생성
  36: (s) => ({ ...s, version: 37 }), // 목표 카드 · 저녁 반응 · 주간 결과는 모두 선택 칸(DEC-338). 이미 고른 목표와 확정한 일정은 그대로 이어 씀
  35: (s) => ({ ...s, version: 36 }), // 멤버가 고른 연습(memberPractice)은 선택 칸. 옛 저장은 빈 기록에서 시작
  34: (s) => ({ ...s, version: 35 }), // 직접 본 장면 · LINK 약속은 선택 칸(DEC-341)
  33: (s) => ({ ...s, version: 34 }), // 아침 세부 · 회사가 잡은 칸 · 매니저가 간 곳은 모두 선택 칸(DEC-319 · 345)
  // 21 → 22: 인기 눈금 기록 · 숏폼 표시는 선택 칸 — 판 번호만 올림(DEC-196)
  21: (s) => ({ ...s, version: 22 }),
  22: (s) => ({ ...s, version: 23 }),
  // 19 → 20: 확인 전 결과 창 · 주말 장면은 선택 칸 — 판 번호만 올림
  19: (s) => ({ ...s, version: 20 }),
  // 저장된 표시 점수만 변환한다. 실력 원값 · 잠재력 · 실제 보상은 그대로 둔다.
  18: (s:GameState) => {
    for(const book of Object.values(s.firstTakes??{})){
      for(const p of [...book.promotions,...(book.later??[])]){p.before*=10;p.after*=10}
    }
    for(const entry of s.duo??[])for(const g of entry.gains){
      g.before*=10;g.regular*=10;g.bonus*=10;
    }
    for(const range of Object.values(s.studio?.expectedGrowth??{})){range.low*=10;range.high*=10}
    const record=s.weeklyRecord;
    if(record)for(const snap of [record.start,...record.rows.flatMap(row=>[row.before,row.after])]){
      for(const m of snap?.members??[])m.score*=10;
    }
    return {...s,version:19};
  },
  // 17 → 18: 공백기 주간 화면 삭제(PR #237) — 진행 중이던 공백기 한 주(week)는 버리고 그날부터 하루 모드 주간표로 이어 감
  17: (s) => {
    const { week: _gone, ...rest } = s;
    return { ...rest, version: 18 };
  },
};

export function serialize(st: GameState): string {
  return JSON.stringify(st);
}

export function deserialize(text: string): GameState {
  let s = JSON.parse(text);
  if (typeof s?.version !== 'number') throw new Error('저장 파일 형식이 아님');
  while (s.version < SAVE_VERSION) {
    const f = MIGRATIONS[s.version];
    if (!f) throw new Error(`저장 버전 ${s.version}을 바꿀 방법이 없음`);
    s = f(s);
  }
  if (s.version > SAVE_VERSION) throw new Error(`더 새 버전의 저장(${s.version})`);
  // 기존 저장에도 누락된 인물 나이만 보충한다. 영입 전 후보도 포함한다.
  if (isObj(s.manager)) s.manager.age ??= RULES.managerAge;
  const fillAge = (m: unknown) => {
    if (!isObj(m)) return;
    restoreLevel(m as unknown as GameState['members'][number]);
    if (m.age != null) return;
    const age = roster.members.find(x => x.id === m.id)?.age;
    if (age != null) m.age = age;
  };
  if (Array.isArray(s.members)) s.members.forEach(fillAge);
  for (const pool of [s.opening?.offers, s.opening?.select?.cands]) {
    if (Array.isArray(pool)) for (const c of pool) fillAge(c?.member);
  }
  // 이미 합류했거나 제안한 사람은 유지하고, 앞으로 뽑을 후보에서만 경쟁 팀을 제외한다.
  if (s.opening?.flow === 'fixed4' && isObj(s.opening.pools)) {
    const reserved = new Set(firstCast.rivalPlan.groups.flatMap(group => group.members));
    for (const [route, ids] of Object.entries(s.opening.pools)) {
      if (Array.isArray(ids)) s.opening.pools[route] = ids.filter(id => !reserved.has(id));
    }
  }
  return s as GameState;
}

export function clone(st: GameState): GameState {
  return structuredClone(st);
}

// ── 저장 내보내기 · 가져오기(글 한 덩어리) ─────────────
// 화면 층이 이 글을 파일 · 클립보드로 옮긴다(여기는 DOM 없음). 검사합은 손으로 고친 흔적을 알리는 표시일 뿐, 막지 않는다.

/** 내보내기 글 형식 번호(게임 저장 버전 SAVE_VERSION과 따로). */
export const EXPORT_FORMAT = 1;
const EXPORT_TAG = 'DEBUT';

interface ExportEnvelope { game: string; format: number; version: number; sum: string; state: unknown }

const sumOf = (state: unknown) => hashStr(JSON.stringify(state)).toString(16).padStart(8, '0');

/** 지금 판 → 내보내기 글(버전 · 검사합이 붙은 JSON). */
export function exportSave(st: GameState): string {
  const state = JSON.parse(serialize(st)) as unknown;
  const env: ExportEnvelope = { game: EXPORT_TAG, format: EXPORT_FORMAT, version: st.version, sum: sumOf(state), state };
  return JSON.stringify(env);
}

export type ImportResult =
  | { ok: true; state: GameState; edited: boolean; from: number; notes: string[] }
  | { ok: false; error: string };

const isObj = (x: unknown): x is Record<string, any> => !!x && typeof x === 'object' && !Array.isArray(x);
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

/** 변환 뒤 판이 엔진이 돌 수 있는 모양인지. 빠진 칸 이름(한국어)을 돌려줌. */
function missingParts(s: Record<string, any>): string[] {
  const out: string[] = [];
  if (!isNum(s.day) || s.day < 0) out.push('날짜');
  if (!isNum(s.minute) || s.minute < 0 || s.minute > 1439) out.push('시각');
  if (!isNum(s.rng)) out.push('난수');
  if (!Array.isArray(s.members) || s.members.some((m: unknown) => !isObj(m) || typeof m.id !== 'string' ||
      !SKILLS.every(k => isNum(m.skills?.[k]) && isNum(m.potential?.ceiling?.[k])) ||
      !['stamina','mental','motivation'].every(k => isNum(m.state?.[k])))) out.push('멤버');
  if (!isObj(s.company) || !isNum(s.company.balance) || !isNum(s.company.trust)) out.push('회사');
  if (!isObj(s.group) || !['popularity', 'fandom', 'opinion'].every((k) => isNum(s.group[k]))) out.push('그룹');
  if (!isObj(s.manager) || !isNum(s.manager.fame)) out.push('매니저');
  if (!isObj(s.rel) || !isObj(s.rel.mgr) || !isObj(s.rel.pairs)) out.push('관계');
  if (!Array.isArray(s.processed)) out.push('처리한 사건');
  return out;
}

/**
 * 내보내기 글 → 판. 형식 · 버전을 보고 옛 판은 변환 함수로 바꿔 씀.
 * 내보내기 봉투 없이 저장 JSON(브라우저 저장 그대로)만 와도 받는다(검사합 없음 → edited false).
 * edited = 검사합이 안 맞음(손으로 고친 흔적). 막지 않고 표시만.
 */
export function importSave(text: string): ImportResult {
  const t = (text ?? '').trim();
  if (!t) return { ok: false, error: '저장 글이 비어 있습니다.' };
  let raw: unknown;
  try { raw = JSON.parse(t); } catch { return { ok: false, error: '저장 글을 읽을 수 없습니다. 글이 잘렸거나 다른 글이 섞였는지 확인해 주세요.' }; }
  if (!isObj(raw)) return { ok: false, error: '이 게임의 저장 글이 아닙니다.' };
  let state: unknown, edited = false;
  const notes: string[] = [];
  if ('game' in raw || 'format' in raw) {
    if (raw.game !== EXPORT_TAG) return { ok: false, error: '이 게임의 저장 글이 아닙니다.' };
    if (!isNum(raw.format)) return { ok: false, error: '저장 글 형식 번호가 없습니다.' };
    if (raw.format > EXPORT_FORMAT) return { ok: false, error: '더 새 판 게임에서 내보낸 저장입니다. 게임을 새로 고친 뒤 다시 불러 주세요.' };
    if (!isObj(raw.state)) return { ok: false, error: '저장 글에 게임 내용이 없습니다.' };
    state = raw.state;
    edited = raw.sum !== sumOf(state) || raw.version !== raw.state.version;
  } else state = raw;
  if (!isObj(state)) return { ok: false, error: '이 게임의 저장 글이 아닙니다.' };
  if (!isNum(state.version)) return { ok: false, error: '저장 버전이 없습니다.' };
  const from = state.version;
  if (from > SAVE_VERSION) return { ok: false, error: `더 새 버전의 저장(${from}판)입니다. 게임을 새로 고친 뒤 다시 불러 주세요.` };
  if (from < SAVE_VERSION && !MIGRATIONS[from]) return { ok: false, error: `너무 옛 버전의 저장(${from}판)이라 이어 할 수 없습니다.` };
  let st: GameState;
  try { st = deserialize(JSON.stringify(state)); } catch (e) {
    return { ok: false, error: `저장을 바꾸다 멈췄습니다: ${e instanceof Error ? e.message : String(e)}` };
  }
  const miss = missingParts(st as unknown as Record<string, any>);
  if (miss.length) return { ok: false, error: `저장 내용이 빠졌습니다(${miss.join(' · ')}).` };
  if (from < SAVE_VERSION) notes.push(`옛 저장(${from}판)을 지금 판(${SAVE_VERSION}판)으로 바꿨습니다.`);
  if (edited) notes.push('내보낸 뒤 손으로 고친 흔적이 있습니다.');
  return { ok: true, state: st, edited, from, notes };
}
