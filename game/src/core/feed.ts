import {entrusted,safeDraft} from './life/delegate'
import {logWork} from './life/workload'
import {doorState} from './door-story';
import {publishPair,reviewAnswer,personalDraft} from './first-team-stories';
import { debutTitle, trackLabel } from './track-names';
import {accountAt,profileArchive,rememberPublic} from './fan-archive';
import {earlyPulse,earlyThreads,eligible,publicIntro} from './early-pulse';
import {secondMonth} from './contact-flow';
import {publicStories} from './contact-posts';
import {nextFreePost,logKey} from './free-contacts';
import {pickFanLife,rememberFanLife} from './fan-life';
import {filmOriginal,filmLabel,filmLines,filmVer,syncWatch,FILM_VERS} from './fan-watch';
import {greetingDay} from './weekly-prologue';
import {lineAuthor,clips,extras,hasClip,identity,namedLine,publicName,releaseStories} from './pulseStories';
import { ensureBook } from "./todo";
import {releasePersonal,reviewPersonal,type Publish} from './personal-pulse';
import {rush} from './rush';
import {friday,notifyFriday} from './day5';
import {fridayStory} from './tutorial-b';
import {ensureChat} from './chat';
import {RULES} from './config';
import {pulseLock,firstWeekend,introReady,introCopy,materialLabel} from './first-week08';
// SNS · 팬 반응(DEC-087, 08-spec/systems/con-05-sns.md). 화면 · 브라우저 API를 쓰지 않는다.
// PULSE(공개 · 글 세 종류: 공식 · 멤버 · 팬 계정) · BUZZ(팬 커뮤니티: 핫게 · 실시간 키워드) · 팬 계정 8(숨은 마음).
// - 숫자(좋아요 · 댓글 · 추천)는 난수가 아니라 상태에서 계산: 팔로워(팬덤 · 인기) × 시각 배율 × 여론 배율 × 그날 화제.
//   올린 때 최종값을 계산해 두고 '공개 직후 몰림 → 하루 뒤 고정' 곡선으로 보여 줌(feed.curve).
// - 글 고르기는 st.rng를 쓰지 않고 해시(hashStr)로 — 다른 엔진의 난수 순서를 바꾸지 않음.
// - 같은 사건이 PULSE(글) · BUZZ(해석 제목) · LINK(사적 씨앗 줄)에 다르게 남음: FeedSignal. 채팅 엔진은 feedSignals()를 읽음.
// - 숨김 값(관계 숫자 · 팬 계정 마음)은 view 함수 밖으로 나가지 않는다.
import { dueTeasers, markPublished } from './teaser-plan';
import { lockTeaserScene, takeAlbumDraft } from './album-aim';
import { planFor } from './team';
import threadData from '../../data/buzz-threads.json';
import feedJson from '../../data/feed.json';
import BONUS from '../../data/pulse-bonus.json';
import SOURCES from '../../data/review-sources.json';
import type { Rules } from './config';
import { applyEvent, type Delta } from './events';
import { addMemory } from './memory';
import { dueOf, incidentDef } from './incidents';
import type { BuzzPost, BuzzTag, FanAccount, FanStage, FeedPost, FeedSignal, FeedSrc, FeedState, FeedTask, GameState, Member, Message, PostKind, PostSubjects } from './model';
import { featureOpen } from './opening';
import { hashStr } from './rng';
import { fixedRival } from './rival';
import { phaseFits } from './story-phase';
import { hasChoiceFx, note, open, when } from './story-mark';
import { taskDef, type TaskResult } from './tasks';
import { chooseCut, cutById, cuts } from './pulsePhotos';
import { render } from '../text/josa';

export type TimeId = 'morning' | 'evening' | 'night';
export type ToneId = 'bright' | 'plain' | 'update';
export type DraftChoice = 'ok' | 'fix' | 'block';
export type TrollChoice = 'ignore' | 'notice' | 'legal'; // 신고 · 차단(report)은 2026-12-17 삭제: 기력 비용이 빠져 무시보다 손해 없이 낫기만 했음(DEC-177)

export interface FeedRules {
  personal:{start:number;contactEvery:number;replyGap:number;quoteGap:number;followGap:number};
  photoInterval: number;
  perDay: { min: number; max: number; official: number; member: [number, number]; fan: [number, number] };
  hot: number;
  keywords: [number, number];
  followers: { base: number; perFandom: number; perPopularity: number };
  memberFollowers: { base: number; span: number; half: number; postWeight: number; offset: number };
  likeRate: Record<PostKind, number>;
  commentRate: number;
  times: Record<TimeId, { minute: number; mult: number; label: string }>;
  opinionMult: { mid: number; perPoint: number; min: number; max: number };
  heat: { perSignal: number; max: number };
  tone: Record<ToneId, { mult: number; label: string }>;
  tired: { stamina: number; mental: number; mult: number };
  curve: { hours: number; power: number };
  buzz: { base: number; perFandom: number; perPopularity: number; tag: Record<BuzzTag, number>; criticPerOpinion: number };
  official: { good: { fandom: number; popularity: number }; tiredBright: { opinion: number }; tiredUpdate: { opinion: number } };
  /** DEC-219 첫 기사 사진: 공식 글 좋은 반응(official.good)을 한 번. mult = 좋아요 배율 */
  article: { mult: number };
  review: {
    draftEveryDays: number; okRapport: number; okChemi: number; fixRapport: number; fixPopularity: number; okPopularity: number; streakPhotos: number; blockGuard: number; blockGuardPerRecent: number;
    blockMotivation: number; censorBlocks: number; censorWindow: number; censorOpinion: number; riskyOpinion: number; riskyMental: number; autoOpinionMult?: number;
  };
  troll: {
    startDay: number; everyDays: number; opinionBelow: number; popularityAtLeast: number; ignoreOpinion: number; noticeOpinion: number;
    legalCost: number; legalOpinion: number; legalMental: number; tellMental: number;
    tellRapport: number; findAfterDays: number; foundMental: number; foundGuard: number;
  };
  fans: { moodStart: number; core: number; quiet: number; away: number; lifeEvery: number; lifeDays: [number, number]; drift: number };
  rival: { debutDay: number; everyDays: number };
  keep: { posts: number; buzz: number; signals: number; notes: number };
}

interface FanDef {
  id: string; type: string; nick: string; handle: string; /** 소개 한 줄(자리글 · Codex) */ bio?: string; posts: string[];
  quietLine: string; backLine: string; awayLine: string; coreLine: string;
  life: string[]; moods: Record<string, number>; start?: number;
}
interface FeedData {
  reporter: string; rivalCompany: string; shows: string[]; rivalGroups: string[];
  photos: { group: string; task: string; member: string };
  official: Record<ToneId, string[]>;
  comments: Record<string, string[][]>;
  drafts: { topic?: string; member?: string; text: string; fixed: string; risky: boolean; why?: string }[];
  fans: FanDef[];
  buzz: { on: string; tag: BuzzTag; title: string }[];
  keywords: Record<string, string>;
  trolls: { text: string; rumor: boolean }[];
  news: Record<string, string>;
  link: Record<string, string>;
  /** DEC-119: 네 명 합동 연습 팀 반응 글(새 저장만). ids = 댓글 줄마다 뜻 id(사건 조건이 읽음, lines와 같은 순서) */
  team: { photo: string; post: string; lines: string[]; ids?: string[] };
}
export const FEED_DATA = feedJson as unknown as FeedData;
const D = FEED_DATA;
export const bibleEntry = (id?:string) => feedJson.bible.find(b=>b.id===id);
export function approvedRevision(id?:string) {
  const original=cutById(id), safe=cutById(id+'-fixed');
  return original && safe && safe.member===original.member && safe.preview &&
    (safe.paid ? safe.product&&!safe.original : safe.original) ? safe : undefined;
}
export const fanDef = (id: string) => D.fans.find((f) => f.id === id);
export const TROLL_LABEL: Record<TrollChoice, string> = { ignore: '무시한다', notice: '공지를 낸다', legal: '법적 대응한다' };
export const DRAFT_LABEL: Record<DraftChoice, string> = { ok: '그대로 올리게 한다', fix: '고쳐서 올리게 한다', block: '막는다' };

// ── 기본 ────────────────────────────────────────────
const abs = (st: GameState) => st.day * 1440 + st.minute;
/** 판마다 다른 글 고르기: 처음 만들 때의 난수 상태(salt)를 섞음(st.rng를 진행시키지 않음). */
const seedKey = (st: GameState) => `${st.feed?.salt ?? 0}|${st.group.name}|${st.members.map((m) => m.id).join(',')}`;
const hpick = <T>(arr: T[], key: string): T => arr[hashStr(key) % arr.length]!;
const nameOf = (st: GameState, id: string) => st.members.find((m) => m.id === id)?.name ?? '';

export function freshFeed(st: GameState, R: Rules): FeedState {
  const F = R.feed.fans;
  return {
    seq: 0, salt: st.rng >>> 0, posts: [], buzz: [],
    fans: D.fans.map((f) => ({ id: f.id, mood: f.start ?? (f.type === '관찰자' ? F.moodStart - 15 : F.moodStart), stage: 'steady', busyUntil: null, busyWhy: 0, fav: false, lastDay: null })),
    officialDay: null, blocks: [], tasks: [], hidden: [], signals: [], notes: [], badge: 0,
    lastNight: null, lastDraft: null, lastTroll: null, rival: null,
  };
}
export function ensureFeed(st: GameState, R: Rules): FeedState {
  return (st.feed ??= freshFeed(st, R));
}

/** 소식 탭 PULSE · BUZZ가 열렸는지: 멤버가 있고 첫 주 단톡이 열리는 날부터(창업 판). */
export const pulseReadable = (s:GameState,R:Rules) => feedOpen(s,R) || (!!s.firstWeek08 && s.opening?.stage==='play' && !pulseLock(s));
export const reviewOpen = (s:GameState,R:Rules) => feedOpen(s,R) && !firstWeekend(s);
export function feedOpen(st: GameState, R: Rules): boolean {
  return st.members.length > 0 && featureOpen(st, 'social', R);
}

/** 라이벌(DEC-089 · 091): 셀렉에서 못 고른 사람 · 놓친 후보가 노바 레이블에서 데뷔. 이름만 씀. */
function rivalOf(st: GameState, fs: FeedState, R?: Rules): FeedState['rival'] {
  if (fs.rival) return fs.rival;
  const fx = R ? fixedRival(st, R) : null; // 새 저장(DEC-117): 라이벌 = NHF(정해진 명단)
  if (fx) {
    fs.rival = { name: fx.name, members: fx.members.slice(0, 3), debuted: null, last: null };
    return fs.rival;
  }
  const out = (st.otherCompany ?? []).filter((o) => o.why !== '데뷔조 탈락').map((o) => o.name).slice(0, 3);
  fs.rival = { name: hpick(D.rivalGroups, `${seedKey(st)}|rival`), members: out, debuted: null, last: null };
  return fs.rival;
}

/** 글 칸 채우기. 없는 칸은 그룹 이름 등으로 메움. */
function vars(st: GameState, member: string | null, extra: Record<string, string> = {}): Record<string, string> {
  const fs = st.feed;
  const rv = fs?.rival;
  const name = member ? nameOf(st, member) : '';
  const group = st.group.name || '우리 팀';
  return {
    그룹: group, 팬덤: st.naming?.fandomName || '팬', 회사: st.company.name || '회사', 이름: name || group,
    라이벌: rv?.name ?? D.rivalGroups[0]!, 라이벌회사: D.rivalCompany, 라이벌멤버: rv?.members[0] ?? '그 연습생',
    기자: D.reporter, 무대: hpick(D.shows, `${st.day}|${member ?? ''}`), 업무: '연습', ...extra,
  };
}
const fill = (t: string, v: Record<string, string>) => render(t, v) ?? t.replace(/\{[^}]*\}/g, '').trim();

// ── 숫자(상태에서 계산) ───────────────────────────────
export function followers(st: GameState, R: Rules): number {
  const f = R.feed.followers;
  return Math.round(f.base + st.group.fandom * f.perFandom + st.group.popularity * f.perPopularity);
}
export function opinionMult(st: GameState, R: Rules): number {
  const o = R.feed.opinionMult;
  return Math.max(o.min, Math.min(o.max, 1 + (st.group.opinion - o.mid) * o.perPoint));
}
/** 그날 화제 = 1 + 그날 신호 수 × perSignal(최대 max). */
export function heat(st: GameState, R: Rules, day = st.day): number {
  const n = (st.feed?.signals ?? []).filter((s) => s.day === day).length;
  return Math.min(R.feed.heat.max, 1 + n * R.feed.heat.perSignal);
}
/** 공개 직후 몰리고 hours 뒤 고정. elapsed(분)가 음수면 0(예약 글). */
export function curve(elapsedMin: number, R: Rules): number {
  const c = R.feed.curve;
  if (elapsedMin <= 0) return 0;
  const t = Math.min(1, elapsedMin / (c.hours * 60));
  return 1 - Math.pow(1 - t, c.power);
}
export const shown = (final: number, at: number, now: number, R: Rules) => Math.round(final * curve(now - at, R));
/** 글에 지금 보이는 반응 수. 결과 화면에서 이미 다 본 글(settled)은 그 수 그대로. */
export const reactions = (p: FeedPost, key: 'likes' | 'comments', now: number, R: Rules) => p.settled && now >= p.at ? p[key] : shown(p[key], p.at, now, R);
export const frozen = (at: number, now: number, R: Rules) => now - at >= R.feed.curve.hours * 60;

function likesFor(st: GameState, R: Rules, kind: PostKind, mult: number, day = st.day): number {
  return Math.max(1, Math.round(followers(st, R) * R.feed.likeRate[kind] * opinionMult(st, R) * heat(st, R, day) * mult));
}
function buzzUp(st: GameState, R: Rules, tag: BuzzTag, day = st.day): number {
  const B = R.feed.buzz;
  const critic = tag === '비판' ? 1 + Math.max(0, 50 - st.group.opinion) * B.criticPerOpinion : 1;
  return Math.max(1, Math.round((B.base + st.group.fandom * B.perFandom + st.group.popularity * B.perPopularity) * B.tag[tag] * critic * heat(st, R, day)));
}
export function isTired(m: Member | undefined, R: Rules): boolean {
  return !!m && (m.state.stamina < R.feed.tired.stamina || m.state.mental < R.feed.tired.mental);
}

// ── 글 · 신호 만들기 ───────────────────────────────────
function trim<T>(arr: T[], n: number) { if (arr.length > n) arr.splice(0, arr.length - n); }

