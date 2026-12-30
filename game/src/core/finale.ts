// DEC-222 마무리 화면의 순서와 보여 줄 것: 1주년(거리 화면 → 첫날과 오늘) → 졸업 날(걸어온 길 → 표)
// → 마지막 무대 → 끝(사진 → 퇴사 예정일). 수치는 바꾸지 않는다. 화면 · 브라우저 API를 쓰지 않는다.
import { note } from './story-mark';
import team from '../../data/first-cast.json';
import bye from '../../data/friday-bye.json';
import text from '../../data/finale.json';
import type { Rules } from './config';
import type { GameState } from './model';
import { annualDue } from './career-history';
import { concert, confirmGraduation } from './group-level';
import { fixEnd, hasWays, nextEnd } from './path-end';
import { availableSong, bookmark, newReading } from './one-song';

export const FINALE = text;
export type PhotoPick = 'together' | 'shoot';
export type GradStep = 'road' | 'song' | 'stage' | 'photo' | 'path' | 'date';
export interface FinaleState { year?: 'days'; grad?: Exclude<GradStep, 'road'>; photo?: PhotoPick }

/** 4인 확정 구성 그대로인가. 네 사람이 다 나오는 그림은 이때만 쓴다. */
export function fullTeam(s: GameState): boolean {
  const ids = team.assignment.members;
  return s.members.length === ids.length && ids.every((id) => s.members.some((m) => m.id === id));
}

// ── 1주년 ───────────────────────────────────────────────
export function yearView(s: GameState, R: Rules) {
  const y = s.annual!;
  const fans = y.net != null && y.net > 0 ? y.net : null;
  const { street, poster } = R.finale.screenFans;
  const place: 'street' | 'poster' | 'cup' = fans == null ? 'cup' : fans >= street ? 'street' : fans >= poster ? 'poster' : 'cup';
  return { fans, place, best: y.best, prizes: y.prizes };
}
export interface CompareRow { id: string; name: string; today: string; first: string; practice?: number; stage?: number; rise?: number }
/** 첫날과 오늘: 남아 있고 두 그림이 다 있는 멤버만. 날짜는 결산 마감 전의 것. */
export function compareRows(s: GameState): CompareRow[] {
  const end = s.annual?.day ?? s.day;
  const art = FINALE.compare as unknown as Record<string, { today: string; first: string }>;
  const day = (p?: { day: number }) => (p && p.day < end ? p.day : undefined);
  return s.members.flatMap((m) => {
    const a = art[m.id];
    if (!a) return [];
    const b = s.firstTakes?.[m.id];
    return [{ id: m.id, name: m.name, ...a, practice: day(b?.practice), stage: day(b?.stage), rise: day(b?.promotions[0]) }];
  });
}
export function yearShown(s: GameState): void {
  if (annualDue(s)) (s.finale ??= {}).year = 'days';
}

