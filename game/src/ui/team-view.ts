// TEAM(DEC-201) 화면이 읽는 값. 상태를 읽기만 하고 저장 · 계산은 바꾸지 않는다. 숨김 값(기질 · 화법 · 포텐 · 콤비 · 크랙 · 충성)은 읽지 않는다.
import { memberBg, asMember } from './member-art';
import { dress, outfitArt, wornNow } from './wear';
import { cssUrl } from './Face';
import { WARDROBE } from '../core/wardrobe';
import { PRACTICE_BG } from './new-art';
import ui from '../../data/team-ui.json';
import { SKILLS, type GameState, type SkillId } from '../core/model';
import { R } from '../game';
import { points } from '../core/points';
import { gradeOfScore } from '../core/grade';
import { seenByDay } from '../core/replay';
import { tutScene, tutView } from '../core/tutscene';
import { lineCut } from './StoryArt';
import { hasArt } from '../art';
import { render } from '../text/josa';
import { sceneName, scenePlace } from './chapter';
import { skillDetail } from './practice-result';

export const TEAM = ui;
/** 글 틀 채우기(조사 처리 포함) */
export const fill = (tpl: string, vars: Record<string, string | number>): string => {
  const v = Object.fromEntries(Object.entries(vars).map(([k, x]) => [k, String(x)]));
  return render(tpl, v) ?? tpl.replace(/\{[^}]*\}/g, '').trim();
};

// ── 이번 달 ──────────────────────────────────────
export const monthStart = (s: GameState) => s.day - (s.day % R.idol.monthDays);
/** 이번 달이 시작할 때의 실력. 지난달 마지막 주 기록이 없으면 첫 주 기준, 그것도 없으면 null(늘어난 만큼을 보이지 않음). */
export function monthBase(s: GameState): Record<string, Record<SkillId, number>> | null {
  const start = monthStart(s);
  const mark = start > 0 ? s.growthMarks?.find((x) => x.day === start - 1) : undefined;
  if (mark) return mark.members;
  const base = s.opening?.baseline;
  return base && base.day >= start && base.day < s.day ? base.skills as Record<string, Record<SkillId, number>> : null;
}

export interface SkillGain { id: SkillId; grade: string; /** 화면 글 「E+」 */ mark: string; score: number; next: string | null; gap: number | null; gain: number; progress: number }
export function skillGains(s: GameState, id: string): SkillGain[] {
  const m = s.members.find((x) => x.id === id);
  if (!m) return [];
  const before = monthBase(s)?.[id];
  return SKILLS.map((k) => {
    const d = skillDetail(m.skills[k]);
    return {
      id: k, grade: d.grade, mark: d.mark, score: d.score, next: d.next, progress: d.progress,
      gap: d.target === null ? null : d.target - d.score,
      gain: before?.[k] === undefined ? 0 : d.score - points(before[k], R),
    };
  });
}
// ── 처음 보일 멤버 (DEC-248 · 373) ────────────────
const first = <T,>(list: T[], value: (x: T) => number): T | null =>
  list.reduce<T | null>((best, x) => (best === null || value(x) > value(best) ? x : best), null);
/** 이번 달 가장 많이 자란 실력. 자란 것이 없으면 null. */
export const mostGrown = (all: SkillGain[]): SkillGain | null => first(all.filter((x) => x.gain > 0), (x) => x.gain);
/** 처음 고를 멤버: 마지막에 본 사람, 없으면 이번 달 가장 많이 자란 사람(없으면 첫 사람). */
export function startMember(s: GameState, seen: string | null): string | null {
  if (seen && s.members.some((m) => m.id === seen)) return seen;
  return first(s.members, (m) => mostGrown(skillGains(s, m.id))?.gain ?? 0)?.id ?? null;
}

// ── 지나온 길 ────────────────────────────────────
export interface RoadCard { id: string; day: number; week: number; title: string; place: string; image: string }
/** 말하는 멤버에 맞춘 그림(원화 네 명만). 해금형 그림 · 아직 못 본 장면 원화는 쓰지 않음 */
const SOLO: Record<string, string[]> = {
  T01: ['art/link-live/T01.webp', 'art/story/T01-0.webp'], T02: ['art/link-live/T02.webp', 'art/story/T02-0.webp', 'art/story/T02-1.webp'],
  T03: ['art/link-live/T03.webp', 'art/story/T03-0.webp', 'art/story/T03-1.webp'], T20: ['art/link-live/T20.webp', 'art/story/T20-0.webp', 'art/story/T20-1.webp'],
};
const GROUP = ['w1-01', 'w1-11', 'w1-10', 'w1-02', 'w1-16'].map((k) => 'art/story/' + k + '.webp');
/** 장면의 그림: 그 장면의 원화 → 말하는 멤버(한 명 · 두 명 · 여럿). 앞 카드와 같은 그림은 피함 */
function sceneImage(id: string, lines: { who: string; text: string; was?: string }[], n: number, prev: string): string {
  for (const l of lines) {
    const cut = lineCut(id, l);
    const at = cut ? 'art/story/' + cut + '.webp' : '';
    if (at && at !== prev) return at;
  }
  const who = DRAWN.filter((x) => lines.some((l) => l.who === x));
  const pool = who.length === 1 ? SOLO[who[0]!]! : who.length === 2 ? [pairArt(who[0]!, who[1]!)!] : GROUP;
  for (const list of [pool, GROUP]) for (let i = 0; i < list.length; i++) {
    const at = list[(n + i) % list.length]!;
    if (at !== prev) return at;
  }
  return GROUP[0]!;
}
/** 본 장면만, 오래된 것부터. 못 본 장면은 제목 · 그림을 만들지 않는다. */
export function roadCards(s: GameState): RoadCard[] {
  const out: RoadCard[] = [];
  for (const d of seenByDay(s)) for (const id of d.ids) {
    const sc = tutScene(id);
    if (!sc) continue;
    const v = tutView(s, R, sc);
    const answers = v.choice?.options.find((o) => o.id === v.choice?.picked)?.lines ?? [];
    const title = sceneName(id), place = scenePlace(id);
    out.push({ id, day: d.day, week: Math.floor(d.day / 7) + 1, title, place: place === title ? '' : place,
      image: sceneImage(v.id, [...v.lines, ...answers, ...v.after], out.length, out.at(-1)?.image ?? '') });
  }
  return out;
}
/** 그 주에 실제로 기록된 등급 상승 */
export function weekRises(s: GameState, week: number) {
  const inWeek = (day: number) => Math.floor(day / 7) + 1 === week;
  const floors = R.notebook.skillGrade;
  return s.members.flatMap((m) => {
    const book = s.firstTakes?.[m.id];
    return [...book?.promotions ?? [], ...book?.later ?? []].filter((p) => inWeek(p.day))
      .map((p) => ({ member: m.id, name: m.name, skill: p.skill, from: gradeOfScore(p.before, floors), to: gradeOfScore(p.after, floors) }));
  });
}