/** 댓글은 베껴 둔다. 나중에 달리는 댓글이 원고 목록에 붙어 다음 새 게임까지 따라가지 않게 */
function addPost(st: GameState, R: Rules, p: Omit<FeedPost, 'id' | 'comments'>): FeedPost {
  const fs = ensureFeed(st, R);
  const post: FeedPost = { ...p, lines: [...p.lines], id: `p${fs.seq++}`, comments: Math.round(p.likes * R.feed.commentRate) };
  if(post.kind==='fan'){
    const account=accountAt(st,identity(st,post),post.at);
    if(account)post.byline={name:account.nick,handle:account.handle};
  }
  fs.posts.push(post);
  // Keep published personal photos from older saves when the rolling feed drops them.
  const oldest=fs.posts[0];
  if(fs.personal && fs.posts.length>R.feed.keep.posts && oldest && ((oldest.kind==='member' && oldest.personalId && oldest.attachment) || (oldest.kind==='official' && oldest.photo==='단체 연습 영상')) && !oldest.rx?.pending && oldest.at<=abs(st)){
    (fs.personal.archive??={})[oldest.id]=oldest;
  }
  // 밀려나는 공식 · 멤버 글은 수만 남김(글 수 · 멤버 팔로워가 이유 없이 줄지 않게).
  for (const old of fs.posts.slice(0, Math.max(0, fs.posts.length - R.feed.keep.posts))) {
    if (old.kind === 'fan' || old.rx?.pending || old.at > abs(st)) continue;
    const r = ((fs.reach ??= {})[old.kind === 'member' ? old.author : 'official'] ??= { posts: 0, likes: 0 });
    r.posts += 1; r.likes += old.likes;
  }
  trim(fs.posts, R.feed.keep.posts);
  return post;
}
/** 이벤트 툴에서 만든 글: 첫 줄이 멤버의 글, 나머지가 댓글. 떠난 멤버의 글은 올라가지 않는다 */
export function postEvent(st: GameState, R: Rules, [first, ...rest]: { who: string; name: string; text: string }[]): void {
  if (!first || !st.members.some((m) => m.id === first.who)) return;
  const at = abs(st);
  addPost(st, R, { at, kind: 'member', author: first.who, photo: null, text: first.text, likes: likesFor(st, R, 'member', 1), signal: null,
    lines: rest.map((r) => (r.name ? r.name + '　' : '') + r.text), replyAt: rest.map(() => at) });
}
type ThreadCopy = { body:string; replies:string[]; after?:string };
const threads: Record<string,ThreadCopy> = threadData;

function addBuzz(st: GameState, R: Rules, tag: BuzzTag, title: string, signal: string | null, at = abs(st), template?: string): BuzzPost {
  const fs = ensureFeed(st, R);
  const b: BuzzPost = { id: `b${fs.seq++}`, at, tag, title, up: buzzUp(st, R, tag, Math.floor(at / 1440)), signal, template };
  fs.buzz.push(b);
  trim(fs.buzz, R.feed.keep.buzz);
  return b;
}
function news(st: GameState, key: string, member: string | null, extra: Record<string, string> = {}) {
  const t = D.news[key];
  if (!t) return;
  const id = `feed:news:${key}:d${st.day}`;
  if (st.inbox.some((m) => m.id === id)) return;
  if(key==='rival_debut'&&st.opening?.flow==='fixed4'&&st.inbox.some(m=>m.id.endsWith(':act:nova')))return;
  st.inbox.push({ id, day: st.day, minute: st.minute, channel: 'news', from: 'system', to: 'manager', text: fill(t, vars(st, member, extra)), read: false });
}

/**
 * 사건 신호 하나: BUZZ 글(틀이 있으면) + LINK 씨앗 줄을 함께 남김. 같은 id는 한 번만.
 * 돌려주는 값은 새로 만든 신호(이미 있으면 null).
 */
/** 신호 고유 id(글의 sigId와 같은 값). 같은 날 · 같은 종류 · 같은 사람이면 같음. */
export const sigIdOf = (kind: string, day: number, members: string[]) => `${kind}:d${day}:${members.join('+')}`;
/** opt.at = 사건이 실제로 일어난 절대 분(예약 글이 공개 시각을 지난 뒤 풀릴 때 원래 공개 시각으로 남김). 없으면 지금. */
export function addSignal(st: GameState, R: Rules, kind: string, members: string[], pulse: string | null = null, extra: Record<string, string> = {}, src?: FeedSrc, opt: { at?: number; subjects?: PostSubjects } = {}): FeedSignal | null {
  const fs = ensureFeed(st, R);
  rivalOf(st, fs, R);
  const sDay = opt.at === undefined ? st.day : Math.floor(opt.at / 1440), sMin = opt.at === undefined ? st.minute : opt.at % 1440;
  const id = sigIdOf(kind, sDay, members);
  if (fs.signals.some((s) => s.id === id)) return null;
  const v = vars(st, members[0] ?? null, extra);
  const opts = D.buzz.filter((b) => b.on === kind);
  const tpl = opts.length ? hpick(opts, `${seedKey(st)}|${id}`) : null;
  let title = tpl ? fill(tpl.title, v) : null;
  // 같은 제목으로 실제 사건을 덮지 않는다. 갱신되는 신호와 원글은 그대로 둔다.
  if(kind==='found'&&earlyPulse(st))title=null;
  if(tpl&&title&&earlyPulse(st)){
    const log=fs.storyLog??={};
    const topic='early-buzz:'+tpl.title;
    const seen='early-title:'+title;
    // 이름만 달라진 같은 글도 7일간 쉬고, 제목까지 같으면 무료 구간 내 재사용하지 않는다.
    if(log[seen]||sDay-Number(log[topic])<7)title=null;
    else {log[topic]=String(sDay);log[seen]=id}
  }
  const sig: FeedSignal = { id, day: sDay, minute: sMin, kind, members: [...members], pulse, buzz: title, link: D.link[kind] && (members.length || !D.link[kind]!.includes('{이름')) ? fill(D.link[kind]!, v) : null, ...(src ? { src } : {}), ...(opt.subjects ? { subjects: opt.subjects } : {}) };
  fs.signals.push(sig);
  trim(fs.signals, R.feed.keep.signals);
  if (tpl && title) addBuzz(st, R, tpl.tag, title, id, opt.at ?? abs(st), tpl.title);
  return sig;
}

/** LINK(채팅) 엔진이 읽는 고리: 그날(또는 그 뒤) 신호. 읽기만 하고 바꾸지 않는다. */
export function feedSignals(st: GameState, sinceDay = st.day): readonly FeedSignal[] {
  return (st.feed?.signals ?? []).filter((s) => s.day >= sinceDay);
}

function apply(st: GameState, R: Rules, id: string, kind: string, deltas: Delta[], at?: number) {
  if (deltas.length) applyEvent(st, { id, day: at === undefined ? st.day : Math.floor(at / 1440), minute: at === undefined ? st.minute : at % 1440, kind, deltas, contacts: [], memories: [] }, R);
}

// ── 업무 · 사건 뒤 ────────────────────────────────────
const PUBLIC_AREAS = new Set(['현장', '대외', '여론']);
const VARIETY = new Set(['train_variety', 'pr_fan']);
const INCIDENT_SIGNAL: Record<string, string> = {
  rumor_article: 'rumor', sasaeng: 'sasaeng', live_slip: 'botch', good_review: 'great', variety_offer: 'variety',
  ceo_order: 'overwork', ceo_extra_gig: 'overwork', ceo_award_push: 'overwork', ceo_push_one: 'pushOne',
  settle_q: 'settle', ceo_settle_delay: 'settle', part_dispute: 'crack', duo_request: 'combi', compare_post: 'crack',
  live_mistake_vocal: 'botch', live_mistake_dance: 'botch', live_mistake_rap: 'botch', // 라이브 실수(DEC-095): 무대 실수 글
};

/** 업무 판정 뒤(game.ts onTask). 공개 쪽에 남을 만한 결과만 신호로. */
export function feedOnTask(st: GameState, R: Rules, r: TaskResult): void {
  if (!feedOpen(st, R)) return;
  const g = r.roll.grade, id = r.def.id, who = r.order.members;
  // 연습실 안의 일은 관객이 있는 공개 연습과 구별한다.
  if(earlyPulse(st)&&(id.startsWith('rest')||
    ['train_team4','train_joint','train_variety','rel_meal','rel_mediate','sched_rest','pr_monitor'].includes(id)))return;
  const extra = { 업무: r.def.name };
  const src: FeedSrc = { kind: 'task', id: r.event.id, label: r.def.name }; // 실제 근원(후속 기록 sourceEventId와 같은 id)
  if (id === 'sched_rest' || id.startsWith('rest')) { addSignal(st, R, 'rest', [], null, extra, src); return; }
  if ((id === 'train_team4' || id === 'train_open') && (g === 'great' || g === 'success')) { feedTeam(st, R, who, extra, src); return; } // 네 명 합동 연습 · 공개 연습(DEC-178) 팀 반응(DEC-119)
  if ((id === 'rel_meal' || id === 'train_joint') && (g === 'great' || g === 'success') && who.length === 2) { addSignal(st, R, 'combi', who, null, extra, src); return; }
  if (id === 'rel_mediate' && (g === 'fail' || g === 'botch') && who.length === 2) { addSignal(st, R, 'crack', who, null, extra, src); return; }
  const pub = PUBLIC_AREAS.has(r.def.area) || VARIETY.has(id);
  if (!pub) return;
  if (g === 'great') {
    addSignal(st, R, 'great', who, null, extra, src);
    if (VARIETY.has(id)) addSignal(st, R, 'variety', who, null, extra, src);
    else if (r.def.area === '현장') addSignal(st, R, 'stage', who, null, extra, src);
  } else if (g === 'botch' && r.def.area !== '대외') addSignal(st, R, 'botch', who, null, extra, src);
}

/**
 * 네 명 합동 연습 성공(DEC-119, 새 저장 train_team4만): 신호 'team' + 팬 계정 PULSE 글 하나. 신호 id가 날짜별이라 하루 한 번만(두 번째부터 null → 글 없음).
 * 글 · 댓글은 data/feed.json team(자리글). 숫자 · 숨김 값 없음.
 */
function feedTeam(st: GameState, R: Rules, who: string[], extra: Record<string, string>, src: FeedSrc): void {
  const sig = addSignal(st, R, 'team', who, null, extra, src);
  if (!sig) return;
  const fs = ensureFeed(st, R);
  const a = fs.fans.find((x) => x.stage === 'core' || x.stage === 'steady') ?? fs.fans[0];
  if (!a) return;
  if(earlyPulse(st)){
    const log=fs.storyLog??={};
    if(log['early:open-class'])return;
    const post=addPost(st,R,{at:abs(st),kind:'fan',author:a.id,photo:null,
      text:'공개 연습 끝나고 나오면서 앞자리 분이랑 얘기하다가 버스 놓쳤어요. 혹시 여기 계시면 저 다음 거 탔어요!! 아까 자꾸 미안하다고 하셔서',
      lines:['저예요ㅠㅠ 저도 집에 가는 길이에요','아까 보여주신 거 날짜가 언제라고 하셨죠? 메모해 둔다는 게'],
      likes:likesFor(st,R,'fan',1.3),signal:sig.id,sigId:sig.id});
    log['early:open-class']=post.id;
    return;
  }
  const v = vars(st, null, extra);
  addPost(st, R, {
    at: abs(st), kind: 'fan', author: a.id, photo: fill(D.team.photo, v), text: fill(D.team.post, v),
    likes: likesFor(st, R, 'fan', 1.3), lines: D.team.lines.map((l) => fill(l, v)), signal: sig.id, sigId: sig.id,
    ...(D.team.ids ? { lineIds: [...D.team.ids] } : {}),
  });
}

/** 사건 답 뒤(game.ts onIncident). */
export function feedOnIncident(st: GameState, R: Rules, incidentId: string, members: string[], uid?: string): void {
  const linked=uid?st.incidents.find(i=>i.uid===uid):undefined;
  if(linked?.story){
    if(linked.story.report&&linked.chosen==='reveal'&&feedOpen(st,R)){
      addPost(st,R,{at:abs(st),kind:'official',author:'official',photo:null,text:linked.story.report.statement,
        likes:likesFor(st,R,'official',1),lines:[],signal:null});
    }
    return;
  }
  if(linked?.page8){if(linked.page8.take)followArticle(st,R,linked);return;}
  if (!feedOpen(st, R)) return;
  // 개인 연락, 단체방, 제안 메일은 팬이 읽을 수 없다.
  if(earlyPulse(st)&&incidentDef(incidentId)?.channel!=='news')return;
  const kind = INCIDENT_SIGNAL[incidentId];
  if (kind) addSignal(st, R, kind, members.slice(0, 2), null, {}, uid ? { kind: 'incident', id: uid, label: incidentDef(incidentId)?.title ?? '' } : undefined);
}

/** 멤버 생일(bonds.ts birthdayMorning, DEC-092): 팬 생일 카페 — BUZZ 신호 + 팬 계정 PULSE 글 하나. */
export function feedBirthday(st: GameState, R: Rules, member: string, photo: string, text: string): void {
  if (!feedOpen(st, R)) return;
  if (!addSignal(st, R, 'birthday', [member], text)) return;
  const fs = ensureFeed(st, R);
  const a = fs.fans.find((x) => x.stage === 'core' || x.stage === 'steady') ?? fs.fans[0];
  if (!a) return;
  addPost(st, R, {
    at: st.day * 1440 + st.minute, kind: 'fan', author: a.id, photo, text,
    likes: likesFor(st, R, 'fan', 1.3), lines: hpick(D.comments.fan!, `${a.id}|bday|${st.day}`).map((l) => fill(l, vars(st, member))), signal: `birthday:d${st.day}:${member}`,
  });
}

/** 떠난 멤버 근황(DEC-098, alumni-night.ts): 팬 계정이 퍼 온 PULSE 글 하나(좋아요 × mult) + BUZZ 글 하나. 글은 부르는 쪽이 만듦. */
export function feedAlumni(st: GameState, R: Rules, key: string, photo: string | null, text: string, lines: string[], mult: number, buzz: { tag: BuzzTag; title: string } | null): void {
  if (!feedOpen(st, R)) return;
  const fs = ensureFeed(st, R);
  const a = hpick(fs.fans, `${seedKey(st)}|alumni|${key}`);
  if (a) addPost(st, R, { at: abs(st), kind: 'fan', author: a.id, photo, text, likes: likesFor(st, R, 'fan', mult), lines, signal: null });
  if (buzz) addBuzz(st, R, buzz.tag, buzz.title, null).excerpt = [text, ...lines];
}

/** 콘셉트 티저 공식 글의 사진 칸 글(teaser-plan.ts가 첫 공개를 알아볼 때 읽음). */
export const TEASER_PHOTO = '콘셉트 티저 사진';
/** 콘셉트 티저(DEC-095, concept.ts): 공식 PULSE 글 하나(좋아요 × mult) + BUZZ 글 하나. 글은 부르는 쪽이 만듦. */
export function feedTeaser(st: GameState, R: Rules, text: string, lines: string[], mult: number, buzz: { tag: BuzzTag; title: string } | null): void {
  if (!feedOpen(st, R)) return;
  addPost(st, R, { at: abs(st), kind: 'official', author: 'official', photo: TEASER_PHOTO, text, likes: likesFor(st, R, 'official', mult), lines, signal: null });
  if (buzz) addBuzz(st, R, buzz.tag, buzz.title, null).excerpt = [text, ...lines];
}

