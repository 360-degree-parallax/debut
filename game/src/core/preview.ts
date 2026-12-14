// 하루 끝 「내일 예고」 한 줄(DEC-152 ②). 화면 · 브라우저 API · 난수를 쓰지 않는다.
// 엔진이 이미 아는 것(내일 평가 · 첫 7일 장면 · 멤버 사연 다음 단계 · 마감이 내일인 카드 · 사건 · 지친 멤버)을 사람 이름으로 보여 줌.
// 고르는 순서 = data/return-loop.json preview.priority(위에서 처음 있는 것). 없으면 fallback(아무 멤버).
// 글은 데이터 틀의 {이름} {시각}만 엔진이 채움. 숨김 값(관계 숫자 · 기질 · 확률)은 읽지도 않음(지침 「지친」 = 공개 체력 띠).
import { postLock } from './first-week08';
import rlJson from '../../data/return-loop.json';
import type { Rules } from './config';
import type { GameState } from './model';
import { band3 } from './relations';
import { hashStr } from './rng';
import { TS, scenesOn } from './tutscene';
import { render } from '../text/josa';

interface Slot { text: string; _todo?: string }
const D = (rlJson as unknown as { preview: { priority: string[]; who: Record<string, string>; templates: Record<string, Slot> } }).preview;

export interface Preview {
  /** 어느 후보가 골라졌나(priority의 값 또는 'fallback') */
  kind: string;
  text: string;
  /** 사람이 멤버면 그 id(아니면 null) */
  member: string | null;
}

interface Hit { name: string; member: string | null; time: number }
const clock = (min: number): string => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
const nameOf = (st: GameState, id: string | undefined): string | null => st.members.find((m) => m.id === id)?.name ?? null;

type Finder = (st: GameState, R: Rules, tomorrow: number) => Hit | null;
const FINDERS: Record<string, Finder> = {
  // 내일이 평가일(대표가 봄)
  checkpoint: (st, R, d) => (!st.checkpoint.done && st.checkpoint.day === d ? { name: D.who.checkpoint ?? '', member: null, time: R.dayStartMinute } : null),
  // 내일 첫 7일 장면(아침 장면 먼저, 없으면 밤 · 보고). 그 장면에 처음 말하는 멤버
  tutorial: (st, R, d) => {
    if (!scenesOn(st)) return null;
    const list = TS.scenes.filter((sc) => sc.day === d && (sc.slot === 'morning' || sc.slot === 'night' || sc.slot === 'report'));
    const sc = list.find((x) => x.slot === 'morning') ?? list[0];
    if (!sc) return null;
    const id = sc.lines.map((l) => l.who).find((w) => nameOf(st, w)) ?? sc.choice?.to;
    const nm = nameOf(st, id);
    if (!nm) return null;
    const m = /^(\d{1,2}):(\d{2})$/.exec(sc.time ?? '');
    return { name: nm, member: id!, time: m ? Number(m[1]) * 60 + Number(m[2]) : R.dayStartMinute };
  },
  // 멤버 사연(link-status)이 내일 다음 단계로 감
  linkBeat: (st, R, d) => {
    const a = Object.values(st.chat?.marcs ?? {}).filter((x) => !x.done && x.stage >= 1 && x.stage < 4 && x.next === d).sort((x, y) => x.id.localeCompare(y.id))[0];
    const nm = a && nameOf(st, a.member);
    return a && nm ? { name: nm, member: a.member, time: R.dayStartMinute } : null;
  },
  // 마감이 내일인 기회 · 급한 일 카드
  chanceCard: (st, R, d) => {
    const c = st.hand?.cards.find((x) => ((x.kind === 'chance' && !postLock(st)) || x.kind === 'urgent') && x.expires === d && nameOf(st, x.members[0]));
    return c ? { name: nameOf(st, c.members[0])!, member: c.members[0]!, time: R.dayStartMinute } : null;
  },
  // 마감이 내일인 열린 사건
  incident: (st, R, d) => {
    const i = st.incidents.find((x) => x.status === 'open' && Math.floor(x.deadline / 1440) === d && nameOf(st, x.members[0]));
    return i ? { name: nameOf(st, i.members[0])!, member: i.members[0]!, time: R.dayStartMinute } : null;
  },
  // 체력이 낮은(공개 띠 「낮음」) 멤버
  tired: (st, R) => {
    const m = st.members.find((x) => band3(x.state.stamina, R.bandEdges) === '낮음');
    return m ? { name: m.name, member: m.id, time: R.dayStartMinute } : null;
  },
};

/** 내일 예고 한 줄. 멤버가 없으면 null. */
export function tomorrowPreview(st: GameState, R: Rules): Preview | null {
  const d = st.day + 1;
  let kind = 'fallback';
  let hit: Hit | null = null;
  for (const k of D.priority) {
    hit = FINDERS[k]?.(st, R, d) ?? null;
    if (hit) { kind = k; break; }
  }
  if (!hit) {
    const m = st.members.length ? st.members[hashStr(`pv:${d}`) % st.members.length]! : null;
    if (!m) return null;
    hit = { name: m.name, member: m.id, time: R.dayStartMinute };
  }
  const tpl = D.templates[kind]?.text;
  if (!tpl) return null;
  const text = render(tpl, { 이름: hit.name, 시각: clock(hit.time) });
  return text ? { kind, text, member: hit.member } : null;
}