/** 원화가 있는 첫 팀 네 명(art/link-live · art/story/pair-*). 이 폴더는 그림 목록(virtual:art)에 없어 이름으로 고름 */
const DRAWN = ['T01', 'T02', 'T03', 'T20'];
export const pairArt = (a: string, b: string): string | null => {
  const [x, y] = [a, b].sort();
  return DRAWN.includes(x!) && DRAWN.includes(y!) ? `art/story/pair-${x!.slice(1)}-${y!.slice(1)}.webp` : null;
};
export const bigArt = (id: string): string => (DRAWN.includes(id) ? `art/link-live/${id}.webp` : `roster/pixel/portrait/${id}.webp`);
/** 새 그림이 켜졌을 때 큰 그림의 값: 앞 겹은 팔짱까지 자른 반신, 뒤 겹(방)은 그대로. 꺼짐 = {}. */
export function bigLook(id: string): Record<string, string | number> {
  const [front, room] = bigLayers(id).map((p) => asMember(p));
  const m = memberBg(front!, 'arms');
  if (!m.backgroundImage) return {};
  if (!room) return m;
  return { ...m, backgroundImage: `${m.backgroundImage},${cssUrl(room)}`, backgroundSize: `${m.backgroundSize},cover`, backgroundPosition: `${m.backgroundPosition},center top`, backgroundRepeat: 'no-repeat' };
}
/** 멤버 크게 보기의 큰 그림: 처음 옷이면 손 내민 그림, 갈아입었으면 입힌 상반신 + 그 옷의 방. */
export function bigLayers(id: string): string[] {
  const worn = wornNow(id);
  if (worn === 'base') return [bigArt(id)];
  const room = WARDROBE.rooms[worn].art;
  return [outfitArt(id, worn, 'A1'), room === 'practice' ? PRACTICE_BG : room];
}
export const cardArt = (id: string): string => (hasArt(`roster/pixel/vn-1221/${id}.png`) ? dress(`roster/pixel/vn-1221/${id}.png`) : `roster/pixel/portrait/${id}.webp`);

// ── 화면 이동 ────────────────────────────────────
export type TeamPage = 'members' | 'rel' | 'road' | 'company';
export type TeamTo = 'members' | 'member' | 'rel' | 'road' | 'records' | 'manager' | 'company' | 'growth' | 'dorm' | 'pair';
/** 밖에서 TEAM의 한 화면을 여는 요청(n이 바뀔 때마다 새 요청) */
export interface TeamWant { n: number; to: TeamTo; id?: string }
export interface TeamView { page: TeamPage; k: string; id?: string }
export interface TeamNav { go: (k: string, id?: string, page?: TeamPage) => void; back: () => void }
export const rootView = (page: TeamPage): TeamView => ({ page, k: 'root' });
/** 밖에서 온 요청 → 화면 더미(맨 아래는 늘 그 갈래의 첫 화면) */
export function stackFor(w: TeamWant): TeamView[] {
  const at = (page: TeamPage, k?: string, id?: string) => k ? [rootView(page), { page, k, id }] : [rootView(page)];
  switch (w.to) {
    case 'member': return [{ page: 'members', k: 'root', id: w.id }]; // DEC-373 멤버 화면이 첫 화면
    case 'rel': return at('rel');
    case 'pair': return at('rel', w.id ? 'pair' : undefined, w.id); // DEC-369
    case 'road': case 'records': return at('road'); // DEC-249 「기록」은 사진 벽에 합침
    case 'manager': return at('company', 'desk');
    case 'company': return at('company');
    case 'growth': case 'dorm': return at('company', w.to); // DEC-239 회사 통장 「열기」. 시설도 「회사 성장」(DEC-383)
    default: return at('members');
  }
}

/** 화면 안에서 더 들어가기. 다른 갈래에서 멤버를 부르면 그 멤버 화면이 첫 화면(DEC-373: 같은 화면이 두 겹 쌓이지 않게). */
export function deeper(stack: TeamView[], k: string, id: string | undefined, page: TeamPage): TeamView[] {
  const here = stack[stack.length - 1]!.page;
  if (page === here) return [...stack, { page, k, id }];
  return page === 'members' && k === 'big' ? [{ page, k: 'root', id }] : [rootView(page), { page, k, id }];
}
