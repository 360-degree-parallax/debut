// DEC-220 활동기 화면: 팬사인회 쪽지 · 공개된 날. 화면이 띄울 것과 고른 것의 저장만 맡는다(판정 · 난수는 그대로).
import data from '../../data/activity-scenes.json';
import releaseCopy from '../../data/project-release.json';
import rules from '../../config/rules.json';
import { RULES, type Rules } from './config';
import { applyEvent } from './events';
import { note as mark } from './story-mark';
import type { GameState, Member, SkillId } from './model';

export const SCENES = data;
export type SignApproach = 'face' | 'video';
export interface FanNote { index: number; wants: string; text: string }
const noteKey = (day: number) => `fansign:note:${day}:`;

/** 오늘 팬사인회가 아직 시작 전이면 그 장면. 쪽지는 활동마다 24칸을 겹치지 않게 차례로. */
export function fansignScene(s: GameState) {
  const a = s.activity;
  if (!a || a.phase !== 'live' || (s.phase !== 'morning' && s.phase !== 'queue') || a.sched[s.day]?.pm?.task !== 'act_fansign') return;
  if (s.processed.includes('fansign:done:' + s.day) || s.processed.includes('fansign:ran:' + s.day)) return;
  if (s.running?.order.task === 'act_fansign' || !s.members.length) return;
  const all = SCENES.fansign.notes as [string, string][];
  const notes: FanNote[] = [0, 1, 2].map((k) => {
    const index = (a.fansigns * 3 + k) % all.length;
    return { index, wants: all[index]![0], text: all[index]![1] };
  });
  const given = s.processed.filter((x) => x.startsWith(noteKey(s.day))).length;
  return { day: s.day, notes, given, approach: a.sched[s.day]!.pm!.approach as SignApproach };
}

/** 대면 / 영상통화: 오늘 고정 일정의 방식만 바꾼다. */
export function setFansignApproach(s: GameState, approach: SignApproach): void {
  if (!fansignScene(s)) return;
  s.activity!.sched[s.day]!.pm!.approach = approach;
  const slot = s.hand?.slots.pm;
  if (slot?.type === 'fixed' && slot.task === 'act_fansign') slot.approach = approach;
  for (const q of s.queue) if (q.task === 'act_fansign') q.approach = approach;
  syncStudio(s, approach);
}

/** 이번 주 주간표에 복사된 오늘 팬사인회 칸도 같은 방식으로. 남겨 두면 회사 칸과 달라져 일정이 시작되지 않음. */
function syncStudio(s: GameState, approach: SignApproach): void {
  const w = s.studio, d = s.day % 7;
  if (!w || w.week !== Math.floor(s.day / 7)) return;
  const copies = [
    ...(w.day === s.day ? w.jobs : []), w.calendar[d], w.afternoons?.[d], ...(w.actual?.[d] ?? []),
    ...(w.detail?.day === s.day ? Object.values(w.detail.base) : []),
    ...['am', 'pm'].flatMap((half) => w.plan?.original[`${d}-${half}`] ?? []),
  ];
  for (const j of copies) if (j?.company && j.task === 'act_fansign') j.approach = approach;
}

/** 쪽지가 바라는 것과 가장 잘 맞는 멤버(화면에 표시하지 않음). */
export function fitFor(s: GameState, wants: string): string {
  const skill = (wants === 'talk' ? 'comm' : wants === 'visual' ? 'allure' : wants) as SkillId;
  const score = (m: Member) => m.skills[skill] ?? 0;
  return s.members.reduce((x, y) => (score(y) > score(x) ? y : x)).id;
}

export function reactionOf(member: string, fit: boolean): string {
  const R = SCENES.fansign.react as Record<string, string[]>;
  return (R[member] ?? R.default)![fit ? 0 : 1]!;
}

/** 쪽지를 건넴. 의욕만 조금(안 맞아도 벌 없음). 세 장을 다 주면 오늘 화면은 끝. */
export function giveNote(s: GameState, member: string, R: Rules = RULES) {
  const scene = fansignScene(s);
  if (!scene || scene.given >= 3 || !s.members.some((m) => m.id === member)) return;
  const note = scene.notes[scene.given]!;
  const fit = fitFor(s, note.wants) === member;
  const N = R.activity.fansignNote;
  const id = noteKey(s.day) + scene.given;
  applyEvent(s, { id: 'fansign:fx:' + s.day + ':' + scene.given, day: s.day, minute: s.minute, kind: 'fansign_note',
    deltas: [{ kind: 'state', member, stat: 'motivation', by: fit ? N.match : N.other }], contacts: [], memories: [] }, R);
  s.processed.push(id);
  // 만나는 방법은 첫 쪽지를 건네기 전까지 바꿀 수 있다
  if (!scene.given) { mark(s, R, 'FANSIGN/how', scene.approach, 'how'); mark(s, R, 'FANSIGN/how'); }
  mark(s, R, 'FANSIGN/' + note.wants, member, 'note'); mark(s, R, 'FANSIGN/' + note.wants);
  return { fit, line: reactionOf(member, fit) };
}

export function closeFansign(s: GameState): void {
  if (!s.processed.includes('fansign:done:' + s.day)) s.processed.push('fansign:done:' + s.day);
}

type Job = keyof typeof releaseCopy;
export type Tier = 'quiet' | 'solid' | 'hit';

/** 오늘(또는 어제 밤) 공개된 개인 활동 가운데 아직 안 본 것. */
export function releaseScene(s: GameState) {
  for (const row of s.processed) {
    if (!row.startsWith('releaseShow:')) continue;
    const rest = row.slice('releaseShow:'.length);
    const cut = rest.indexOf(':');
    const fans = Number(rest.slice(0, cut)), key = rest.slice(cut + 1);
    const [, , due, job, member, tier] = key.split(':') as [string, string, string, Job, string, Tier];
    if (Number(due) < s.day - 1 || s.processed.includes('releaseSeen:' + key)) continue;
    const m = s.members.find((x) => x.id === member);
    if (!m) continue;
    const lines = releaseCopy[job][tier].lines.map((t) => t.replaceAll('{이름}', () => m.name));
    const shotKey = `personal:field:${Number(due) - rules.notebook.personalSettlement.value.casting.release.delay[job]}:`;
    const choice = s.processed.find((x) => x.startsWith(shotKey))?.slice(shotKey.length);
    return { key, job, tier, member, name: m.name, fans, lines, choice };
  }
}
export function seeRelease(s: GameState, key: string): void {
  if (!s.processed.includes('releaseSeen:' + key)) s.processed.push('releaseSeen:' + key);
}

export const pendingScene = (s: GameState) => !!(releaseScene(s) || fansignScene(s));
