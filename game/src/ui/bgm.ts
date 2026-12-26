// 배경음: 기본 켜짐 · 작게. 설정은 localStorage(debut-bgm = 'off'면 끔, debut-bgm-vol 0~1). 어떤 호출도 던지지 않고, 파일이 없거나 재생이 막히면 조용히 넘어감.
// 곡 목록은 빌드 때(virtual:bgm, tools/art-plugin.mjs) public/audio/** 의 ogg · mp3에서 만듦. 상황 → 곡 매핑은 data/bgm.json.
// 소리는 모듈 하나가 쥐고 있음(화면이 다시 그려져도 새로 만들지 않음) — 탭을 옮겨도 곡이 다시 시작하지 않는다.
// 재생(2026-12-14): 곡 하나당 <audio loop> 하나를 스트리밍. 파일 전체를 디코드한 AudioBuffer는 만들지 않음(곡당 약 40 MB → 압축 상태 약 1 MB).
//  · 소리는 AudioContext가 있으면 MediaElementSource → 곡 gain → master로 보내 페이드 · 볼륨을 gain으로 처리(iOS는 el.volume이 안 먹음). 없으면 el.volume.
//  · 반복: 요소의 loop를 그대로 씀. 헤드리스 크롬에서 재 보니 반복 이음새에 약 9~11 ms의 끊김이 있음(ogg · mp3 모두, 클릭 트랙 시험). 요소 둘을 겹치는 방법도 시험했으나
//    시작 지연이 들쭉날쭉해 더 나빴음 → 이음새 없는 반복을 위해 디코드한 버퍼로 돌아가면 곡당 약 40 MB를 다시 잡아야 하므로, 메모리를 택하고 10 ms 안팎의 끊김을 받아들임.
//    `data/bgm.json` loops(표본 수)는 지금 재생에 쓰지 않음(디코드 방식용, 시험이 곡 목록 확인에 씀).
// 숨김 · 복귀(2026-12-17): 화면이 가려지면 멈추고, 돌아오면 다시 틂. iOS가 돌아온 뒤 컨텍스트를 멈춘 채 두면 다음 탭에서 컨텍스트 · 요소를 새로 만든다(audio-wake.ts).
import list from 'virtual:bgm';
import bgmJson from '../../data/bgm.json';
import { morningKinds, pickMorning, type MorningKind } from '../core/morning';
import type { GameState } from '../core/model';
import { RULES } from '../core/config';
import { roomDay, roomView } from '../core/weekend-room';
import { livePlay } from './live-play';
import { formatOrder, indexTracks, playbackSession } from './audio-files';
import { createWaker, guardAudio } from './audio-wake';
import type { Tint } from './scene-tint';
export { formatOrder, indexTracks };

export type Situation = keyof typeof bgmJson.map;
interface Loop { samples: number; rate: number }
interface Cfg { volume: number; fadeMs: number; fallback: string[]; map: Record<Situation, string[]>; memberThemes: Record<string, Situation>; loops: Record<string, Record<string, Loop>> }
const CFG = bgmJson as unknown as Cfg;