/** DEC-218: 팬덤 이름을 정한 뒤 팬 계정의 반응 글(숫자 변화 없음). */
export function feedFandom(st: GameState, R: Rules, posts: string[]): void {
  if (!feedOpen(st, R)) return;
  const fs = ensureFeed(st, R);
  const pool = fs.fans.filter((f) => f.stage === 'core' || f.stage === 'steady');
  const v = vars(st, null);
  posts.forEach((t, i) => {
    const a = (pool.length ? pool : fs.fans)[(hashStr(`${seedKey(st)}|fandom`) + i) % (pool.length || fs.fans.length)];
    if (a) addPost(st, R, { at: abs(st), kind: 'fan', author: a.id, photo: null, text: fill(t, v), likes: likesFor(st, R, 'fan', 1), lines: [], signal: null });
  });
}

/** 데뷔곡 공개 날 PULSE(DEC-125 ⑤, song.ts): 공식 글 하나 + 팬 글들. 글(틀)은 부르는 쪽이 정함, 칸 채우기만 여기서. 올린 글 수를 돌려줌(피드가 닫혔으면 0). */
export function feedSongRelease(
  st: GameState, R: Rules, vars0: Record<string, string>, mult: { official: number; fan: number },
  official: { photo: string | null; text: string; lines: string[] }, fans: { photo: string | null; text: string; lines: string[] }[],
): number {
  if (!feedOpen(st, R)) return 0;
  const fs = ensureFeed(st, R);
  const v = vars(st, null, vars0);
  addPost(st, R, { at: abs(st), kind: 'official', author: 'official', photo: official.photo ? fill(official.photo, v) : null, text: fill(official.text, v), likes: likesFor(st, R, 'official', mult.official), lines: official.lines.map((l) => fill(l, v)), signal: null });
  const pool = fs.fans.filter((f) => f.stage === 'core' || f.stage === 'steady');
  const accounts = pool.length ? pool : fs.fans;
  let n = 1;
  fans.forEach((p, i) => {
    const a = accounts.length ? accounts[(hashStr(`${seedKey(st)}|songrelease`) + i) % accounts.length]! : null;
    if (!a) return;
    addPost(st, R, { at: abs(st) + i + 1, kind: 'fan', author: a.id, photo: p.photo ? fill(p.photo, v) : null, text: fill(p.text, v), likes: likesFor(st, R, 'fan', mult.fan), lines: p.lines.map((l) => fill(l, v)), signal: null });
    n++;
  });
  return n;
}

/** 이미 공개한 내용에 대한 팬 반응. 공식 글 횟수와 별개이며 개인 대화 원문은 받지 않는다. */
export function feedLinkReaction(st: GameState, R: Rules, text: string, lines: string[]): void {
  if (!feedOpen(st, R)) return;
  const fans = ensureFeed(st, R).fans;
  const fan = fans.find(f => f.stage === 'core' || f.stage === 'steady');
  if (!fan) return;
  addPost(st, R, { at: abs(st), kind: 'fan', author: fan.id, photo: null, text,
    likes: likesFor(st, R, 'fan', 1), lines: [...lines], signal: null });
}

// ── ① 공식 글 올리기(하루 1번) ──────────────────────────
export interface Moment { key: string; label: string; member: string | null; /** 오늘 그 멤버가 한 업무 장면이 사진이 됨(공식 글 고르기 속말이 읽음) */ task?: boolean }

/** 오늘 찍힌 사진: 단체 한 장 + 멤버마다(오늘 결과 카드에 이름이 있으면 그 업무 장면). */
export function moments(st: GameState, R: Rules = RULES): Moment[] {
  const out: Moment[] = [{ key: 'group', label: D.photos.group, member: null }];
  const today = st.results.filter((c) => c.day === st.day);
  for (const m of st.members) {
    const card = today.slice().reverse().find((c) => (c.title.split(' — ')[1] ?? '').split(' · ').includes(m.name));
    const task = card ? (card.title.split(' — ')[0] ?? '').replace(/^(오전|오후) · /, '') : null;
    const v = { 이름: m.name, 업무: task ?? '' };
    const photoLabel:Record<string,string>={T01:'작업실',T02:'운동 후',T03:'창가',T20:'손하트'};
    out.push({ key: `m:${m.id}`, label: !task&&photoLabel[m.id]?m.name+' · '+photoLabel[m.id]:fill(task ? D.photos.task : D.photos.member, v), member: m.id, ...(task ? { task: true } : {}) });
  }
  if(hasClip(st)) out.push(...clips.map(c=>({...c,member:null})));
  // F0: 넷이 함께 찍은 영상이 있으면 전신 · 가까이 두 공개본
  const film=filmOriginal(st,R);
  if(film) out.push(...FILM_VERS.map(v=>({key:'film:'+v,label:filmLabel(film.seg,v),member:null})));
  return out;
}

export function officialLeft(st: GameState, R: Rules): number {
  return reviewOpen(st, R) && ensureFeed(st, R).officialDay !== st.day ? R.feed.perDay.official : 0;
}
/** 지난 시각은 못 고름(아침은 하루 시작 전까지만). */
export function timeOpen(st: GameState, R: Rules, t: TimeId): boolean {
  return st.minute <= R.feed.times[t].minute;
}

/** 올리면 실제로 나올 공식 글(같은 시드 · 같은 문구): 사진 · 말투가 정해지면 글 · 사진 속 지친 멤버 · 신호 종류가 정해짐. 올리기와 미리보기가 같이 씀. */
function officialPlan(st: GameState, R: Rules, photo: string, tone: ToneId) {
  const intro=photo==='intro08';
  if(intro&&!introReady(st))return null;
  const mo = intro?{key:photo,member:null,label:materialLabel(st)}:moments(st,R).find((x) => x.key === photo);
  if (!mo) return null;
  // 사진 속 멤버(단체면 가장 지친 사람)가 지쳤는지
  const inPhoto = mo.member ? st.members.filter((m) => m.id === mo.member) : st.members;
  const tiredOne = inPhoto.filter((m) => isTired(m, R)).sort((a, b) => a.state.stamina + a.state.mental - (b.state.stamina + b.state.mental))[0];
  const kind = tiredOne ? (tone === 'bright' ? 'official_tired' : tone === 'update' ? 'official_honest' : 'official_good') : 'official_good';
  const who = tiredOne?.id ?? mo.member ?? null;
  const v = vars(st, who);
  // 영상 공개본에는 사진을 말하는 문구(「사진으로 남겨요」 · 「한 장」)를 쓰지 않음. 사진 글의 문구 고르기는 그대로
  const captions = filmVer(photo) ? D.official[tone].filter((x) => !/사진|한 장/.test(x)) : D.official[tone];
  const caption = intro ? introCopy(st) : fill(hpick(captions, `${seedKey(st)}|off|${st.day}`), v);
  const text = photo.startsWith('clip:') ? mo.label+' · 촬영 표승재\n'+caption : filmVer(photo) ? mo.label+'\n'+caption : caption;
  // 글이 가리키는 사람: 사진 속 · 걱정 댓글이 지목한 · (공식 글은 쓴 사람 없음). 단체 사진은 지친 한 명이 단체를 대신하지 않게 scope를 따로 둠.
  const worry = kind === 'official_tired' || kind === 'official_honest';
  const subjects: PostSubjects = {
    photo: mo.member ? [mo.member] : st.members.map((m) => m.id),
    pointed: worry && tiredOne ? [tiredOne.id] : [],
    author: null, scope: mo.member ? 'member' : 'group',
  };
  return { mo, tiredOne, kind, who, v, text, subjects };
}
/** 공식 글 고르기 미리보기: 이 사진 · 말투로 올리면 나올 글 그대로(없는 사진이면 null). */
export function officialPreview(st: GameState, R: Rules, photo: string, tone: ToneId): string | null {
  // 피드가 아직 없으면 올릴 때 만들 피드(같은 salt)로 미리 봄 — 없을 때 salt 0으로 고르면 올린 글과 문구가 달라짐. 상태는 바꾸지 않음.
  const view = st.feed ? st : { ...st, feed: freshFeed(st, R) };
  return officialPlan(view, R, photo, tone)?.text ?? null;
}

export function postOfficial(st: GameState, R: Rules, photo: string, tone: ToneId, time: TimeId, said?: string): string | null {
  if (!officialLeft(st, R)) return '오늘은 이미 올렸다';
  const plan = officialPlan(st, R, photo, tone);
  if (!plan) return '없는 사진';
  const { mo, tiredOne, kind, who, v, text, subjects } = plan;
  const immediate=photo==='intro08'&&time==='morning';
  if (!immediate && !timeOpen(st, R, time)) return '이미 지난 시각';
  const fs = ensureFeed(st, R);
  fs.officialDay = st.day;
  const pool = kind === 'official_tired' ? D.comments.tired! : kind === 'official_honest' ? D.comments.honest! : D.comments.good!;
  const lines = hpick(pool, `${st.day}|${photo}|${tone}`).map((l) => fill(l, v));
  if(photo==='intro08' && st.day===greetingDay(st) && fridayStory(st))
    lines.splice(0,2,...friday.comments);
  if(photo==='intro08' && st.day===32 && st.firstWeek08?.free && kind==='official_good')
    lines[2]=st.firstWeek08.draft==='team'?'준희 손 어디 갔지? 도하 뒤에서 브이 한 거 나만 봤나 ㅋㅋ':'준희 손 어디 갔지? 아 소매 안에 ㅋㅋ';
  const T = R.feed;
  const mult = T.times[time].mult * T.tone[tone].mult * (tiredOne ? T.tired.mult : 1);
  const at = st.day * 1440 + (immediate?st.minute:Math.max(st.minute, T.times[time].minute));
  if(photo==='intro08'&&st.firstWeek08){
    st.firstWeek08.decision='posted';
    note(st,R,'STORY/first-post',time==='morning'?'posted':'evening','올리기');note(st,R,'STORY/first-post');
  }else{
    const ev=photo.startsWith('clip:')?'PULSE/clip':'PULSE/official';
    note(st,R,ev,photo);note(st,R,ev);
    if(!said)note(st,R,'PULSE/official',tone,'tone');note(st,R,'PULSE/official',time,'time');note(st,R,'PULSE/official');
  }
  const members = who ? [who] : [];
  const ver=filmVer(photo),film=ver?filmOriginal(st,R):null;
  // 예약만 기록: 신호 · BUZZ · 여론 · 인기 · 팬덤 · 좋아요는 공개 시각을 지날 때 feedRelease가 한 번만 만듦(P0-1).
  addPost(st, R, {
    at, material:photo, kind: 'official', author: 'official', photo: mo.label, text: said ?? text, likes: 0, lines, signal: kind, sigId: sigIdOf(kind, st.day, members),
    rx: { pending: true, kind, who: members, mult, subjects },
    ...(ver&&film?{film:{...film,ver}}:{}),
  });
  // 실제 공개를 선택한 단체 사진만 후속 연락의 계기로 쓴다.
  const studio=st.studio;
  if(photo==='group'&&studio?.goal===0&&studio.checkIn?.done&&!studio.photoCalled&&studio.sharedAt===undefined){
    studio.sharedAt=at;
  }
  feedRelease(st, R); // 지금 올리는 글이면 바로, 예약이면 시각이 지난 뒤
  return null;
}

/**
 * DEC-219 첫 기사 사진: 고른 사진을 지금 공식 글로 올림. 하루 한 번인 공식 글 몫(officialDay)은 쓰지 않음.
 * 반응 · 보상은 공식 글 좋은 반응과 같고, 어느 사진을 골라도 같다.
 */
export function postArticle(st: GameState, R: Rules, art: string, tone: ToneId = 'bright'): string {
  const v = vars(st, null);
  const lines = hpick(D.comments.good!, `${st.day}|article|${art}`).map((l) => fill(l, v));
  const post = addPost(st, R, {
    at: abs(st), material: `article:${art}`, kind: 'official', author: 'official', photo: D.photos.group,
    text: fill(hpick(D.official[tone], `${seedKey(st)}|article`), v), likes: 0, lines, signal: 'official_good', sigId: sigIdOf('official_good', st.day, []),
    rx: { pending: true, kind: 'official_good', who: [], mult: R.feed.article.mult, subjects: { photo: st.members.map((m) => m.id), pointed: [], author: null, scope: 'group' } },
  });
  feedRelease(st, R);
  return post.id;
}

/**
 * 공개 시각이 지난 예약 공식 글의 반응을 만든다(신호 · BUZZ · 여론 · 인기 · 팬덤 · 좋아요). 글마다 한 번만(rx.pending을 먼저 끔 · 글 id가 효과 id).
 * 반응 기준 시각 = 글의 원래 공개 시각(시계가 크게 뛰어도). 읽기 쪽 함수가 아니라 시간을 흘리는 쪽(tick · 밤 · 탭 열기)이 부른다. 저장 → 불러오기 뒤에도 pending이 남아 한 번만.
 * until = 이 절대 분까지 푼다(기본 지금).
 */
