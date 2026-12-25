// 회사명 · 그룹명 짓기(DEC-091, world-baseline 「본편(매니저판) 이름 · 방송 세계」, con-05-debut-album §1-1).
// 회사 이름: 프롤로그에서 대표가 「아직 못 정했어」 → 보기 3 + 직접 쓰기. 그룹 이름: DAY 1에 매니저가 직접 씀(fixed4.ts).
// 팬덤명은 나중(BUZZ). 데뷔 뒤 단톡 그룹명 투표는 DEC-368로 뺌.
// 이름은 st.company.name · st.group.name에 넣는다 — 글 칸 {회사} · {그룹}이 이 값을 씀(chat · feed · incidents · activity).
// 화면 · 브라우저 API를 쓰지 않는다. 값은 config/rules.json naming(가안), 글은 data/naming.json(가안).
import namingJson from '../../data/naming.json';
import type { Rules } from './config';
import type { GameState } from './model';
import { render } from '../text/josa';

export interface NamingRules {
  maxLen: number;
  placeholder: { company: string; group: string };
}

/** 저장 칸(선택 — 저장 판 번호를 올리지 않음). */
export interface NamingState {
  company: boolean; // 회사 이름을 지었나
  group: boolean; // 그룹 이름을 지었나
  /** 팬덤 이름(DEC-117, 새 저장만 — 플레이어가 DAY 5에 지음). 없음 = 아직 안 지음(선택 칸) */
  fandomName?: string | null;
}

type NT = {
  company: { ceo: string[]; suggestions: string[]; after: string };
  group: { brief: string };
  errors: { empty: string; long: string; mark: string };
};
export const NAMING_TEXT = namingJson as unknown as NT;
const T = NAMING_TEXT;
const N = (R: Rules): NamingRules => R.naming;
const fill = (s: string, v: Record<string, string>) => render(s, v) ?? s.replace(/\{[^}]*\}/g, '');

export function ensureNaming(st: GameState): NamingState {
  return (st.naming ??= { company: false, group: false });
}

// ── 이름 검사 ───────────────────────────────────────
/** 막는 글자: 꺾쇠 · 중괄호 · 대괄호 · 세로줄(채팅 말풍선 나눔) · 역슬래시 · 백틱 · 제어 문자. */
const MARK = /[<>{}[\]|\\`]|[\u0000-\u001f\u007f]/;

/** 이름 다듬기 + 검사: 앞뒤 공백 빼고, 가운데 공백은 하나로. 1~maxLen글자. 기호는 막음. */
export function cleanName(raw: string, R: Rules): { ok: true; name: string } | { ok: false; error: string } {
  const name = String(raw ?? '').replace(/\s+/g, ' ').trim();
  if (!name) return { ok: false, error: T.errors.empty };
  if (MARK.test(name) || /https?:|www\./i.test(name)) return { ok: false, error: T.errors.mark };
  if ([...name].length > N(R).maxLen) return { ok: false, error: T.errors.long.replace('{n}', String(N(R).maxLen)) };
  return { ok: true, name };
}

// ── 회사 이름(프롤로그) ─────────────────────────────
/** 창업 판 시작: 이름 칸에 '짓기 전' 말을 넣음(시험 회사 · 시험조가 글에 나오지 않게). */
export function startNaming(st: GameState, R: Rules): void {
  st.company.name = N(R).placeholder.company;
  st.group.name = N(R).placeholder.group;
  st.naming = { company: false, group: false };
}

/** 회사 이름 정하기. 잘못된 이름이면 오류 글, 되면 null. */
export function nameCompany(st: GameState, raw: string, R: Rules): string | null {
  const c = cleanName(raw, R);
  if (!c.ok) return c.error;
  st.company.name = c.name;
  ensureNaming(st).company = true;
  return null;
}

// ── 그룹 이름(DAY 1 이름 짓기) ──────────────────────
/** 그룹 이름 정하기. 잘못된 이름이면 오류 글, 되면 null. */
export function nameGroup(st: GameState, raw: string, R: Rules): string | null {
  const c = cleanName(raw, R);
  if (!c.ok) return c.error;
  st.group.name = c.name;
  ensureNaming(st).group = true;
  const brief = fill(T.group.brief, { 그룹: c.name });
  st.briefing.push(brief);
  st.log.push({ day: st.day, minute: st.minute, eventId: `naming:group:${st.day}`, text: brief });
  return null;
}