// ── 순수 부분(시험 가능) ──
export const clamp01 = (n: number, d = CFG.volume) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : d);
/** 멤버 개인 장면(프로필 · 멤버 의뢰)에서 쓸 상황: 그 멤버의 테마 곡이 있으면 상황 이름, 없으면 undefined. */
export function memberSituation(id: string | null | undefined, themes: Readonly<Record<string, string>> = CFG.memberThemes): Situation | undefined {
  const s = id ? themes[id] : undefined;
  return s && s in CFG.map ? (s as Situation) : undefined;
}
/** 장면에 서는 멤버가 딱 한 명이면 그 멤버(그 장면의 주인공), 둘 이상이거나 없으면 undefined(다 같이 나오는 장면은 원래 곡). */
export function leadMember(ids: readonly string[]): string | undefined {
  const u = [...new Set(ids)];
  return u.length === 1 ? u[0] : undefined;
}
/** 배경음과 멤버 테마는 audio 바로 아래에 둔다. */
export const isMusicFile = (f: string): boolean => /^audio\/[^/]+\.(?:mp3|ogg)$/i.test(f);
/** 상황에 쓸 곡 이름: 그 상황 후보 중 있는 것을 turn(날짜)마다 돌려 고름(turn 0 = 맨 앞 곡). 하나도 없으면 기본 후보, 그래도 없으면 null(조용히). */
export function trackFor(sit: Situation, have: ReadonlySet<string>, map = CFG.map, fallback = CFG.fallback, turn = 0): string | null {
  const own = (map[sit] ?? []).filter((n) => have.has(n));
  if (own.length) return own[(Math.max(0, Math.floor(turn)) || 0) % own.length]!;
  for (const n of fallback) if (have.has(n)) return n;
  return null;
}
/** 실제로 앞에 뜬 창을 우선하고, 일반 탭 이동은 곡을 바꾸지 않는다. */
export function situationOf(s: GameState, chatOpen = true, want: MorningKind | null = null): Situation {
  const o = s.opening?.stage;
  if (o === 'prologue' || o === 'select') return 'title';
  const { modal } = pickMorning(morningKinds(s, chatOpen), want);
  switch (modal) {
    case 'incident': return 'tense';
    case 'call': return 'call';
    case 'evaluation': case 'mock': return 'evaluation';
    case 'report': case 'ledger': return 'report';
    case 'meeting': case 'offer': return 'meeting';
  }
  if (livePlay(s)) return 'practice'; // DEC-374 연습실 라이브
  if (s.phase === 'running') {
    const task = s.running?.order.task ?? '';
    if (/^(song_rehearsal|act_showcase|act_live|act_prerec)/.test(task)) return 'stage';
    if (/^(care_|sched_rest|rel_)/.test(task)) return 'rest';
    if (/^(field_|ext_|pr_|act_)/.test(task)) return 'field';
    if (/^(co_|sched_coord)/.test(task)) return 'report';
    return 'practice';
  }
  if (s.phase === 'morning' && roomDay(s, RULES)) return roomView(s)?.now.stage === 'night' ? 'night' : 'rest'; // 주말 매니저의 방(DEC-203)
  return s.phase === 'night' ? 'night' : 'home';
}

// ── 설정 ──
const KEY_ON = 'debut-bgm';
const KEY_VOL = 'debut-bgm-vol';
const store = (): Storage | null => { try { return localStorage; } catch { return null; } };
export function bgmOn(): boolean { try { return store()?.getItem(KEY_ON) !== 'off'; } catch { return true; } }
export function bgmVol(): number {
  try { const v = store()?.getItem(KEY_VOL); return v == null || v === '' ? CFG.volume : clamp01(Number(v)); } catch { return CFG.volume; }
}
export function setBgm(on: boolean): void {
  try { if (on) store()?.removeItem(KEY_ON); else store()?.setItem(KEY_ON, 'off'); } catch { /* 저장 불가 무시 */ }
  sync();
}
/** 배경음을 dB만큼 낮춤(ms 안에 따라감). null이면 그 까닭(who)만 풂. 징글 · 발표 긴장이 겹치면 더 낮은 쪽. 배경음이 꺼져 있으면 아무 일도 없음. */
export function duckBgm(db: number | null, ms = 200, who: 'jingle' | 'tension' = 'jingle'): void {
  if (db == null || !Number.isFinite(db)) ducks.delete(who); else ducks.set(who, Math.min(1, Math.pow(10, db / 20)));
  duckMul = Math.min(1, ...ducks.values());
  applyVol(Math.max(0.01, ms / 3000)); // 시정수 = 걸리는 시간의 약 1/3
  if (cur && !cur.gain) { try { fadeVolume(cur.el, level(), ms); } catch { /* 무시 */ } }
}
export function setBgmVol(v: number): void {
  const c = clamp01(v);
  try { store()?.setItem(KEY_VOL, String(c)); } catch { /* 무시 */ }
  applyVol();
}