function personalPublisher(s:GameState,R:Rules):Publish {
  return post=>addPost(s,R,{...post,likes:likesFor(s,R,post.kind,1)});
}
export function decidePersonal(s:GameState,R:Rules,id:string,approve:boolean){
  if(reviewOpen(s,R))reviewPersonal(s,R,id,approve,personalPublisher(s,R));
}
// 공개 시점의 확정 데이터만 쓴다. 생성한 글이 피드에서 밀려나도 published가 원본이다.
export function announceShow(st:GameState,R:Rules,day:number,kind:string,status:string){
  if(!feedOpen(st,R))return;
  const text=[st.group.name,kind==='concert'?'콘서트':'팬미팅','DAY '+(day+1),status].filter(Boolean).join(' · ');
  addPost(st,R,{at:abs(st),kind:'official',author:'official',photo:null,text,likes:likesFor(st,R,'official',1),lines:[],signal:null});
  const fan=ensureFeed(st,R).fans.find(a=>a.stage==='core'||a.stage==='steady');
  if(fan&&status==='예매 오픈'){
    const lines=hpick(D.comments.fan!,seedKey(st)+'|show|'+day);
    const schedule=[st.group.name,kind==='concert'?'콘서트':'팬미팅','DAY '+(day+1),'D−'+(day-st.day)].join(' · ');
    addPost(st,R,{at:abs(st),kind:'fan',author:fan.id,photo:null,text:schedule,lines,likes:likesFor(st,R,'fan',1),signal:null});
  }
}
export function publishTeasers(st: GameState, R: Rules): number {
  if (!st.teasers || !feedOpen(st, R)) return 0;
  let count = 0;
  for (const item of dueTeasers(st, st.day)) {
    const { comeback, step, combined } = item;
    const plan = planFor(st, comeback);
    const archive = st.albumShelf?.find(a => a.day === comeback && a.kind !== 'member');
    if (!plan && !archive) continue;
    const album = plan?.album ?? archive;
    const tracks = st.producing?.[String(comeback)]?.tracks ?? archive?.tracks;
    const heading = [st.group.name, album?.name].filter(Boolean).join(' · ') || '새 앨범';
    const list = tracks?.map((track, index) =>
      String(index + 1).padStart(2, '0') + ' ' + trackLabel(album,track.id,index,debutTitle(st,comeback))
    ).join('  /  ');
    const title = step === 'tracklist' ? (combined ? '트랙리스트 · 영상 티저' : '트랙리스트')
      : step === 'teaser' ? '영상 티저' : step === 'mv' ? '뮤직비디오' : '콘셉트 포토';
    if (!markPublished(st, comeback, step, st.day)) continue;
    const both = combined && step === 'tracklist' && markPublished(st, comeback, 'teaser', st.day);
    // #378 영상 티저가 나가는 순간 담긴 장면을 고정하고 글에 짧게 붙임
    const isVideo = step === 'teaser' || both;
    const picked = isVideo && takeAlbumDraft(st, 'teaser', comeback)
      ? st.teasers[String(comeback)]?.items.find(x => x.step === 'teaser')?.scene : undefined;
    const scene = isVideo ? lockTeaserScene(st, comeback) : '';
    if (picked === null || (picked && scene)) note(st, R, 'ALBUM/teaser', picked?.kind ?? 'none', 'pick');
    const text = [heading, title + ' 공개', scene, step === 'tracklist' ? list : '', '발매 DAY ' + (comeback + 1)].filter(Boolean).join(' · ');
    addPost(st, R, { at: abs(st), kind: 'official', author: 'official', photo: step === 'concept_photo' ? TEASER_PHOTO : null,
      text, likes: likesFor(st, R, 'official', 1), lines: [], signal: null });
    count++;
  }
  return count;
}

export function feedRelease(st: GameState, R: Rules, until = abs(st)): void {
  publishTeasers(st, R);
  const fs = st.feed;
  if (!fs) return;
  const due = fs.posts.filter((p) => p.rx?.pending && p.at <= until).sort((a, b) => a.at - b.at);
  for (const p of due) {
    const rx = p.rx!;
    rx.pending = false;
    rememberPublic(st,p);
    const day = Math.floor(p.at / 1440);
    // F0: 영상 공개본의 댓글은 공개하는 순간의 계정 상태로 정함. 지친 사람 걱정 댓글은 그대로 앞에 둠
    if(p.film){
      const x=filmLines(st,p,id=>publicName(st,id)?.nick);
      if(x.lines.length){
        const base=rx.kind==='official_good'?[]:p.lines;
        p.lines=[...base,...x.lines];
        p.replyAt=[...base.map(()=>p.at),...x.replyAt];
        p.film.notes=[...base.map(()=>null),...x.notes];
      }
    }
    addSignal(st, R, rx.kind, rx.who, p.text, {}, undefined, { at: p.at, subjects: rx.subjects });
    p.likes = likesFor(st, R, 'official', rx.mult, day);
    p.comments = Math.round(p.likes * R.feed.commentRate);
    const O = R.feed.official;
    const deltas: Delta[] = rx.kind === 'official_good'
      ? [{ kind: 'group', key: 'fandom', by: O.good.fandom }, { kind: 'group', key: 'popularity', by: O.good.popularity }]
      : rx.kind === 'official_tired' ? [{ kind: 'group', key: 'opinion', by: O.tiredBright.opinion }]
      : [{ kind: 'group', key: 'opinion', by: O.tiredUpdate.opinion }];
    apply(st, R, `feed:official:${p.id}`, 'feed_official', deltas, p.at);
  }
  if(feedOpen(st,R)){
    const send=personalPublisher(st,R);
    releasePersonal(st,R,until,send);
    releaseStories(st,until,send);
  }
  syncWatch(st,R,until);
  if(st.day>=greetingDay(st) && st.day<=greetingDay(st)+1 && fridayStory(st) && st.firstWeek08?.decision==='posted'){
    const first=fs.posts.find(p=>p.kind==='official' && p.material==='intro08' && Math.floor(p.at/1440)===greetingDay(st));
    if(first && !first.rx?.pending){
      const shownLines=visibleLines(first,until,R);
      if(friday.comments.every((text,i)=>shownLines[i]?.text===text))
        notifyFriday(ensureChat(st),until);
    }
  }
}

// ── ② 멤버 글 검수 ─────────────────────────────────────
export function openTasks(st: GameState): FeedTask[] {
  if (!reviewOpen(st,RULES)) return [];
  return (st.feed?.tasks ?? []).filter((t) => t.status === 'open');
}
const markRead = (st: GameState, uid: string) => { for (const m of st.inbox) if (m.id === `feed:${uid}`) m.read = true; };

// 이 원고의 원본 사진은 비공개다. 교체 또는 제외를 결정하기 전에는 발행할 수 없다.
export function privateDraft(t:FeedTask) {
  return t.kind === 'draft' && !t.cutId && D.drafts[t.item]?.topic === 'word:2';
}

export function reviewDraft(st: GameState, R: Rules, uid: string, choice: DraftChoice, auto = false, photo?: 'selfie' | 'omit', /** 직원에게 맡긴 검수 */ staff = false): string | null {
  if (!reviewOpen(st,R)) return '아직 검수할 수 없어요.';
  const fs = ensureFeed(st, R);
  const t = fs.tasks.find((x) => x.uid === uid && x.kind === 'draft' && x.status === 'open');
  if (!t) return '없는 검수';
  const d = D.drafts[t.item]!;
  if (privateDraft(t) && choice !== 'block') {
    if (auto) {
      t.status = 'done';
      t.chosen = 'expired';
      fs.streak = 0;
      (ensureBook(st).reviews ??= []).push({day:st.day,member:t.member,topic:d.topic!,action:'expired'});
      delete t.heldReview;
      markRead(st, uid);
      return null;
    }
    if (choice !== 'fix' || (photo !== 'selfie' && photo !== 'omit')) return '본문과 첨부 사진을 모두 확인해 주세요.';
  }
  const V = R.feed.review;
  const m = t.member;
  const script=bibleEntry(t.cutId);
  const replacement=choice==='fix'&&script?.evidence?approvedRevision(t.cutId):undefined;
  if(choice==='fix'&&script?.evidence&&(!replacement||replacement.member!==m))return '수정할 자료가 없어요.';
  if(!auto&&t.kind==='draft')reviewAnswer(st,uid,m,privateDraft(t)&&choice==='fix'?photo!:choice);
  t.status = 'done';
  t.chosen = choice;
  if (auto) t.auto = true;
  markRead(st, uid);
  // 사진 글의 item 0은 원고 번호가 아니다
  for (const [ev, beat] of [['POST/check'], ...(t.cutId ? [] : [['DRAFT/' + t.item, t.personalCopy ? 'lunch-' + m : 'main']])] as [string, string?][]) {
    if (!auto && !staff) note(st, R, ev, choice, beat, ev === 'POST/check' && !t.cutId &&
      hasChoiceFx('DRAFT/' + t.item, choice, t.personalCopy ? 'lunch-' + m : 'main'));
    note(st, R, ev);
  }
  const v = vars(st, m);
  const id = `feed:${uid}`;
  if (choice === 'block') {
    fs.streak = 0;
    const recent = fs.blocks.filter((day) => st.day - day < V.censorWindow).length;
    fs.blocks.push(st.day);
    trim(fs.blocks, 20);
    apply(st, R, id, 'feed_block', [
      { kind: 'mgr', member: m, axis: 'guard', by: V.blockGuard + V.blockGuardPerRecent * recent },
      { kind: 'state', member: m, stat: 'motivation', by: V.blockMotivation },
    ]);
    addSignal(st, R, 'draft_block', [m]);
    if (recent + 1 >= V.censorBlocks && addSignal(st, R, 'censor', [m])) {
      apply(st, R, `${id}:censor`, 'feed_censor', [{ kind: 'group', key: 'opinion', by: V.censorOpinion }]);
      news(st, 'censor', m);
    }
    return null;
  }
  const shelf = fs.photoShelf ??= { count: 0, history: [] };
  shelf.count++;
  const attachment = replacement??cutById(t.cutId);
  const cut = attachment?.member === m ? attachment : undefined;
  if (cut && !shelf.history.includes(cut.id)) shelf.history.push(cut.id);
  const fix = choice === 'fix';
  const risky = !fix && (cut ? !!script?.evidence : d.risky);
  const kind = fix ? 'draft_fix' : risky ? 'draft_risky' : 'draft_ok';
  const text = cut ? (replacement ? replacement.caption : fix ? cut.fixed ?? cut.caption : script?.text??cut.caption) : (fix ? t.personalCopy?.fixed ?? d.fixed : t.personalCopy?.text ?? d.text);
  const pool = risky ? D.comments.risky! : D.comments.member!;
  // 쓴 사람 = 멤버(글의 작성자), 사진 속 = 짝이 있는 컷이면 둘. 지목된 사람은 없음.
  const subjects: PostSubjects = { photo: cut?.partner ? [m, cut.partner] : [], pointed: [], author: m, scope: 'member' };
  addSignal(st, R, kind, [m], text, {}, undefined, { subjects });
  const published=addPost(st, R, {
    ...(privateDraft(t) && photo === 'selfie' ? {reviewPhoto:'selfie' as const} : {}),
    at: abs(st), kind: 'member', author: m, photo: null, cutId: cut?.id, text, likes: likesFor(st, R, 'member', fix ? 0.8 : 1),
    lines: t.personalCopy?[fix?t.personalCopy.revised:t.personalCopy.comment]:(!fix&&script?.comments)||hpick(pool, `${uid}|${choice}`).map((l) => fill(l, v)), signal: kind, sigId: sigIdOf(kind, st.day, [m]),
  });
  const follow=script && feedJson.bible.find(b=>b.after===script.id);
  if(!fix&&follow?.comment&&follow.delay&&published.lines.includes(follow.comment)){
    addPost(st,R,{at:published.at+follow.delay,kind:'member',author:m,photo:null,text:follow.text,
      likes:likesFor(st,R,'member',1),lines:[],signal:kind,sigId:published.sigId});
  }
  // 고쳐 올림: 그 부탁을 한 멤버의 신뢰(직원 부탁이면 글쓴이). 문제없는 글을 직접 올리면 인기까지.
  const asked = sourceMember(script?.evidence ?? (d as { evidence?: string }).evidence);
  const trusted = asked && st.members.some((x) => x.id === asked) ? asked : m;
  const deltas: Delta[] = fix
    ? [{ kind: 'mgr', member: trusted, axis: 'rapport', by: V.fixRapport }, { kind: 'group', key: 'popularity', by: V.fixPopularity }]
    : [{ kind: 'mgr', member: m, axis: 'rapport', by: auto ? 0 : V.okRapport }, { kind: 'mgr', member: m, axis: 'chemi', by: auto ? 0 : V.okChemi },
      { kind: 'group', key: 'popularity', by: auto || risky ? 0 : V.okPopularity }];
  if (risky) deltas.push({ kind: 'group', key: 'opinion', by: auto ? V.riskyOpinion * (V.autoOpinionMult ?? 1) : V.riskyOpinion }, { kind: 'state', member: m, stat: 'mental', by: V.riskyMental });
  apply(st, R, id, 'feed_draft', deltas.filter((x) => x.by !== 0));
  // 연속 성공: 직접 고쳤거나 문제없는 글을 직접 올림. 두 번 넘게 틀린 글은 세지도 끊지도 않음.
  if (auto || risky) fs.streak = 0;
  else if ((t.misses ?? 0) <= 2) {
    fs.streak = (fs.streak ?? 0) + 1;
    if (fs.streak >= V.streakPhotos) {
      // 새 사진은 이번에 부탁을 지킨 멤버 것. 부탁한 멤버가 없는 글이면 글쓴이.
      const next = (BONUS.members as Record<string, string[]>)[fix ? trusted : m]?.find((p) => !fs.bonusPhotos?.includes(p));
      if (next) (fs.bonusPhotos ??= []).push(next);
      fs.streak = 0;
    }
  }
  return null;
}

const sourceMember = (id?: string) => (SOURCES as { id: string; member?: string }[]).find((x) => x.id === id)?.member;

// ── ③ 악플 · 루머 대응 ─────────────────────────────────
export function answerTroll(st: GameState, R: Rules, uid: string, resp: TrollChoice, tell: boolean): string | null {
  const fs = ensureFeed(st, R);
  const t = fs.tasks.find((x) => x.uid === uid && x.kind === 'troll' && x.status === 'open');
  if (!t) return '없는 대응';
  const T = R.feed.troll;
  if (resp === 'legal' && st.company.balance < T.legalCost) return '잔고가 모자람';
  const rumor = D.trolls[t.item]!.rumor;
  const m = t.member;
  t.status = 'done';
  t.chosen = `${resp}${tell ? '+tell' : ''}`;
  markRead(st, uid);
  const deltas: Delta[] = [];
  if (resp === 'ignore' && rumor) deltas.push({ kind: 'group', key: 'opinion', by: T.ignoreOpinion });
  if (resp === 'notice') { deltas.push({ kind: 'group', key: 'opinion', by: T.noticeOpinion }); addSignal(st, R, 'notice', [m]); }
  if (resp === 'legal') {
    deltas.push({ kind: 'company', key: 'balance', by: -T.legalCost, cat: '법적 대응' }, { kind: 'group', key: 'opinion', by: T.legalOpinion });
    addSignal(st, R, 'legal', [m]);
    news(st, 'legal', m);
  }
  if (tell) {
    deltas.push({ kind: 'state', member: m, stat: 'mental', by: T.tellMental + (resp === 'legal' ? T.legalMental : 0) }, { kind: 'mgr', member: m, axis: 'rapport', by: T.tellRapport });
  } else {
    // 알리지 않음: 나중에 멤버가 직접 봄(공지 · 법적 대응은 공개라 더 빨리)
    const after = resp === 'notice' || resp === 'legal' ? 1 : T.findAfterDays;
    fs.hidden.push({ member: m, day: st.day, findDay: st.day + after, uid });
  }
  apply(st, R, `feed:${uid}`, 'feed_troll', deltas);
  const ev = 'TROLL/' + t.item;
  note(st, R, ev, resp); note(st, R, ev, tell ? 'yes' : 'no', 'tell'); note(st, R, ev);
  return null;
}

