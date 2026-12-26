import { trackTitle } from './track-names';
// 신곡이 공개되는 날(DEC-351): 쇼케이스 결과 바로 앞의 「공개 전 라이브」. 화면 · 브라우저 API를 쓰지 않는다.
// 보여 주기만 함 — 팬 · 돈 · 호감도 · 시간은 하나도 안 바뀜. 고른 것만 activity.newsong에 적음(옛 저장 · 자동 진행은 없어도 그대로).
// 카드 · 팬 이름 · 답하는 멤버는 저장에서 늘 같게 뽑음(게임 난수 순서를 쓰지 않음).
import copy from '../../data/newsong-live.json';
import feed from '../../data/feed.json';
import scenes from '../../data/activity-scenes.json';
import { RULES, type Rules } from './config';
import { accountAt } from './fan-archive';
import { songDef } from './song';
import { planFor } from './team';
import type { GameState, Member, SkillId } from './model';
import { hashStr } from './rng';

export const NEWSONG = copy;
/** read = 고른 쪽지 번호(차례대로) · seen = 답을 보고 넘어간 수 · done = 공개까지 봄 */
export interface NewSongState { day: number; read: number[]; seen: number; done?: true }
export interface LiveCard { index: number; wants: string; text: string; nick: string }
export interface LiveAnswer { member: string; line: string; art: string | null }
export type LiveStep = 'pick' | 'answer' | 'open';
export const ROUNDS = 2;

const showcase = (s: GameState) => {
  const t = s.activity?.today;
  return t && t.day === s.day && t.kind === 'showcase' && t.step === 'live' ? t : null;
};
const saved = (s: GameState): NewSongState => (s.activity?.newsong?.day === s.day ? s.activity.newsong : { day: s.day, read: [], seen: 0 });
const seed = (s: GameState) => `${s.activity!.seed}:newsong:${s.activity!.cycle}`;
const byHash = <T,>(list: readonly T[], key: (x: T) => string) => [...list].sort((a, b) => hashStr(key(a)) - hashStr(key(b)));

/** 종류가 서로 다른 쪽지 네 장 + 질문한 팬. */
export function liveCards(s: GameState): LiveCard[] {
  const notes = scenes.fansign.notes as [string, string][];
  const gone = new Set((s.feed?.fans ?? []).filter((f) => f.stage === 'away').map((f) => f.id));
  const nicks = byHash(feed.fans.filter((f) => f.nick !== '.' && !gone.has(f.id)), (f) => `${seed(s)}:fan:${f.id}`).map((f) => accountAt(s, f.id)?.nick ?? f.nick);
  const kinds = new Set<string>(), out: LiveCard[] = [];
  for (const index of byHash(copy.notes, (i) => `${seed(s)}:note:${i}`)) {
    const [wants, text] = notes[index]!;
    if (kinds.has(wants)) continue;
    kinds.add(wants);
    out.push({ index, wants, text, nick: nicks[out.length % Math.max(1, nicks.length)] ?? '' });
    if (out.length === 4) break;
  }
  return out;
}

/** 그 종류의 공개 능력이 가장 높은 멤버(talk는 의욕). */
function bestFor(members: Member[], wants: string): Member {
  const skill = (wants === 'visual' ? 'allure' : wants) as SkillId;
  const score = (m: Member) => (wants === 'talk' ? m.state.motivation : m.skills[skill] ?? 0);
  return members.reduce((x, y) => (score(y) > score(x) ? y : x));
}

/** 고른 쪽지마다 답하는 멤버 · 글 · 그림. 두 번째는 첫 번째와 다른 멤버. */
export function liveAnswers(s: GameState, read: readonly number[] = saved(s).read): LiveAnswer[] {
  const notes = scenes.fansign.notes as [string, string][];
  const react = scenes.fansign.react as Record<string, string[]>;
  const art = copy.art as Record<string, Record<string, string>>;
  const used = new Set<string>();
  return read.map((index, i) => {
    const wants = notes[index]![0];
    const rest = s.members.filter((m) => !used.has(m.id));
    const m = bestFor(rest.length ? rest : s.members, wants);
    used.add(m.id);
    const lines = react[m.id] ?? react.default!;
    // 팬사인회 자리를 말하지 않는 쪽 글을 data의 say에서 고름(멤버가 서로 달라 두 글도 다름)
    const pick = (copy.say as Record<string, number>)[m.id];
    const line = lines[pick ?? i % lines.length]!;
    return { member: m.id, line, art: art[m.id]?.[wants] ?? null };
  });
}

/** 지금 띄울 장면. 쇼케이스 결과 앞이 아니면 · 이미 봤으면 null. */
export function liveView(s: GameState): { step: LiveStep; read: number[]; cards: LiveCard[] } | null {
  if (!showcase(s) || !s.members.length) return null;
  const st = saved(s);
  if (st.done) return null;
  const step: LiveStep = st.read.length > st.seen ? 'answer' : st.seen >= ROUNDS ? 'open' : 'pick';
  return { step, read: st.read, cards: liveCards(s) };
}

const keep = (s: GameState, next: NewSongState) => { s.activity!.newsong = next; };
export function readChat(s: GameState, index: number): boolean {
  const v = liveView(s);
  if (v?.step !== 'pick' || v.read.includes(index) || !v.cards.some((c) => c.index === index)) return false;
  keep(s, { ...saved(s), read: [...v.read, index] });
  return true;
}
export function nextChat(s: GameState): void {
  if (liveView(s)?.step === 'answer') keep(s, { ...saved(s), seen: saved(s).seen + 1 });
}
export function closeLive(s: GameState): void {
  if (liveView(s)?.step === 'open') keep(s, { ...saved(s), done: true });
}

/** 화면에 보일 시청자 · 하트 수(공개 값인 팬덤에서 계산, 어디에도 안 쌓임). stage 0 = 고르기 전, 1 · 2 = 답 뒤, 3 = 공개. */
export function liveCount(s: GameState, stage: number, R: Rules = RULES): { viewers: number; hearts: number } {
  const K = R.activity.newsong;
  const i = Math.max(0, Math.min(K.grow.length - 1, stage));
  const viewers = Math.round((K.base + Math.max(0, s.group.fandom) * K.perFandom) * K.grow[i]! / 10) * 10;
  return { viewers, hearts: Math.round(viewers * K.heartRate[i]! / 10) * 10 };
}

/** 그 앨범의 실제 곡 이름: 데뷔는 고른 데뷔곡, 컴백은 타이틀곡 우선. */
export function liveSong(s: GameState): string {
  const a = s.activity!;
  const debut = !a.records.length ? songDef(s.song?.picked)?.title : undefined;
  const album = s.albumShelf?.find((x) => x.day === a.comeback && x.kind !== 'member') ?? (a.comeback === null ? undefined : planFor(s,a.comeback)?.album);
  return debut ?? trackTitle(album,'t1') ?? album?.name ?? (a.records.length ? '새 노래' : '데뷔곡');
}