// ── 재생(브라우저) ──
const TRACKS = indexTracks(list.filter(isMusicFile));
const HAVE = new Set(TRACKS.keys());
/** 장면 안에서 갈아타는 같은 곡의 다른 편곡(길이 · 빠르기가 표본까지 같음): audio/mood/<곡>-thin · <곡>-warm */
const MOODS = indexTracks(list.filter((f) => /^audio\/mood\//.test(f)));
const TINT_MS = 1500;
const off = () => typeof window === 'undefined' || typeof document === 'undefined' || !!navigator.webdriver; // 화면 검사기에서는 소리 없음(sfx.ts와 같음)
const url = (f: string) => `${import.meta.env.BASE_URL}${f}`;

/** 곡 하나의 재생기: <audio loop> 하나. 소리는 AudioContext가 있으면 MediaElementSource → 곡 gain → master로, 없으면 el.volume으로. */
interface Voice { name: string; el: HTMLAudioElement; gain: GainNode | null; node: MediaElementAudioSourceNode | null; files: { fmt: 'ogg' | 'mp3'; file: string }[]; i: number }

let wanted: string | null = null;   // 지금 상황이 바라는 곡
let playing: string | null = null;  // 실제로 나오는 곡(또는 불러오는 중)
let gestured = false;
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const waker = createWaker(); // 돌아온 뒤 소리가 실제로 나는지 재는 것(audio-wake.ts)
let cur: Voice | null = null;
const voices = new Set<Voice>();    // cur + 페이드 아웃 중인 곡
const leaving = new WeakSet<Voice>(); // 이미 사라지는 중인 곡
let token = 0;
const fails = new Set<string>();

const ducks = new Map<string, number>();
let duckMul = 1; // 징글이 나오는 동안 배경음을 낮추는 곱(1 = 그대로)
let tint: Tint = null; // 장면의 감정(scene-tint.ts)
/** 조용한 판은 조금 작게. 다른 편곡이 없는 곡은 크기만 조금 더 줄임(긴장 · 평가 곡은 원래 그런 곡이라 그대로). */
const tintMul = () => (tint !== 'thin' || wanted === 'tense' || wanted === 'evaluation' ? 1 : wanted && MOODS.has(`${wanted}-thin`) ? 0.75 : 0.56);
const level = () => (bgmOn() ? bgmVol() * duckMul * tintMul() : 0);
/** 지금 틀 파일 이름: 바라는 곡 + 감정에 맞는 편곡이 있으면 그쪽 */
export function tintedTrack(name: string, t: Tint, moods: { has(k: string): boolean } = MOODS, bad: ReadonlySet<string> = fails): string {
  const k = `${name}-${t}`;
  return t && moods.has(k) && !bad.has(k) ? k : name;
}
const songOf = (k: string) => k.replace(/-(thin|warm)$/, '');
function applyVol(timeConstant = 0.05): void {
  try {
    if (master && ctx) master.gain.setTargetAtTime(level(), ctx.currentTime, timeConstant);
    if (cur && !cur.gain) cur.el.volume = level(); // AudioContext 없이 재생 중일 때만(iOS는 el.volume이 안 먹어 Web Audio 경로를 씀)
  } catch { /* 무시 */ }
}
const canOgg = () => { try { return new Audio().canPlayType('audio/ogg') !== ''; } catch { return false; } };

/** 파일을 통째로 디코드하지 않고 브라우저가 흘려 읽게 한다(한 곡 약 1 MB 압축 상태만 잡음 — 예전 디코드 방식은 곡당 약 40 MB). */
function makeVoice(name: string): Voice | null {
  const files = formatOrder((MOODS.get(name) ?? TRACKS.get(name))!, canOgg());
  if (!files.length) return null;
  const el = new Audio();
  el.loop = true;
  el.preload = 'auto';
  const v: Voice = { name, el, gain: null, node: null, files, i: 0 };
  if (ctx && master) {
    try {
      v.node = ctx.createMediaElementSource(el);
      v.gain = ctx.createGain();
      v.gain.gain.setValueAtTime(0, ctx.currentTime);
      v.node.connect(v.gain).connect(master);
    } catch { v.node = v.gain = null; }
  }
  if (!v.gain) el.volume = 0;
  el.addEventListener('error', () => nextFile(v));
  el.src = url(files[0]!.file);
  voices.add(v);
  return v;
}
/** 재생이 안 되는 파일이면 다음 형식(ogg → mp3), 다 안 되면 그 곡을 포기하고 다음 후보로. */
function nextFile(v: Voice): void {
  if (!voices.has(v)) return;
  const f = v.files[++v.i];
  if (f) { v.el.src = url(f.file); v.el.play().catch(() => {}); return; }
  fails.add(v.name);
  release(v);
  if (cur === v) { cur = null; playing = null; refreshMusic(); }
}
function release(v: Voice): void {
  voices.delete(v);
  try {
    v.el.pause();
    v.el.removeAttribute('src');
    v.el.load(); // 받던 것 · 디코더를 놓음
    v.node?.disconnect();
    v.gain?.disconnect();
  } catch { /* 무시 */ }
  if (cur === v) cur = null;
}
let jsFade = 0;
/** Web Audio 없이 볼륨만 부드럽게(페이드 길이 동안만 도는 타이머). */
function fadeVolume(el: HTMLAudioElement, to: number, ms: number): void {
  const from = el.volume, t0 = Date.now();
  const id = ++jsFade;
  const step = () => {
    const k = Math.min(1, (Date.now() - t0) / ms);
    try { el.volume = from + (to - from) * k; } catch { return; }
    if (k < 1 && id === jsFade) setTimeout(step, 40);
  };
  step();
}
function fadeOut(v: Voice, ms: number): void {
  if (leaving.has(v)) return;
  leaving.add(v);
  try {
    if (ctx && v.gain) {
      v.gain.gain.setValueAtTime(v.gain.gain.value, ctx.currentTime);
      v.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + ms / 1000);
    } else fadeVolume(v.el, 0, ms);
  } catch { /* 무시 */ }
  setTimeout(() => release(v), ms + 80);
}
/** 같은 곡의 다른 편곡: 듣던 자리로 옮겨 어긋남을 한 번 바로잡은 뒤 갈아탐. 못 맞춰도 2.5초 뒤에는 갈아탐. */
function follow(v: Voice, from: Voice, swap: () => void): void {
  let done = false;
  const go = () => { if (done) return; done = true; if (voices.has(v)) swap(); };
  const gap = () => from.el.currentTime - v.el.currentTime;
  const aim = (lead: number) => { try { const d = v.el.duration; const t = from.el.currentTime + lead; v.el.currentTime = Number.isFinite(d) && d > 0 ? t % d : t; } catch { /* 무시 */ } };
  v.el.addEventListener('loadedmetadata', () => aim(0.08), { once: true });
  v.el.addEventListener('playing', () => setTimeout(() => {
    if (done || !voices.has(v)) return;
    const d = gap();
    if (Math.abs(d) > 0.025 && Math.abs(d) < 5) { aim(0.08 + d); setTimeout(go, 220); } else go();
  }, 160), { once: true });
  setTimeout(go, 2500);
}
function start(name: string): void {
  ++token;
  playing = name;
  try {
    const v = makeVoice(name);
    if (!v) { fails.add(name); playing = null; return; }
    const olds = [...voices].filter((x) => x !== v && !leaving.has(x));
    cur = v;
    const swap = (ms: number) => {
      if (ctx && v.gain) { v.gain.gain.setValueAtTime(0, ctx.currentTime); v.gain.gain.linearRampToValueAtTime(1, ctx.currentTime + ms / 1000); }
      else fadeVolume(v.el, level(), ms);
      for (const x of olds) fadeOut(x, ms);
    };
    const same = olds.find((x) => songOf(x.name) === songOf(name) && !x.el.paused);
    if (same) follow(v, same, () => swap(TINT_MS));
    else swap(CFG.fadeMs);
    v.el.play().catch(() => { /* 막히면 다음 손길에 */ });
  } catch { playing = null; }
}
function sync(): void {
  if (off() || !gestured) return;
  try {
    const on = bgmOn() && !document.hidden;
    if (!ctx && typeof AudioContext !== 'undefined' && on) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = level();
      master.connect(ctx.destination);
    }
    applyVol();
    if (!on) {
      waker.reset(); // 일부러 멈춘 것: 고장으로 재지 않음
      if (ctx?.state === 'running') void ctx.suspend().catch(() => {});
      for (const v of [...voices]) { if (bgmOn()) v.el.pause(); else if (v === cur) { release(v); playing = null; } else release(v); } // 탭이 가려졌으면 멈춤만, 끄면 놓아 줌
      return;
    }
    if (ctx && ctx.state !== 'running') void ctx.resume().catch(() => {});
    const key = wanted ? tintedTrack(wanted, tint) : null;
    if (key && key !== playing && !fails.has(key)) start(key);
    else if (cur?.el.paused) cur.el.play().catch(() => {});
  } catch { /* 무시 */ }
}
/** 돌아온 뒤 컨텍스트가 고장 나 있으면(audio-wake.ts) 탭 안에서 다 놓고 새로 만든다: 곡은 처음부터 페이드 인. 소리 크기 · 켬/끔 설정은 그대로. */
function rebuild(): void {
  const old = ctx;
  for (const v of [...voices]) release(v); // 옛 컨텍스트에 묶인 요소는 새 컨텍스트에 다시 못 이음 → 요소째 새로
  cur = null;
  playing = null;
  ctx = null;
  master = null;
  try { void old?.close().catch(() => {}); } catch { /* 무시 */ }
}
let wired = false;
function wire(): void {
  if (wired || off()) return;
  wired = true;
  guardAudio({
    ctx: () => ctx,
    wanted: () => gestured && bgmOn(),
    rebuild,
    hide: sync,
    show: sync,
    gesture: () => { gestured = true; playbackSession(); sync(); }, // rebuild 뒤면 여기서 새 컨텍스트 · 새 요소로 다시 틂(탭 안이라 iOS도 허락)
  }, waker);
}