// ── 졸업 날 ─────────────────────────────────────────────
/** 졸업 흐름의 지금 화면. 'song'은 〈한 곡만요〉가 열려 있는 동안(그 화면이 대신 그려짐). */
export function gradStep(s: GameState, R: Rules): GradStep | undefined {
  if (!concert(s, R)) return;
  const at = s.finale?.grad;
  if (!at) return 'road';
  if (at !== 'song') return at;
  if (s.encoreOpen && bookmark(s)) return 'song';
  // 끝까지 읽었으면 그 본 무대가 마지막 무대였음. 도중에 닫았으면 객석 화면을 지나감
  return bookmark(s)?.done ? 'photo' : 'stage';
}
/** 「마지막 무대로」: 4인 확정 구성이고 안 읽었으면 〈한 곡만요〉, 아니면 객석 화면. */
export function toStage(s: GameState, R: Rules): void {
  const c = concert(s, R);
  if (!c || s.finale?.grad) return;
  const f = (s.finale ??= {});
  if (availableSong(s, R) && !bookmark(s)?.done) {
    if (!bookmark(s)) s.oneSong = newReading(s, c.venue);
    s.encoreOpen = true;
    f.grad = 'song';
  } else f.grad = 'stage';
}
export function toPhoto(s: GameState, R: Rules): void {
  const at = gradStep(s, R);
  if (at === 'stage') s.finale!.grad = 'photo';
}
export function takePhoto(s: GameState, R: Rules, pick: PhotoPick): void {
  if (gradStep(s, R) !== 'photo') return;
  s.finale = { ...s.finale, grad: fullTeam(s) && hasWays(s) ? 'path' : 'date', photo: pick };
  note(s, R, 'END/photo', pick); note(s, R, 'END/photo');
}
/** 마지막 질문의 답. 분야나 특별 제안을 정하면 한 번만 굳고, 「평소처럼」이면 그대로 퇴사 예정일로 간다 */
export function answerPath(s: GameState, R: Rules, pick?: string): void {
  if (gradStep(s, R) !== 'path' || s.path?.end) return;
  if (pick === undefined) s.finale!.grad = 'date'; else if (!fixEnd(s, pick)) return;
  const t4 = s.opening?.t4; // 여기서 물은 것을 졸업 뒤의 108주 장면이 또 묻지 않게
  if (t4) (t4.flags ??= {})['main:w108'] = '1';
}
/** 팀 결과 → 네 사람 → 나의 후일담 → 퇴사 예정일 */
export function turnPath(s: GameState, R: Rules): void {
  if (gradStep(s, R) !== 'path' || !s.path?.end) return;
  nextEnd(s);
  if (s.path.end.step === 'done') s.finale!.grad = 'date';
}
/** 「아직 비워 두기」: 졸업을 기록하고 3년 차로. */
export function stayBlank(s: GameState, R: Rules): void {
  if (gradStep(s, R) !== 'date' || !confirmGraduation(s, R)) return;
  delete s.finale!.grad;
  note(s, R, 'END/date', 'stay', 'bubbles'); note(s, R, 'END/date');
}

export interface RoadEvent { key: 'debut' | 'win' | 'prize' | 'dinner' | 'annual'; day: number; note: string }
/** 길에 올릴 수 있는 기록. 실제로 겪은 일만 · 앞에 둔 것이 먼저 뽑힘. */
export function roadEvents(s: GameState): RoadEvent[] {
  const out: RoadEvent[] = [];
  const debut = s.company.debutDay;
  if (debut != null) out.push({ key: 'debut', day: debut, note: s.group.name });
  const a = s.activity;
  const win = a?.ranks.find((r) => r.win)?.day ?? a?.records.find((r) => r.bestRank === 1)?.end;
  if (win != null) out.push({ key: 'win', day: win, note: s.group.name });
  const prize = a?.awards.find((r) => r.prize);
  if (prize) out.push({ key: 'prize', day: prize.day, note: prize.award + ' · ' + prize.prize });
  for (const id of s.processed) {
    const m = /^d(\d+):care_dinner\./.exec(id);
    if (m) { out.push({ key: 'dinner', day: Number(m[1]), note: '' }); break; }
  }
  if (s.annual?.read) out.push({ key: 'annual', day: s.annual.day, note: s.annual.name });
  return out;
}

export type DateSeen = 'broadcast' | 'opened' | 'none';
/** 퇴사 예정일 칸을 어디까지 읽었는지: 12주 합격 끝 줄(첫 방송 보고 쓰기로) · 달력이 뜬 장면 · 안 봄. */
export function dateSeen(s: GameState): DateSeen {
  const f = s.opening?.t4?.flags ?? {};
  if (f['main:w12'] && f['answer:seat'] !== undefined) return 'broadcast';
  return f['main:w12'] || f['resume:seen'] ? 'opened' : 'none';
}
/** 퇴사 예정일 화면의 말풍선: 금요일 인사 원고 가운데 때를 가리지 않는 줄의 첫 문장. 남은 멤버 셋까지. */
export function dateBubbles(s: GameState): { id: string; line: string }[] {
  const lines = bye.bye as unknown as Record<string, { when: string; text: string[] }[]>;
  return FINALE.bubbles.flatMap(({ member, index }) => {
    const line = s.members.some((m) => m.id === member) ? lines[member]?.filter((x) => x.when === 'any')[index]?.text[0] : undefined;
    return line ? [{ id: member, line }] : [];
  }).slice(0, 3);
}