// ── ④ 팬 계정 ─────────────────────────────────────────
export function toggleFav(st: GameState, R: Rules, fan: string): void {
  const a = ensureFeed(st, R).fans.find((f) => f.id === fan);
  if (a) a.fav = !a.fav;else setFav(st,R,fan,!st.feed?.storyFaves?.includes(fan));
}
export function seenFeed(st: GameState): void {
  if (st.feed) st.feed.badge = 0;
}
/** 소식 탭 배지: 안 본 즐겨찾기 계정 변화 + 답할 일 + 안 읽은 PULSE · BUZZ 글(W04). */
export function feedBadge(st: GameState): number {
  const u = feedUnread(st);
  return (st.feed?.badge ?? 0) + openTasks(st).length + u.posts + u.buzz;
}

/** PULSE 진입 또는 명시적 전체 읽음. BUZZ 개별 글에는 readBuzz를 쓴다. 시계 · 숫자를 바꾸지 않는 표시값. */
export function seenTab(st: GameState, tab: 'pulse' | 'buzz'): void {
  const fs = st.feed;
  if (!fs) return;
  const seen = (fs.seen ??= { pulse: -1, buzz: -1 });
  seen[tab] = abs(st);
}
/** 안 읽은 글: PULSE는 탭 기준, BUZZ는 제목 기준(예약 제외). 공식 글(내가 올린 것)은 뺌. */
export function feedUnread(st: GameState): { posts: number; buzz: number } {
  const fs = st.feed;
  if (!fs) return { posts: 0, buzz: 0 };
  const now = abs(st), seen = fs.seen ?? { pulse: -1, buzz: -1 };
  return {
    posts: fs.posts.filter((p) => p.kind !== 'official' && p.at <= now && p.at > seen.pulse).length,
    buzz: unreadBuzz(st).size,
  };
}

function stageOf(a: FanAccount, R: Rules, day: number): FanStage {
  const F = R.feed.fans;
  if (a.mood < F.away) return 'away';
  if (a.mood < F.quiet || (a.busyUntil !== null && a.busyUntil >= day)) return 'quiet';
  if (a.mood >= F.core) return 'core';
  return 'steady';
}

function fanNight(st: GameState, R: Rules, sigs: FeedSignal[]): string[] {
  const fs = ensureFeed(st, R);
  const F = R.feed.fans;
  const lines: string[] = [];
  for (const a of fs.fans) {
    const def = fanDef(a.id);
    if (!def) continue;
    const start = def.start ?? (def.type === '관찰자' ? F.moodStart - 15 : F.moodStart);
    for (const s of sigs) a.mood += def.moods[s.kind] ?? 0;
    a.mood += (start - a.mood) * F.drift;
    a.mood = Math.max(0, Math.min(100, a.mood));
    const nick=accountAt(st,a.id)?.nick??def.nick;
    const v = { 닉: nick, 그룹: st.group.name || '우리 팀' };
    // 자기 생활(독립 이유): 계정마다 해시로 정해진 날에 며칠 조용해짐
    let line: string | null = null;
    if ((a.busyUntil === null || a.busyUntil < st.day) && hashStr(`${a.id}|life|${st.day}`) % F.lifeEvery === 0 && a.stage !== 'away') {
      const [lo, hi] = F.lifeDays;
      a.busyUntil = st.day + lo + (hashStr(`${a.id}|len|${st.day}`) % (hi - lo + 1));
      a.busyWhy = hashStr(`${a.id}|why|${st.day}`) % def.life.length;
      line = `${nick} 계정 — ${def.life[a.busyWhy]}.`;
    }
    const was = a.stage;
    a.stage = stageOf(a, R, st.day + 1);
    if (!line && a.stage !== was) {
      const t = a.stage === 'away' ? def.awayLine : a.stage === 'quiet' ? def.quietLine : a.stage === 'core' ? def.coreLine : (was === 'quiet' || was === 'away') ? def.backLine : null;
      if (t) line = fill(t, v);
    }
    if (line && a.fav) {
      fs.notes.push({ day: st.day, text: line, fan: a.id });
      fs.badge++;
      lines.push(line);
    }
  }
  trim(fs.notes, R.feed.keep.notes);
  return lines;
}

// 첫날의 빈 채널 복원과 매일 밤의 새 글은 같은 원고를 쓴다.
function publishEarly(st:GameState,R:Rules,t:typeof earlyThreads[number],at:number){
  const fs=ensureFeed(st,R);
  const text=t.text.replaceAll('{그룹}',st.group.name);
  let id:string;
  if(t.tag){
    const b=addBuzz(st,R,t.tag,text,null,at);
    b.excerpt=[t.body,...t.lines];
    id=b.id;
  }else{
    const a=publicName(st,t.author);
    if(!a)return false;
    const account=fs.fans.find(f=>f.id===a.id);
    if(account?.stage==='quiet'||account?.stage==='away')return false;
    if(fs.posts.some(p=>p.kind==='fan'&&identity(st,p)===a.id&&Math.floor(p.at/1440)===st.day))return false;
    const post=addPost(st,R,{at,kind:'fan',author:a.id,byline:{name:a.nick,handle:a.handle},
      text,photo:null,likes:likesFor(st,R,'fan',1),signal:null,lines:[...t.lines],
      replyAt:t.lines.map((_,i)=>at+3+i*5)});
    if(!t.lines.length)post.comments=0;
    id=post.id;
    if(account)account.lastDay=st.day;
  }
  const log=fs.storyLog??={};
  log['early:'+t.key]=id;
  log['early-topic:'+t.topic]=String(st.day);
  return true;
}

/** 자유 편성 첫 주. 확정된 그룹의 소식만 채우며 활동 보상과 공식 글 횟수는 건드리지 않는다. */
export function openingSocial(st: GameState, R: Rules) {
  if (!st.firstWeek08?.free || st.day >= 7 || !st.naming?.group || !st.group.name ||
      !feedOpen(st,R) || st.feed?.openingCovered) return;
  const fs = ensureFeed(st,R);
  fs.openingCovered = true;
  const at = abs(st);
  if (!st.inbox.some(m=>m.channel==='news')) {
    st.inbox.push({id:'opening:lineup',channel:'news',from:'system',to:'manager',
      day:st.day,minute:st.minute,read:false,
      text:`[${st.company.name}] ${st.members.length}인조 신인 그룹 ‘${st.group.name}’ 멤버 공개`});
  }
  const posts=!fs.posts.some(p=>p.at<=at&&!p.rx?.pending);
  const board=!fs.buzz.some(b=>b.at<=at);
  if(earlyPulse(st)){
    if(!st.inbox.some(m=>m.id==='opening:lineup'))return;
    for(const t of earlyThreads)if(t.day===0&&(t.tag?board:posts)&&open(st,'EARLY/'+t.key))publishEarly(st,R,t,at);
    return;
  }
  if (!fs.posts.some(p=>p.at<=at && !p.rx?.pending)) {
    for (const id of ['fan_light','fan_all']) {
      const text = fanDef(id)?.posts[0];
      if (!text || !open(st,'FANACC/'+id)) continue;
      addPost(st,R,{kind:'fan',author:id,text,at,photo:null,signal:null,
        likes:likesFor(st,R,'fan',1),lines:[]});
    }
  }
  if (!fs.buzz.some(b=>b.at<=at)) {
    const v = vars(st,st.members[0]!.id);
    for (const title of ['오늘의 {그룹} 응원 출석','{이름} 생각나서 들어옴']) {
      const tpl = D.buzz.find(t=>t.on==='idle' && t.title===title);
      if (tpl) addBuzz(st,R,tpl.tag,fill(title,v),null,at,title);
    }
  }

}

function fanPosts(st: GameState, R: Rules, n: number) {
  const fs = ensureFeed(st, R);
  const active = fs.fans.filter((a) => a.stage === 'core' || a.stage === 'steady').sort((a, b) => (a.stage === b.stage ? a.id.localeCompare(b.id) : a.stage === 'core' ? -1 : 1));
  const slots=Array.from({length:Math.min(n,active.length)},(_,i)=>active[(i+st.day)%active.length]!);
  for (let i = 0; i < slots.length; i++) {
    const a=slots[i]!;
    if (fs.posts.some((p) => p.author === a.id && Math.floor(p.at / 1440) === st.day)) continue;
    const at=st.day*1440+1290+i*7;
    const life=pickFanLife(st,at,R);
    if(life){
      // If the same author already owns a later slot, move the displaced
      // ordinary writer there. A story should only consume one slot.
      const future=slots.findIndex((writer,j)=>j>i&&writer.id===life.author);
      if(future>=0)slots[future]=a;
      addPost(st,R,{at,kind:'fan',author:life.author,byline:life.byline,text:life.text,
        photo:null,likes:likesFor(st,R,'fan',1),lines:life.lines,replyAt:life.replyAt,signal:null,...(life.quote?{quote:life.quote}:{})});
      rememberFanLife(st,at,life.key);
      const writer=fs.fans.find(f=>f.id===life.author);
      if(writer)writer.lastDay=st.day;
      continue;
    }
    if(open(st,'FANACC/'+a.id))plainFanPost(st,R,a,at);
  }
}

function plainFanPost(st: GameState, R: Rules, a: FanAccount, at: number) {
  const fs = ensureFeed(st, R);
  const def = fanDef(a.id)!;
  const who = st.members.length ? hpick(st.members, `${a.id}|${st.day}`).id : null;
  const v = vars(st, who);
  const photo = def.type === '홈마' || def.type === '편집계' ? fill(`{이름} ${def.type === '홈마' ? '고화질 사진' : '편집 짤'} 한 장면`, v) : null;
  addPost(st, R, {
    at, kind: 'fan', author: a.id, photo, text: fill(hpick(def.posts, `${a.id}|p|${st.day}`), v),
    likes: likesFor(st, R, 'fan', a.stage === 'core' ? 1.3 : 1), lines: hpick(D.comments.fan!, `${a.id}|c|${st.day}`).map((l) => fill(l, v)), signal: null,
  });
  a.lastDay = st.day;
}

