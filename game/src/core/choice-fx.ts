// 답 하나에 문법으로 적은 지표({표승재::호감도+2, 신뢰도+1}). 적은 만큼 그대로 한 번만 오르내린다(0~100에서 멈춤).
import type { GameState } from './model';
import type { Rules } from './config';
import { REL_LABEL, STATE_LABEL } from './labels';
import { SKILL_NAME } from './manager';

/** who = 멤버 id · team(그룹) · manager(매니저) */
export interface ChoiceFx { who: string; key: string; by: number }
/** 바뀐 뒤 화면에 그릴 값. max가 없으면 100 */
export interface FxGauge { who: string; key: string; label: string; by: number; now: number; max?: number; /** 기록에 적을 이름 */ name?: string }
const MEMBERS: Record<string, string> = { 표승재: 'T01', 진태건: 'T02', 남도하: 'T03', 안준희: 'T20' };
const GROUP: Record<string, string> = { popularity: '인기', fandom: '팬덤', opinion: '여론' };
const LABELS: Record<string, string> = { ...REL_LABEL, ...STATE_LABEL, ...GROUP };
const KEY = Object.fromEntries([...Object.entries(LABELS), ...Object.entries(SKILL_NAME)].map(([k, v]) => [v, k]));
const nameOf = (who: string) => who === 'team' ? '그룹' : who === 'manager' ? '나' : Object.keys(MEMBERS).find((n) => MEMBERS[n] === who) ?? who;
export const fxLabel = (key: string) => LABELS[key] ?? SKILL_NAME[key] ?? key;

export function readFx(text: string): { label: string; fx: ChoiceFx[] } {
  const m = /^(.*?)\s*((?:\{[^{}]*::[^{}]*\}\s*)*)$/s.exec(text)!;
  const fx = [...m[2]!.matchAll(/\{(.+?)::([^{}]*)\}/g)].flatMap(([, who, rows]) => {
    const ids = who === '모두' ? Object.values(MEMBERS) : [who === '그룹' ? 'team' : who === '나' ? 'manager' : MEMBERS[who!]!];
    return [...rows!.matchAll(/([가-힣]+)\s*([+-]\d+(?:\.\d+)?)/g)].flatMap(([, k, n]) => ids.map((id) => ({ who: id, key: KEY[k!]!, by: Number(n) })));
  });
  return { label: m[1]!, fx };
}
export function fxText(fx: ChoiceFx[]): string {
  const by = new Map<string, string[]>();
  for (const x of fx) by.set(x.who, [...(by.get(x.who) ?? []), `${fxLabel(x.key)}${x.by > 0 ? '+' : ''}${x.by}`]);
  return [...by].map(([who, rows]) => `{${nameOf(who)}::${rows.join(', ')}}`).join('');
}

const cap = (n: number) => Math.round(Math.min(100, Math.max(0, n)) * 10) / 10;
/** 적힌 만큼 더하고, 실제로 바뀐 것만 돌려준다 */
export function payFx(st: GameState, fx: ChoiceFx[], R: Rules, label: string): FxGauge[] {
  const out: FxGauge[] = [];
  for (const { who, key, by } of fx) {
    const m = st.members.find((x) => x.id === who), rel = st.rel.mgr[who];
    if (who === 'manager') {
      st.manager.xp[key] = Math.max(0, (st.manager.xp[key] ?? 0) + by);
      out.push(gaugeOf(st, R, who, key, by)!);
      continue;
    }
    const box = (who === 'team' ? st.group : key in REL_LABEL ? rel : m?.state) as unknown as Record<string, number> | undefined;
    if (!box) continue;
    const was = box[key]!, now = cap(was + by);
    if (now === was) continue;
    box[key] = now;
    if (key === 'guard' && now > was) rel!.guardUpDay = st.day;
    if (key in REL_LABEL) (st.talk ??= { expDay: -1, expN: 0, paid: [], recent: {} }).recent[who] = { key: 'vn', label: label.length > R.talk.recentLabelMax ? label.slice(0, R.talk.recentLabelMax) + '…' : label, day: st.day };
    out.push(gaugeOf(st, R, who, key, Math.round((now - was) * 10) / 10)!);
  }
  return out;
}
export function gaugeOf(st: GameState, R: Rules, who: string, key: string, by: number): FxGauge | null {
  if (who === 'manager') {
    const now = st.manager.xp[key] ?? 0, max = R.skillLevels.find((x) => x > now) ?? R.skillLevels.at(-1) ?? now;
    return { who, key, label: fxLabel(key) + ' 경험', by, now, max: Math.max(max, 1) };
  }
  const now = who === 'team' ? (st.group as unknown as Record<string, number>)[key] : key in REL_LABEL ? st.rel.mgr[who]?.[key as keyof typeof REL_LABEL] : (st.members.find((x) => x.id === who)?.state as Record<string, number> | undefined)?.[key];
  return now === undefined ? null : { who, key, label: fxLabel(key), by, now: now as number };
}