// 프롤로그의 화면 내부 단계는 GameState가 바뀌지 않아도 전환된다.
const introMusic = new Map<string, Situation>([
  ['d1.pro-a', 'title'], ['d1.pro-b', 'home'],
  ['d1.door', 'rest'], ['d1.call', 'rest'], ['d1.call-b', 'rest'], ['d1.meet', 'rest'],
  ['d1.name', 'meeting'], ['d1.named', 'meeting'], ['d1.greet', 'meeting'],
  ['w1.first', 'practice'], ['w2.brow', 'practice'], ['w8.again', 'practice'], ['w1.fall', 'practice'], ['w1.wrong', 'practice'],   ['d1.rehearsal', 'practice'], ['d1.night', 'practice'], ['d1.leave', 'report'],
  ['d1.dm', 'night'], ['d1.group', 'night'],
]);
export function introCue(scene: string): Situation | undefined {
  return introMusic.get(scene);
}

let base: Situation = 'title';
let turn = 0;
interface Owner { cue: Situation; prev?: Owner; done?: boolean }
let active: Owner | undefined;
function refreshMusic(): void {
  const sit = active?.cue ?? base;
  if (off()) return;
  wire();
  const have = fails.size ? new Set([...HAVE].filter((n) => !fails.has(n))) : HAVE;
  wanted = trackFor(sit, have, CFG.map, CFG.fallback, turn); // 못 여는 곡은 건너뜀
  sync();
}

/** 장면의 감정에 따라 듣던 곡의 편곡을 바꿈: thin = 피아노만 · warm = 현악을 더함 · null = 원래대로. */
export function tintBgm(t: Tint): void {
  if (t === tint) return;
  tint = t;
  sync();
  applyVol(0.4); // sync의 빠른 크기 맞춤 대신 천천히
}

/** turn = 게임 날짜: 같은 상황이라도 날마다 다른 후보 곡(하루 안에서는 같은 곡). */
export function bgmSituation(sit: Situation, day = 0): void {
  base = sit;
  turn = day;
  refreshMusic();
}

/** 장면 교체 중에는 기본곡을 끼워 넣지 않는다. 건너뛰거나 닫으면 최신 화면 곡으로 복귀. */
export function enterIntroMusic(cue: Situation): () => void {
  const owner: Owner = { cue, prev: active }; // 겹쳐 들어가면(프롤로그 안 프로필) 닫을 때 앞의 곡으로 돌아감
  active = owner;
  refreshMusic();
  return () => {
    owner.done = true;
    if (active !== owner) return;
    let p = owner.prev;
    while (p?.done) p = p.prev;
    active = p;
    queueMicrotask(refreshMusic);
  };
}