// ── 밤: 팬 글 · BUZZ 채우기 · 팬 계정 마음 · 검수 · 악플 · 라이벌 ─────
/** 하루 끝(game.ts, endDay 전에). 같은 날 두 번 불러도 한 번만. 돌려주는 줄 = 즐겨찾기 계정 변화(아침 브리핑용). */
export function feedNight(st: GameState, R: Rules): string[] {
  if (!feedOpen(st, R) || st.phase === 'running') return [];
  const fs = ensureFeed(st, R);
  feedRelease(st, R, (st.day + 1) * 1440 - 1); // 밤 건너뛰기: 오늘 예약 글은 원래 공개 시각으로 모두 푼다
  if (fs.lastNight === st.day) return [];
  fs.lastNight = st.day;
  const P = R.feed.perDay;
  const day = st.day;
  // 답하지 않은 검수는 멤버가 그냥 올림(시한 = 다음 밤)
  if (reviewOpen(st,R)) for (const t of fs.tasks) if (t.kind === 'draft' && t.status === 'open' && t.day <= day) reviewDraft(st, R, t.uid, entrusted(st.teamOps,'posts')&&(t.personalCopy||!safeDraft(D.drafts[t.item],t.cutId))?'block':'ok', true);
  // 숨긴 악플을 멤버가 직접 봄 → 멘탈 · 가드 · 기억 태그
  for (const h of fs.hidden.filter((x) => x.findDay <= day)) {
    const T = R.feed.troll;
    applyEvent(st, { id: `feed:found:${h.uid}`, day, minute: st.minute, kind: 'feed_found', deltas: [
      { kind: 'state', member: h.member, stat: 'mental', by: T.foundMental }, { kind: 'mgr', member: h.member, axis: 'guard', by: T.foundGuard },
    ], contacts: [], memories: [] }, R);
    addMemory(st, `feed:found:${h.uid}`, day, { owner: h.member, targets: ['manager'], targetType: 'manager', tag: '악플_숨김', importance: 2 });
    addSignal(st, R, 'found', [h.member]);
  }
  fs.hidden = fs.hidden.filter((x) => x.findDay > day);
  // 라이벌(DEC-089)
  const rv = rivalOf(st, fs, R)!;
  const rivalDay = fixedRival(st, R)?.debut ?? R.feed.rival.debutDay; // 새 저장: NHF가 우리 데뷔 전(DEC-117)
  if (rv.debuted === null && day >= rivalDay) {
    rv.debuted = day; rv.last = day;
    addSignal(st, R, 'rival_debut', []);
    news(st, 'rival_debut', null);
  } else if (rv.debuted !== null && day - (rv.last ?? day) >= R.feed.rival.everyDays) {
    rv.last = day;
    addSignal(st, R, 'rival', []);
  }
  // 팬 계정 마음(오늘 신호로) → 팬 글
  const sigs = fs.signals.filter((s) => s.day === day);
  const lines = fanNight(st, R, sigs);
  const todayPosts = fs.posts.filter((p) => Math.floor(p.at / 1440) === day).length;
  const want = Math.max(P.fan[0], Math.min(P.fan[1], P.fan[0] + Math.floor(st.group.fandom / 15) + (heat(st, R) >= 1.2 ? 1 : 0)));
  let count = Math.max(P.min - todayPosts, Math.min(want, P.max - todayPosts));
  const intro=publicIntro(st,(day+1)*1440-1);
  // 이전 저장은 게시 결정만 있고 원본 초안이 남지 않을 수 있다.
  const featured=secondMonth(st)&&st.firstWeek08?.decision==='posted'&&
    (intro||(!st.firstWeek08.draft&&!fs.posts.some(p=>p.material==='intro08')))
    ? publicStories.find(x=>day>=x.day&&day<=x.end&&!fs.storyLog?.[logKey(x.key)]) : undefined;
  const story = nextFreePost(st)??featured;
  if (story && count>0 && todayPosts<P.max) {
    const a=publicName(st,story.author);
    if (a && (featured || !fs.posts.some(p=>Math.floor(p.at/1440)===day && identity(st,p)===a.id))) {
      const at=Math.max(abs(st),featured?intro?.at??0:0);
      const post=addPost(st,R,{at,kind:'fan',author:a.id,byline:{name:a.nick,handle:a.handle},
        photo:null,text:story.text,lines:[...story.lines],replyAt:story.lines.map((_,i)=>at+(story.key==='banner'&&i>=18?38:0)),
        likes:likesFor(st,R,'fan',1),signal:null});
      (fs.storyLog??={})[logKey(story.key)]=post.id;
      rememberPublic(st,post,story.key);
      count--;
    }
  }
  // 툴에서 첫 두 달 앞뒤로 옮긴 팬 글은 평소 길 밖에서도 올린다(옮긴 것만)
  const moved=(ev:string)=>when(st,ev,false)&&open(st,ev);
  // 하룻밤에 하나라, 기간을 정해 옮긴 글을 먼저 본다(없으면 원래 차례)
  const soonFirst=()=>[...earlyThreads].sort((a,b)=>rush('EARLY/'+a.key)-rush('EARLY/'+b.key));
  if(earlyPulse(st)){
    const night=Math.max(day*1440+1290,abs(st));
    fs.fans.filter(a=>(a.stage==='core'||a.stage==='steady')&&moved('FANACC/'+a.id)&&!fs.posts.some(p=>p.author===a.id&&Math.floor(p.at/1440)===day))
      .forEach((a,i)=>plainFanPost(st,R,a,night+i*7));
    // 기존 사건과 장편 팬 글 우선. 매일 강제로 핫게를 채우지 않는다.
    const at=Math.max(day*1440+1290,abs(st));
    for(const t of soonFirst()){
      if(!when(st,'EARLY/'+t.key,!!t.day)||!eligible(st,t,at))continue;
      if(rush('EARLY/'+t.key)===1e9&&(t.tag?fs.buzz.some(b=>Math.floor(b.at/1440)===day):count<=0||story))continue;
      if(publishEarly(st,R,t,at))break;
    }
  }else{
    for(const t of soonFirst()){
      const at=Math.max(day*1440+1290,abs(st));
      if(!when(st,'EARLY/'+t.key,false)||!eligible(st,t,at))continue;
      if(publishEarly(st,R,t,at)){if(!t.tag)count--;break}
    }
    fanPosts(st,R,count);
    // BUZZ: 오늘 글이 핫게 수보다 적으면 평소 글로 채움
    const todayBuzz = fs.buzz.filter((b) => Math.floor(b.at / 1440) === day).length;
    // 공개 전인 소재의 후기는 평소 글로 미리 풀지 않는다.
    const debuted = st.company.debutDay != null && st.company.debutDay <= day;
    const teaser = fs.posts.some(p => p.kind === 'official' && p.photo === '콘셉트 티저 사진' && p.at <= abs(st));
    const idle = D.buzz.filter(b => {
      if (b.on !== 'idle') return false;
      switch (threads[b.title]?.after) {
        case 'evaluation': return debuted || !!st.opening?.evals?.length;
        case 'teaser': return teaser;
        case 'debut': return debuted;
        default: return true;
      }
    });
    for (let i = todayBuzz; i < R.feed.hot; i++) {
      const tpl = idle[(hashStr(`${seedKey(st)}|idle|${day}`) + i) % idle.length]!;
      const who = st.members.length ? hpick(st.members, `idle|${day}|${i}`).id : null;
      addBuzz(st, R, tpl.tag, fill(tpl.title, vars(st, who)), null, day * 1440 + 1300 + i * 11, tpl.title);
    }
  }
  // 내일 올 일: 멤버 글 초안 · 악플
  if (st.members.length && reviewOpen({...st,day:day+1},R)) {
    const V = R.feed.review, T = R.feed.troll;
    if (fs.lastDraft === null || day - fs.lastDraft >= V.draftEveryDays) {
      fs.lastDraft = day;
      const draftOk = (i: number) => {
        const d = D.drafts[i]!, partner=feedJson.drafts[i]?.partner;
        if(partner&&!st.members.some(x=>x.id===partner))return false;
        if (feedJson.drafts[i]?.evidence === 'sleep' && !st.members.some(x => x.id === 'T20')) return false;
        // 날 판정: 첫 주 소재 제한 · 시기 꼬리표(story-phase.ts: 녹음 · 티저 · 쇼케이스 글이 그 전에 안 나오게). 툴에서 옮긴 글은 옮긴 때
        return when(st, 'DRAFT/' + i, !(day < 7 && (d.topic?.startsWith('word:') || d.topic?.startsWith('PULSE-V1-'))) && phaseFits(feedJson.drafts[i]?.phase,st,R)) && open(st, 'DRAFT/' + i);
      };
      // 기간을 정해 옮긴 원고가 있으면 그 글 주인의 차례로 먼저 낸다
      const due = D.drafts.map((_, i) => i).filter((i) => rush('DRAFT/' + i) < 1e9 && draftOk(i) && (!D.drafts[i]!.member || st.members.some((x) => x.id === D.drafts[i]!.member)))
        .sort((a, b) => rush('DRAFT/' + a) - rush('DRAFT/' + b))[0];
      const m = st.members.find((x) => x.id === (due === undefined ? undefined : D.drafts[due]!.member)) ?? hpick(st.members, `${seedKey(st)}|draft|${day}`);
      const eligible = cuts.filter(c => {
        const b=bibleEntry(c.id);
        if(c.id.startsWith('PULSE-V1-')&&(!b||b.after||day<7||b.member!==m.id))return false;
        return (!c.afterDebut || st.company.debutDay!=null) &&
          [c.partner,b?.partner].every(id=>!id||st.members.some(other=>other.id===id));
      });
      const cut = due !== undefined ? undefined : chooseCut(fs.photoShelf ?? { count: 0, history: [] }, m.id, eligible, R.feed.photoInterval);
      // 첫 주도 작성자를 확인한다. 이전 시드의 선택이 유효하면 그대로 쓴다.
      const pool = D.drafts.flatMap((d, i) => draftOk(i) && (day < 7 || !d.member || d.member === m.id) ? [i] : []);
      const roll = hashStr(`${seedKey(st)}|${m.id}|draft|${day}`);
      const picked = pool[roll % pool.length]!;
      const owner = D.drafts[picked]?.member;
      const eligibleDrafts = owner && owner !== m.id
        ? pool.filter(i => !D.drafts[i]!.member || D.drafts[i]!.member === m.id)
        : pool;
      // 이전 추첨이 겹칠 때만 다시 고른다. 사진 글의 item 0은 원고 번호가 아니다.
      let item = cut ? 0 : due ?? eligibleDrafts[roll % eligibleDrafts.length]!;
      if (!cut && due === undefined) {
        const recent = new Set(fs.tasks.flatMap(t =>
          t.kind === 'draft' && !t.cutId && t.member === m.id && day + 1 - t.day <= 7
            ? [D.drafts[t.item]?.text] : []));
        if (recent.has(D.drafts[item]?.text)) {
          const fresh = eligibleDrafts.filter(i => {
            const d = D.drafts[i]!;
            return (!d.member || d.member === m.id) && !recent.has(d.text);
          });
          if (fresh.length) item = fresh[roll % fresh.length]!;
        }
      }
      if (cut || eligibleDrafts.length) {
        const uid = `draft:d${day}:${m.id}`;
        const personalCopy=cut?undefined:personalDraft(st,m.id,item);
        fs.tasks.push({ uid, personalCopy, cutId: cut?.id, kind: 'draft', member: m.id, day: day + 1, item, status: 'open', chosen: null });
        if(st.teamOps&&entrusted(st.teamOps,'posts')&&!personalCopy&&safeDraft(D.drafts[item],cut?.id)&&!reviewDraft(st,R,uid,'ok',false,undefined,true)){
          st.teamOps.numbers.drafts=(st.teamOps.numbers.drafts??0)+1
          logWork(st,st.teamOps,'post',1)
        }else st.inbox.push({ id: `feed:${uid}`, day, minute: 1380, channel: 'mail', from: m.id, to: 'manager',
          text: `PULSE에 올려도 될까요? 「${bibleEntry(cut?.id)?.text ?? cut?.caption ?? personalCopy?.text ?? D.drafts[item]!.text}」 (PULSE에서 검수)`, read: false });
      }
    }
    const pressure = st.group.opinion < T.opinionBelow || st.group.popularity >= T.popularityAtLeast;
    const trolls = D.trolls.flatMap((_, i) => when(st, 'TROLL/' + i, day >= T.startDay) && open(st, 'TROLL/' + i) ? [i] : []);
    if (trolls.length && pressure && (fs.lastTroll === null || day - fs.lastTroll >= T.everyDays)) {
      fs.lastTroll = day;
      const m = hpick(st.members, `${seedKey(st)}|troll|${day}`);
      const item = trolls.filter((i) => rush('TROLL/' + i) < 1e9).sort((a, b) => rush('TROLL/' + a) - rush('TROLL/' + b))[0] ?? trolls[hashStr(`${seedKey(st)}|${m.id}|troll|${day}`) % trolls.length]!;
      const uid = `troll:d${day}:${m.id}`;
      fs.tasks.push({ uid, kind: 'troll', member: m.id, day: day + 1, item, status: 'open', chosen: null });
      const text = fill(D.trolls[item]!.text, vars(st, m.id));
      st.inbox.push({ id: `feed:${uid}`, day, minute: 1385, channel: 'mail', from: 'system', to: 'manager', text: `[모니터링] ${text} (브리핑 › PULSE에서 대응)`, read: false });
      addSignal(st, R, 'troll', [m.id]);
    }
  }
  trim(fs.tasks, 30);
  return lines;
}

// ── 화면용(숨김 값 없음) ──────────────────────────────
export interface PostView { material?:string; reviewPhoto?:FeedPost['reviewPhoto']; personalId?:string; attachment?:string; byline?:FeedPost["byline"]; /** 역할 이름(공식 · 멤버 · 팬 유형) · 핸들(팬 계정만, 없으면 null) */ role: string; handle: string | null; /** 멤버 글이면 멤버 id · 팬 글이면 팬 계정 id · 공식은 null(프사 · 프로필 이동용) */ authorId: string | null; /** 인용한 원글(있을 때만) */ quote: QuoteView | null; cutId?: string; /** 올라온 시각(절대 분) · 안 읽음(내 공식 글 · 예약은 제외) — 브리핑 피드가 시간순 · 맨 위 고정에 씀 */ at: number; unread: boolean; id: string; kind: PostKind; author: string; tag: string; photo: string | null; text: string; likes: number; comments: number; lines: string[]; similar: number; when: string; frozen: boolean; scheduled: boolean; members: string[]; subjects: SubjectsView | null; src: SrcView | null }
export interface HotView { at: number; unread: boolean; id: string; tag: BuzzTag; title: string; up: number; members: string[]; subjects: SubjectsView | null; src: SrcView | null }
/** 글이 가리키는 실제 근원(업무 결과 · 사건). 없으면 null — 만들어 내지 않음. */
export interface SrcView { kind: 'task' | 'incident'; id: string; label: string; day: number }
export interface TrendView { word: string; members: string[] }
export interface FanView { id: string; nick: string; handle: string; type: string; fav: boolean; status: string; last: string | null }
export interface TaskView { cutId?: string; uid: string; kind: 'draft' | 'troll'; member: string; text: string; why: string | null; /** 검수만: 이 DAY(0부터) 밤까지 답이 없으면 멤버가 원문으로 올림 */ deadlineDay: number | null }
/** 검수 요청 메일이 가리키는 검수 한 건(메일 → 그 카드로 가는 버튼 · 이미 처리했으면 결과). 메일 읽음과 승인은 따로. 검수 메일이 아니면 null. */
export interface ReviewMail { uid: string; member: string; open: boolean; deadlineDay: number; result: 'ok' | 'fix' | 'block' | 'auto' | 'expired' | null }
export function reviewMail(st: GameState, m: Message): ReviewMail | null {
  const uid = /^feed:(draft:.+)$/.exec(m.id)?.[1];
  const t = uid ? st.feed?.tasks.find((x) => x.uid === uid && x.kind === 'draft') : undefined;
  if (!t) return null;
  return { uid: t.uid, member: nameOf(st, t.member), open: t.status === 'open', deadlineDay: t.day, result: t.status === 'open' ? null : t.auto ? 'auto' : (t.chosen as 'ok' | 'fix' | 'block' | 'expired') };
}

const whenOf = (at: number, now: number) => {
  const d = Math.floor((now - at) / 60);
  return now < at ? '예약' : d < 1 ? '방금' : d < 24 ? `${d}시간 전` : `${Math.floor(d / 24)}일 전`;
};

/** 인용한 원글 한 줄(실제 글이 남아 있을 때만). */
export interface QuoteView { fan?:string; id: string; author: string; text: string; cutId?: string }

/** 글이 가리키는 사람(이름): 사진 속 · 걱정 댓글이 지목한 · 쓴 사람. 단체 사진이면 지목된 사람만 members에(전체를 한 명이 대신하지 않음). */
export interface SubjectsView { photo: string[]; pointed: string[]; author: string | null; scope: 'member' | 'group' }
/**
 * 글 · 해석을 만든 신호의 멤버 이름 + 실제 근원. PULSE 글(sigId)과 BUZZ 글(signal)이 같은 신호를 읽어 같은 사람이 나옴.
 * 신호가 없으면(옛 저장 · 아직 공개 전 예약 · 신호 없는 글) 비어 있음 — 읽기만, 짐작해서 만들지 않음.
 */
function relOf(st: GameState, signal: string | null | undefined): { members: string[]; src: SrcView | null; subjects: SubjectsView | null } {
  const sig = signal ? st.feed?.signals.find((x) => x.id === signal) : undefined;
  if (!sig) return { members: [], src: null, subjects: null };
  const src = sig.src ? { ...sig.src, day: sig.day } : null;
  const names = (ids: string[]) => ids.map((id) => nameOf(st, id)).filter(Boolean);
  const sj = sig.subjects;
  if (!sj) return { members: names(sig.members), src, subjects: null };
  const ids = sj.scope === 'group' ? sj.pointed : [...new Set([...sj.pointed, ...sj.photo, ...(sj.author ? [sj.author] : [])])];
  return { members: names(ids), src, subjects: { photo: names(sj.photo), pointed: names(sj.pointed), author: sj.author ? nameOf(st, sj.author) || null : null, scope: sj.scope } };
}

/** 지금 화면에 실제로 보이는 댓글 줄(최대 3). 보이는 수 = 곡선이 올린 댓글 수. 사건 조건(link-events feedline)도 이 줄만 읽음(P0-3). id = 줄의 뜻 id(없으면 ''). */
export function visibleLines(p: FeedPost, now: number, R: Rules): { text: string; id: string }[] {
  if((p.personalId||p.replyAt)&&now>=p.at)return p.lines.filter((_,i)=>(p.replyAt?.[i]??p.at)<=now).map(text=>({text,id:''}));
  const comments = reactions(p, 'comments', now, R);
  if (comments <= 0 || p.at > now) return [];
  return p.lines.slice(0, Math.min(3, comments)).map((text, i) => ({ text, id: p.lineIds?.[i] ?? '' }));
}

/** 팬 글의 이름표. 옛 이름으로 적힌 글도, 이름표 없이 저장된 글도 그 글이 올라온 때의 프로필로 보여 준다(저장은 그대로). */
function bylineOf(st: GameState, p: FeedPost) {
  const who = p.kind === 'fan' ? accountAt(st, identity(st, p), p.at) : undefined;
  return who ? { name: who.nick, handle: who.handle } : p.byline;
}

/** 인용한 원글: 글 id가 가리키는 글이 지금 보이는 상태로 남아 있을 때만. 없으면 null(줄 · 숫자를 그리지 않음). */
function quoteOf(st: GameState, p: FeedPost, now: number,R:Rules): QuoteView | null {
  if (!p.quote) return null;
  const o = st.feed?.posts.find((x) => x.id === p.quote) ?? st.feed?.personal?.archive?.[p.quote];
  if (!o || o.at > now || o.rx?.pending) return null;
  const author = o.kind === 'official' ? `${st.group.name || '우리 팀'} 공식` : o.kind === 'member' ? nameOf(st, o.author) || '멤버' : fanDef(o.author)?.nick ?? '팬 계정';
  if(p.quoteLine!==undefined){
    const line=visibleLines(o,now,R)[p.quoteLine]?.text;
    if(!line)return null;
    const [name,...rest]=line.split('　');
    const fan=lineAuthor(st,line,o.replyAt?.[p.quoteLine]??o.at);
    return {id:o.id,author:fan?.nick??name!,text:rest.join('　'),fan:fan?.id};
  }
  return { id: o.id, author:bylineOf(st,o)?.name??author, text: o.text, ...(o.cutId ? { cutId: o.cutId } : {}) };
}

export function pulseView(st: GameState, R: Rules, limit = 30): PostView[] {
  const now = abs(st);
  const seen = st.feed?.seen ?? { pulse: -1, buzz: -1 };
  return (st.feed?.posts ?? []).slice().sort((a, b) => b.at - a.at).slice(0, limit).map((p) => {
    const lines=visibleLines(p,now,R).map(l=>namedLine(st,l.text,p.at)), byline=bylineOf(st,p);
    const likes = reactions(p, 'likes', now, R), comments = Math.max(lines.length,reactions(p, 'comments', now, R));
    const author = p.kind === 'official' ? `${st.group.name || '우리 팀'} 공식` : p.kind === 'member' ? nameOf(st, p.author) || '멤버' : fanDef(p.author)?.nick ?? '팬 계정';
    const tag = p.kind === 'official' ? '공식' : p.kind === 'member' ? '멤버' : '@' + (byline?.handle ?? fanDef(p.author)?.handle ?? 'fan');
    return {
      at: p.at, unread: p.kind !== 'official' && p.at <= now && p.at > seen.pulse,
      id: p.id, material:p.material, reviewPhoto:p.reviewPhoto, cutId: p.cutId, kind: p.kind, author:byline?.name??author, byline, personalId:p.personalId, attachment:p.attachment, tag, photo: p.photo, text: p.text, likes, comments,
      role: p.kind === 'official' ? '공식' : p.kind === 'member' ? '멤버' : fanDef(p.author)?.type ?? '팬', handle: p.kind === 'fan' ? byline?.handle??fanDef(p.author)?.handle ?? null : null,
      authorId: p.kind === 'official' ? null : identity(st,p), quote: quoteOf(st, p, now,R),
      lines, similar: Math.max(0, comments - Math.max(3,lines.length)),
      when: whenOf(p.at, now), frozen: frozen(p.at, now, R), scheduled: now < p.at || !!p.rx?.pending, ...relOf(st, p.sigId ?? p.signal),
    };
  });
}

/** 글 · 해석을 만든 사건 · 업무 원본 키(없으면 null). 같은 장면을 제목만 바꿔 다시 보이지 않게 묶는 기준. */
function originOf(st: GameState, signal: string | null | undefined): string | null {
  const sig = signal ? st.feed?.signals.find((x) => x.id === signal) : undefined;
  return sig?.src ? `${sig.src.kind}:${sig.src.id}` : null;
}

// 한 제목은 한 글로 묶는다. 예약분과 지난 글에는 열람 표시를 남기지 않는다.
function recentBuzz(st: GameState) {
  const now = abs(st);
  return (st.feed?.buzz ?? []).filter(b => b.at <= now && now - b.at < 48 * 60);
}

function unreadBuzz(st: GameState) {
  const seen = st.feed?.seen?.buzz ?? -1;
  return new Set(recentBuzz(st).filter(b => !b.read && b.at > seen).map(b => b.title));
}

export function readBuzz(st: GameState, id: string) {
  const posts = recentBuzz(st);
  const selected = posts.find(b => b.id === id);
  if (selected) for (const b of posts) if (b.title === selected.title) b.read = true;
}

function rankedBuzz(st: GameState, R: Rules) {
  const now = abs(st);
  const unread = unreadBuzz(st);
  return recentBuzz(st)
    .map(b => ({ at:b.at, unread:unread.has(b.title), id:b.id, tag:b.tag, title:b.title,
      up:shown(b.up,b.at,now,R), origin:originOf(st,b.signal), ...relOf(st,b.signal) }))
    .sort((a,b) => b.up - a.up || a.id.localeCompare(b.id))
    .filter((h,i,all) => all.findIndex(x => x.title === h.title) === i);
}

export function buzzBoard(st: GameState, R: Rules) {
  const posts = recentBuzz(st);
  const signals = new Map(st.feed?.signals.map(sig => [sig.id, sig]));
  return rankedBuzz(st,R).map(({origin, ...h}) => {
    const post = posts.find(b => b.id === h.id)!;
    const keywords = posts.filter(b => b.title === h.title).flatMap(b => {
      const sig = b.signal && signals.get(b.signal);
      if (!sig || !D.keywords[sig.kind]) return [];
      return [fill(D.keywords[sig.kind]!, vars(st, sig.members[0] ?? null))];
    });
    const copy = post.template && Object.hasOwn(threads, post.template)
      ? threads[post.template] : undefined;
    return {...h, when:whenOf(h.at,abs(st)), keywords, body:copy?.body ?? post.excerpt?.[0], replies:copy?.replies ?? post.excerpt?.slice(1) ?? []};
  });
}

/** 핫게 5: 최근 이틀 글 중 지금 추천이 많은 순. */
export function hotView(st: GameState, R: Rules): HotView[] {
  return rankedBuzz(st,R)
    // 같은 사건 · 업무 원본에서 나온 해석 제목은 대표 하나만(추천이 가장 큰 것, 위에서 정렬됨). 빈자리를 같은 소재로 채우지 않음.
    .filter((h, _i, all) => { const o = h.origin; return o === null || all.find((x) => x.origin === o) === h; })
    .map(({ origin: _o, ...h }) => h)
    .slice(0, R.feed.hot);
}

/** 실시간 키워드 3~5: 최근 하루 신호에서(많이 · 최근 순), 모자라면 그룹 · 멤버 이름. */
export function keywordsView(st: GameState, R: Rules): string[] {
  const now = abs(st);
  const [lo, hi] = R.feed.keywords;
  const recent = (st.feed?.signals ?? []).filter((s) => now - (s.day * 1440 + s.minute) < 24 * 60 && D.keywords[s.kind]);
  const score = new Map<string, number>();
  for (const s of recent) {
    const w = fill(D.keywords[s.kind]!, vars(st, s.members[0] ?? null));
    score.set(w, (score.get(w) ?? 0) + 1 + s.day * 1440 / 1e7);
  }
  const out = [...score.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([w]) => w).slice(0, hi);
  for (const w of [st.group.name || '우리 팀', ...st.members.map((m) => m.name)]) if (out.length < lo && !out.includes(w)) out.push(w);
  return out;
}

/** 실시간 트렌드: 최근 하루 실제 신호의 키워드만(멤버 이름으로 메우지 않음). 키워드에 걸린 멤버는 언급으로만. 멤버별 순위 없음. */
export function trendsView(st: GameState, R: Rules): TrendView[] {
  const now = abs(st);
  const recent = (st.feed?.signals ?? []).filter((s) => s.day * 1440 + s.minute <= now && now - (s.day * 1440 + s.minute) < 24 * 60 && D.keywords[s.kind]);
  const score = new Map<string, { n: number; members: string[] }>();
  for (const s of recent) {
    const w = fill(D.keywords[s.kind]!, vars(st, s.members[0] ?? null));
    const cur = score.get(w) ?? { n: 0, members: [] };
    cur.n += 1 + s.day * 1440 / 1e7;
    for (const id of s.members) { const nm = nameOf(st, id); if (nm && !cur.members.includes(nm)) cur.members.push(nm); }
    score.set(w, cur);
  }
  return [...score.entries()].sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0])).slice(0, R.feed.keywords[1]).map(([word, v]) => ({ word, members: v.members }));
}

// ── 메일 · 기사(업무폰 줄 설명, W04) ───────────────────
export interface MailMeta {
  /** 사내 기록: 소셜이 열리기 전 결과 후속 메일(공개 글이 아님). */
  record: boolean;
  /** 이 메일이 가리키는 실제 업무 결과(후속 기록 sourceEventId가 있을 때만). */
  src: SrcView | null;
  /** 답할 일: need 답 필요 · done 답함 · expired 시한 지나 멤버가 정함. 선택지가 없는 연락은 null. */
  answer: 'need' | 'done' | 'expired' | null;
  /** 답 기한(절대 게임 분). 답 필요일 때만. */
  deadline: number | null;
}
export function mailMeta(st: GameState, m: Message): MailMeta {
  const fu = /^fu:(.+):report$/.exec(m.id);
  const f = fu ? st.followups?.list.find((x) => x.sourceEventId === fu[1]) : undefined;
  const inc = m.incident ? st.incidents.find((i) => i.uid === m.incident) : undefined;
  return {
    record: !!fu,
    src: f ? { kind: 'task', id: f.sourceEventId, label: taskDef(f.task)?.name ?? '', day: f.day } : null,
    answer: inc ? (inc.status === 'open' ? 'need' : inc.status === 'done' ? 'done' : 'expired') : null,
    deadline: inc && inc.status === 'open' ? dueOf(st, inc) : null,
  };
}

const STATUS: Record<FanStage, string> = { core: '요즘 자주 올림', steady: '가끔 올림', quiet: '조용함', away: '떠남' };
export function fansView(st: GameState, R: Rules): FanView[] {
  const fs = ensureFeed(st, R);
  const active=fs.fans.map((a) => {
    const def = fanDef(a.id)!;
    const last = fs.posts.slice().reverse().find((p) => p.kind==="fan" && identity(st,p)===a.id && p.at<=abs(st));
    const busy = a.busyUntil !== null && a.busyUntil >= st.day && a.stage !== 'away';
    const profile=accountAt(st,a.id)!;
    return { id: a.id, nick: profile.nick, handle: profile.handle, type: def.type, fav: a.fav, status: busy ? `조용함 · ${def.life[a.busyWhy]}` : STATUS[a.stage], last: last?.text ?? null };
  });
  return active.concat(extras(st).map(id=>{
    const {nick,handle}=publicName(st,id)!;
    const last=fs.posts.slice().reverse().find(p=>p.kind==='fan'&&p.at<=abs(st)&&identity(st,p)===id);
    return {id,nick,handle,type:'팬',fav:!!fs.storyFaves?.includes(id),status:last?'최근 대화에 참여':'팬 계정',last:last?.text??null};
  }));
}

export function tasksView(st: GameState): TaskView[] {
  return openTasks(st).map((t) => {
    const name = nameOf(st, t.member);
    if (t.kind === 'draft') return { uid: t.uid, kind: t.kind, member: name, cutId: t.cutId, text: bibleEntry(t.cutId)?.text ?? cutById(t.cutId)?.caption ?? t.personalCopy?.text ?? D.drafts[t.item]!.text, why: null, deadlineDay: t.day };
    return { uid: t.uid, kind: t.kind, member: name, text: fill(D.trolls[t.item]!.text, vars(st, t.member)), why: D.trolls[t.item]!.rumor ? '소문' : '악플', deadlineDay: null };
  });
}

export function notesView(st: GameState): { day: number; text: string }[] {
  return (st.feed?.notes ?? []).slice(-8).reverse().map((n) => ({ day: n.day, text: n.text }));
}


// ── PULSE 화면용(승인안 2026-12-13): 피드 · 팬 계정 · 멤버 글 검수 · 공식 글 ─────────────
export type FeedScope = 'all' | 'group' | 'fav';
/**
 * 피드에 실제로 나오는 글: 공개 시각이 지난 글만(예약 글은 시각 전까지 안 보임), 시간순(새 글 먼저).
 * scope group = 공식 · 멤버 글 / fav = 관심 등록한 팬 계정 글 / all = 전부.
 */
export function feedView(st: GameState, R: Rules, scope: FeedScope = 'all', limit = 30): PostView[] {
  const fav = new Set((st.feed?.fans ?? []).filter((f) => f.fav).map((f) => f.id));
  for(const id of st.feed?.storyFaves??[])fav.add(id);
  return pulseView(st, R, 200)
    .filter((p) => !p.scheduled)
    .filter((p) => scope === 'all' || (scope === 'group' ? p.kind !== 'fan' : p.kind === 'fan' && !!p.authorId && fav.has(p.authorId)))
    .sort((a, b) => b.at - a.at)
    // 같은 원본(업무 · 사건)을 다룬 팬 글은 대표 하나만(좋아요 큰 쪽). 공식 · 멤버 글(직접 원문)과 원본 없는 글은 그대로 둠.
    .filter((p, _i, all) => {
      if (p.kind !== 'fan') return true;
      const o = originOf(st, postSignal(st, p.id));
      if (o === null) return true;
      const same = all.filter((x) => x.kind === 'fan' && originOf(st, postSignal(st, x.id)) === o);
      const best = same.reduce((a, b) => (b.likes > a.likes || (b.likes === a.likes && b.at > a.at) ? b : a));
      return best === p;
    })
    .slice(0, limit);
}
const postSignal = (st: GameState, id: string) => { const p = st.feed?.posts.find((x) => x.id === id); return p ? p.sigId ?? p.signal : null; };

/** 예약해 둔(아직 공개 전인) 공식 글. 없으면 null. */
export function scheduledOfficial(st: GameState): { id: string; at: number; day: number; minute: number; text: string } | null {
  const now = abs(st);
  const p = (st.feed?.posts ?? []).filter((x) => x.kind === 'official' && x.at > now).sort((a, b) => a.at - b.at)[0];
  return p ? { id: p.id, at: p.at, day: Math.floor(p.at / 1440), minute: p.at % 1440, text: p.text } : null;
}

/** 피드 맨 위 안내 한 줄. 검수 · 대응이 있으면 그것, 없으면 예약 확인, 없으면 글쓰기. 닫혀 있으면 null. */
export type FeedNotice =
  | { kind: 'review'; n: number; uid: string }
  | { kind: 'response'; n: number; uid: string }
  | { kind: 'scheduled'; at: number; day: number; minute: number }
  | { kind: 'write'; left: number }
  | { kind: 'rest' };
export function feedNotice(st: GameState, R: Rules): FeedNotice | null {
  if (!feedOpen(st, R)) return null;
  const tasks = openTasks(st);
  const rv = tasks.filter((t) => t.kind === 'draft');
  if (rv.length) return { kind: 'review', n: rv.length, uid: rv[0]!.uid };
  const rs = tasks.filter((t) => t.kind === 'troll');
  if (rs.length) return { kind: 'response', n: rs.length, uid: rs[0]!.uid };
  const sc = scheduledOfficial(st);
  if (sc) return { kind: 'scheduled', at: sc.at, day: sc.day, minute: sc.minute };
  const left = officialLeft(st, R);
  return left > 0 ? { kind: 'write', left } : { kind: 'rest' };
}

/** 멤버 글 검수 한 건: 비공개 원문 · 사진 · 확인할 단서 · 선택마다 공개될 문구(막으면 null). 읽기만 한다(고르는 것만으로 올라가지 않음). */
export interface ReviewPlan {
  uid: string; member: string; memberId: string; original: string; cutId?: string; photoNote: string | null;
  clues: string[];
  publish: Record<DraftChoice, string | null>;
  deadlineDay: number;
}
export function reviewPlan(st: GameState, uid: string): ReviewPlan | null {
  const t = openTasks(st).find((x) => x.uid === uid && x.kind === 'draft');
  if (!t) return null;
  const d = D.drafts[t.item]!;
  const cut = cutById(t.cutId);
  const original = bibleEntry(cut?.id)?.text ?? cut?.caption ?? t.personalCopy?.text ?? d.text;
  const fixed = cut ? approvedRevision(cut.id)?.caption ?? cut.fixed ?? cut.caption : t.personalCopy?.fixed ?? d.fixed;
  // 단서: 글 틀에 적힌 위험 이유(있을 때만). 사진 첨부는 따로 알려 줌. 짐작해서 만들지 않음.
  const clues = cut ? [] : d.risky && d.why ? [d.why] : [];
  return {
    uid, member: nameOf(st, t.member), memberId: t.member, original, cutId: cut?.id, photoNote: cut ? cut.alt : null,
    clues, publish: { ok: original, fix: fixed, block: null }, deadlineDay: t.day,
  };
}

/** 팬 계정 프로필. 첫 언급 = 이 계정이 남긴 가장 오래된 글(기록에 있을 때만, 없으면 null). 성장 지표 · 숨김 값은 없음. */
export interface FanProfile {
  id: string; nick: string; handle: string; type: string; interest: boolean; status: string; bio: string;
  archive: ReturnType<typeof profileArchive>;
  first: { day: number; text: string } | null; posts: PostView[];
}
export function fanProfile(st: GameState, R: Rules, id: string): FanProfile | null {
  const def = fanDef(id);
  const v = fansView(st, R).find((f) => f.id === id);
  if (!v) return null;
  const mine = (st.feed?.posts ?? []).filter((p) => p.kind === 'fan' && identity(st,p) === id && p.at <= abs(st) && !p.rx?.pending).sort((a, b) => a.at - b.at);
  const first = mine[0];
  const posts = pulseView(st, R, 200).filter((p) => p.kind === 'fan' && p.authorId === id && !p.scheduled).slice(0, 8);
  return {
    id, nick:v.nick, handle:v.handle, type:v.type, interest:v.fav, status:v.status, bio:accountAt(st,id)?.bio??def?.bio??'',
    archive:profileArchive(st,id),
    first: first ? { day: Math.floor(first.at / 1440), text: first.text } : null, posts,
  };
}

/** 관심 등록을 켜거나 끔(이미 그 상태면 아무것도 안 함). 수첩의 팬 계정 즐겨찾기와 같은 값. */
export function setFav(st: GameState, R: Rules, fan: string, on: boolean): void {
  const a = ensureFeed(st, R).fans.find((f) => f.id === fan);
  if (a) a.fav = on;
  else if(extras(st).includes(fan)){
    const fs=ensureFeed(st,R), ids=new Set(fs.storyFaves);
    if(on)ids.add(fan);else ids.delete(fan);
    fs.storyFaves=[...ids];
  }
}

/** 개인 활동 공개. 작성할 팬이 쉬는 날에도 BUZZ에는 공개 소식이 남는다. */
export function feedProject(st: GameState, R: Rules, job: string, member: string,
  copy: { author: string; text: string; lines: string[]; buzz: string }, tag: BuzzTag, mult: number) {
  if (!feedOpen(st, R)) return;
  const fs = ensureFeed(st, R);
  const fan = fs.fans.find(a => a.id === copy.author && (a.stage === 'core' || a.stage === 'steady')
    && (a.busyUntil === null || a.busyUntil < st.day));
  const sig = addSignal(st, R, 'project_' + job, [member], fan ? copy.text : null, {}, undefined,
    { subjects: { photo: [], pointed: [member], author: null, scope: 'member' } });
  if (!sig) return;
  sig.buzz = copy.buzz;
  addBuzz(st, R, tag, copy.buzz, sig.id);
  if (fan) addPost(st, R, { at: abs(st), kind: 'fan', author: fan.id, photo: null,
    text: copy.text, likes: likesFor(st, R, 'fan', mult), lines: copy.lines, signal: sig.id, sigId: sig.id });
}

/** 분량 논쟁에 대한 회사의 긴급 게시물. 정기 예약 글과 별도로 처리한다. */
export function feedResponse(st: GameState, R: Rules, text: string, photo: string | null, lines: string[], mult: number) {
  if (!feedOpen(st,R)) return;
  addPost(st,R,{ at: abs(st), kind: 'official', author: 'official', photo, text,
    likes: likesFor(st,R,'official',mult), lines: [...lines], signal: null });
}

// Older public originals can be opened from a later quotation without bumping the timeline.
export function archivedPersonal(s:GameState,R:Rules,id:string){
  const fs=s.feed,old=fs?.personal?.archive?.[id];
  if(!fs||!old||old.at>abs(s)||old.rx?.pending)return;
  return pulseView({...s,feed:{...fs,posts:[old]}},R)[0];
}

import {footage,sameAir,type Air} from './ending';
import STAGE_TEXT from '../../data/stage-day.json';

// 방송에 나온 사람만 공개 글에 연결한다. 매니저 수첩이나 준비 일정을 참조하지 않는다.
/** who = 엔딩에 잡힌 사람(DEC-204): 멤버 id · 'duo' · 생략하면 예전처럼 준비가 되어 있으면 두 사람, 아니면 준희. 만든 BUZZ id를 돌려줌. */
export function airEnding(s:GameState,R:Rules,show:string,grade:string,who='duo'){
 const air=airToday(s,show); if(!air || !feedOpen(s,R))return;
 const plan=s.endingRecords?.find(x=>sameAir(x,air));
 if(plan?.aired)return;
 if(who!=='duo'&&who!=='T20'){
   if(plan)plan.who=who;
   // 다른 멤버의 팬 글은 아직 없음(data/stage-day.json reactions, _todo codex) — 지어내지 않음
   const copy=(STAGE_TEXT.reactions as unknown as Record<string,{title:string;lines:string[]}|null>)[who];
   if(!copy)return;
   const b=addBuzz(s,R,'밈',air.label+' · '+copy.title,null);
   b.excerpt=[...copy.lines];
   return b.id;
 }
 if(!s.members.some(m=>m.id==='T20'))return;
 const duo=!!(who==='duo'&&plan?.kind==='duo'&&plan.ok&&plan.prepared<s.day&&s.members.some(m=>m.id==='T02')&&
   (grade==='great'||grade==='success'));
 const record:import("./ending").EndingRecord=plan??{...air,kind:'keep' as const,prepared:s.day,ok:true};
 if(!plan)(s.endingRecords??=[]).push(record);
 const last=s.endingRecords?.find(x=>x.cycle===air.cycle&&x.aired);
 record.aired=duo?'duo':'single';
 const first=!last&&!plan&&s.members.some(m=>m.id==='T02');
 record.shot=duo?'duo':first?'first':'single';
 const title=duo?'준희가 옆으로 비키니까 태건이 나오네 ㅋㅋ':first?'준희 엔딩에 옆에서 브이 한 거 누구야?':'오늘 준희 엔딩 봤어?';
 const b=addBuzz(s,R,'밈',air.label+' · '+title,null);
 b.excerpt=duo?['준희가 갑자기 옆으로 가길래 자리 잘못 잡았나 했는데. 태건이 들어오라고 비켜 준 거였어 ㅋㅋ','둘이 눈 마주치자마자 웃는 거 봐']:
   first?['오른쪽에서 손 들어오잖아. 준희가 그거 보고 웃은 거 같은데 나만 보여?','준희는 마이크 두 손으로 들고 있음']:
   ['마이크 한 손으로 옮기더니 직접 브이 하더라. 손가락 펴기도 전에 카메라 빠질까 봐 내가 다 급했음','캡처했는데 손만 흔들림 ㅋㅋ'];
 record.buzz=b.id;
 return b.id;
}
/** 오늘 그 방송의 일정(준비 기능 broadcasts는 준희가 있는 팀만 돌려줘서 따로 읽음). */
function airToday(s:GameState,show:string):Air|undefined{
 const a=s.activity, day=a?.sched?.[s.day];
 if(!a||a.phase!=='live')return;
 const item=[day?.am,day?.pm].find(x=>x?.show===show&&['act_live','act_prerec'].includes(x.task));
 return item&&{day:s.day,cycle:a.cycle,show,label:item.label};
}

export const endingPhoto='태건 · 엔딩 연습 영상';
export function publishEnding(s:GameState,R:Rules,air:Omit<Air,'label'>){
 const take=footage(s).find(x=>sameAir(x,air));
 if(!take||!s.members.some(m=>m.id==='T02')||!officialLeft(s,R)||scheduledOfficial(s))return false;
 const fs=ensureFeed(s,R);
 const p=addPost(s,R,{at:abs(s),kind:'official',author:'official',photo:endingPhoto,
   text:'카메라를 찾은 태건이의 첫 번째 테이크 ✌',likes:likesFor(s,R,'official',1),lines:[],signal:null});
 fs.officialDay=s.day;
 take.published=p.id;
 const b=addBuzz(s,R,'밈','태건이 엔딩 연습 영상 올라옴 · DAY '+(s.day+1),null);
 take.filmBuzz=b.id;
 b.excerpt=['태건이 브이 할 때 손가락 하나씩 펴는 거 봐 ㅋㅋ','가위바위보 맨날 늦게 낼 듯'];
 return true;
}

// 직접 찍은 영상만 보관함에 두고, 게시 확인 뒤에만 원본과 팬 답글을 연결한다.
import {draftCuts,takeText,takeLines,now8,inEight,clipKey} from './free-eight';
import {cuts as sceneCuts} from './free-eight-copy';
export function publishEight(s:GameState,R:Rules,key:string,way:'post'|'keep'|'live'){
 if(!inEight(s)||!feedOpen(s,R))return false;
 const t=draftCuts(s).find(x=>x.key===key);
 if(!t||t.code.startsWith('L')!==(way==='live'))return false;
 if(t.door==='private')return false;
 const [ev,beat]=clipKey(t);
 if(way==='keep'){
   t.kept=true;
   note(s,R,ev,way,beat);note(s,R,ev);
   const d=t.door&&doorState(s);
   if(d)d.keepAt=now8(s);
   return true;
 }
 const fs=ensureFeed(s,R);
 if(way==='post'&&(!officialLeft(s,R)||scheduledOfficial(s)))return false;
 const at=now8(s),lines=takeLines(t);
 const p=addPost(s,R,{at,kind:'official',author:'official',text:(way==='live'?'라이브 다시 보기 · ':'')+takeText(t),photo:null,
   likes:likesFor(s,R,'official',1),lines,replyAt:lines.map((_,i)=>at+(t.door?([3,8,13,28,47][i]??48):3+5*i)),signal:null});
 if(way==='post')fs.officialDay=s.day;
 t.source=p.id;t.at=at;
 note(s,R,ev,way==='live'?undefined:way,beat);note(s,R,ev);
 if(t.pair&&publishPair(s,t)){
   applyEvent(s,{id:'pair/'+key,kind:'duo_request',day:s.day,minute:s.minute,contacts:[],memories:[],
     deltas:[{kind:'group',key:'fandom',by:1}]},R);
 }
 if(t.extra){
   const source=s.incidents.find(i=>i.page8?.code===t.extra&&i.chosen==='use'&&!i.page8?.used);
   if(source?.page8&&s.day-source.day<=7){
     source.page8.used=true;
     applyEvent(s,{id:'take8/'+key,kind:'good_review',day:s.day,minute:s.minute,contacts:[],memories:[],deltas:[
      {kind:'group',key:'popularity',by:1.5},{kind:'group',key:'fandom',by:0.5},{kind:'group',key:'opinion',by:1.5},
      {kind:'skill',member:source.members[0]!,skill:'stage',by:0.5},{kind:'state',member:source.members[0]!,stat:'motivation',by:3}
     ]},R)
   }
 }
 return true;
}
function followArticle(s:GameState,R:Rules,i:GameState['incidents'][number]){
 const p=i.page8!,cut=sceneCuts[p.code];
 if(!cut||i.status!=='done')return;
 if(i.chosen==='reveal'){
   addPost(s,R,{at:now8(s),kind:'official',author:'official',photo:null,text:cut.next,likes:likesFor(s,R,'official',1),signal:null,lines:[]});
 }else if(i.chosen==='wait'||i.chosen==='skip'&&p.code==='G3'){
   const post=s.feed?.posts.find(x=>x.id===s.filmBook?.takes.find(t=>t.key===p.take)?.source);
   if(post?.replyAt){
    post.lines.push(i.chosen==='skip'?'모과　제가 두 분 이름 바꿔 적었어요 지금 고쳤습니다':'앞에 몇 초 더 있어요. '+cut.tape.slice(0,5)+'부터 보세요');
    post.replyAt.push(Math.max(now8(s)+5,(post.replyAt.at(-1)??0)+5));
   }
 }
}

// 촬영한 쪽과 공개 글을 실제로 볼 수 있는 계정만 확인한다. 답글 약속은 48시간.
export function doorFanPost(s:GameState,R:Rules){
 if(!inEight(s)||!s.filmBook)return;
 const d=doorState(s);
 if(d?.promise===undefined||d.post||!d.cut||!s.feed)return;
 const elapsed=now8(s)-d.promise;
 if(elapsed<360||elapsed>2880)return;
 const t=s.filmBook.takes.find(t=>t.door===d.cut&&t.source);
 if(!t||!s.feed.posts.some(p=>p.id===t.source&&p.at<=now8(s)))return;
 const seed=seedKey(s)+'|glass|'+t.key;
 const chance=d.cut==='again'?100:d.cut==='mirror'?65:d.cut==='lock'?35:0;
 if(hashStr(seed)%100>=chance)return;
 const fans=s.feed.fans.filter(a=>(a.stage==='steady'||a.stage==='core')&&(a.busyUntil===null||a.busyUntil<s.day));
 if(!fans.length)return;
 const author=hpick(fans,seed)!;
 const glass=d.cut==='mirror'?'거울':'유리문';
 const post=addPost(s,R,{at:now8(s),kind:'fan',author:author.id,photo:null,
   text:'나 여덟번째레인 안봤는데 이거\n'+glass+'에 뒤에 오는애 비치자마자 도하가 열쇠 돌리는거임?\n얘네 무슨사이였길래',
   likes:likesFor(s,R,'fan',1),lines:[],signal:null});
 d.post=post.id;
}
