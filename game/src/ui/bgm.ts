// 배경음: 기본 켜짐 · 작게. 설정은 localStorage(debut-bgm = 'off'면 끔, debut-bgm-vol 0~1). 어떤 호출도 던지지 않고, 파일이 없거나 재생이 막히면 조용히 넘어감.
// 곡 목록은 빌드 때(virtual:bgm, tools/art-plugin.mjs) public/audio/** 의 ogg · mp3에서 만듦. 상황 → 곡 매핑은 data/bgm.json.
// 소리는 모듈 하나가 쥐고 있음(화면이 다시 그려져도 새로 만들지 않음) — 탭을 옮겨도 곡이 다시 시작하지 않는다.
// 재생(2026-12-14): 곡 하나당 <audio loop> 하나를 스트리밍. 파일 전체를 디코드한 AudioBuffer는 만들지 않음(곡당 약 40 MB → 압축 상태 약 1 MB).
//  · 소리는 AudioContext가 있으면 MediaElementSource → 곡 gain → master로 보내 페이드 · 볼륨을 gain으로 처리(iOS는 el.volume이 안 먹음). 없으면 el.volume.
//  · 반복: 요소의 loop를 그대로 씀. 헤드리스 크롬에서 재 보니 반복 이음새에 약 9~11 ms의 끊김이 있음(ogg · mp3 모두, 클릭 트랙 시험). 요소 둘을 겹치는 방법도 시험했으나
//    시작 지연이 들쭉날쭉해 더 나빴음 → 이음새 없는 반복을 위해 디코드한 버퍼로 돌아가면 곡당 약 40 MB를 다시 잡아야 하므로, 메모리를 택하고 10 ms 안팎의 끊김을 받아들임.
//    `data/bgm.json` loops(표본 수)는 지금 재생에 쓰지 않음(디코드 방식용, 시험이 곡 목록 확인에 씀).
import list from 'virtual:bgm';
import bgmJson from '../../data/bgm.json';
import { morningKinds, pickMorning, type MorningKind } from '../core/morning';
import type { GameState } from '../core/model';

export type Situation = keyof typeof bgmJson.map;
interface Loop { samples: number; rate: number }
interface Cfg { volume: number; fadeMs: number; fallback: string[]; map: Record<Situation, string[]>; loops: Record<string, Record<string, Loop>> }
const CFG = bgmJson as unknown as Cfg;

// ── 순수 부분(시험 가능) ──
export const clamp01 = (n: number, d = CFG.volume) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : d);
/** 곡 이름(파일 이름에서 확장자 뺀 것) → 그 곡의 파일들(ogg 먼저). */
export function indexTracks(files: readonly string[]): Map<string, { ogg?: string; mp3?: string }> {
  const m = new Map<string, { ogg?: string; mp3?: string }>();
  for (const f of files) {
    const mm = /([^/]+)\.(ogg|mp3)$/i.exec(f);
    if (!mm) continue;
    const e = m.get(mm[1]!) ?? {};
    e[mm[2]!.toLowerCase() as 'ogg' | 'mp3'] = f;
    m.set(mm[1]!, e);
  }
  return m;
}
/** 상황에 쓸 곡 이름: 그 상황 후보 중 있는 것을 turn(날짜)마다 돌려 고름(turn 0 = 맨 앞 곡). 하나도 없으면 기본 후보, 그래도 없으면 null(조용히). */
export function trackFor(sit: Situation, have: ReadonlySet<string>, map = CFG.map, fallback = CFG.fallback, turn = 0): string | null {
  const own = (map[sit] ?? []).filter((n) => have.has(n));
  if (own.length) return own[(Math.max(0, Math.floor(turn)) || 0) % own.length]!;
  for (const n of fallback) if (have.has(n)) return n;
  return null;
}
/** 재생해 볼 파일 순서: 브라우저가 ogg를 재생할 수 있으면 ogg → mp3, 아니면 mp3만. */
export function formatOrder(t: { ogg?: string; mp3?: string }, canOgg: boolean): { fmt: 'ogg' | 'mp3'; file: string }[] {
  const out: { fmt: 'ogg' | 'mp3'; file: string }[] = [];
  if (canOgg && t.ogg) out.push({ fmt: 'ogg', file: t.ogg });
  if (t.mp3) out.push({ fmt: 'mp3', file: t.mp3 });
  return out;
}
/** 실제로 앞에 뜬 창을 우선하고, 일반 탭 이동은 곡을 바꾸지 않는다. */
export function situationOf(s: GameState, chatOpen = true, want: MorningKind | null = null): Situation {
  const o = s.opening?.stage;
  if (o === 'prologue' || o === 'select') return 'title';
  const { modal } = pickMorning(morningKinds(s, chatOpen), want);
  switch (modal) {
    case 'incident': return 'tense';
    case 'call': return 'call';
    case 'evaluation': return 'evaluation';
    case 'report': case 'ledger': return 'report';
    case 'meeting': case 'offer': return 'meeting';
  }
  if (s.phase === 'running') {
    const task = s.running?.order.task ?? '';
    if (/^(song_rehearsal|act_showcase|act_live|act_prerec)/.test(task)) return 'stage';
    if (/^(care_|sched_rest|rel_)/.test(task)) return 'rest';
    if (/^(field_|ext_|pr_|act_)/.test(task)) return 'field';
    if (/^(co_|sched_coord)/.test(task)) return 'report';
    return 'practice';
  }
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
export function setBgmVol(v: number): void {
  const c = clamp01(v);
  try { store()?.setItem(KEY_VOL, String(c)); } catch { /* 무시 */ }
  applyVol();
}

// ── 재생(브라우저) ──
const TRACKS = indexTracks(list);
const HAVE = new Set(TRACKS.keys());
const off = () => typeof window === 'undefined' || typeof document === 'undefined' || !!navigator.webdriver; // 화면 검사기에서는 소리 없음(sfx.ts와 같음)
const url = (f: string) => `${import.meta.env.BASE_URL}${f}`;

/** 곡 하나의 재생기: <audio loop> 하나. 소리는 AudioContext가 있으면 MediaElementSource → 곡 gain → master로, 없으면 el.volume으로. */
interface Voice { name: string; el: HTMLAudioElement; gain: GainNode | null; node: MediaElementAudioSourceNode | null; files: { fmt: 'ogg' | 'mp3'; file: string }[]; i: number }

let wanted: string | null = null;   // 지금 상황이 바라는 곡
let playing: string | null = null;  // 실제로 나오는 곡(또는 불러오는 중)
let gestured = false;
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let cur: Voice | null = null;
const voices = new Set<Voice>();    // cur + 페이드 아웃 중인 곡
let token = 0;
const fails = new Set<string>();

const level = () => (bgmOn() ? bgmVol() : 0);
function applyVol(): void {
  try {
    if (master && ctx) master.gain.setTargetAtTime(level(), ctx.currentTime, 0.05);
    if (cur && !cur.gain) cur.el.volume = level(); // AudioContext 없이 재생 중일 때만(iOS는 el.volume이 안 먹어 Web Audio 경로를 씀)
  } catch { /* 무시 */ }
}
const canOgg = () => { try { return new Audio().canPlayType('audio/ogg') !== ''; } catch { return false; } };

/** 파일을 통째로 디코드하지 않고 브라우저가 흘려 읽게 한다(한 곡 약 1 MB 압축 상태만 잡음 — 예전 디코드 방식은 곡당 약 40 MB). */
function makeVoice(name: string): Voice | null {
  const files = formatOrder(TRACKS.get(name)!, canOgg());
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
  try {
    if (ctx && v.gain) {
      v.gain.gain.setValueAtTime(v.gain.gain.value, ctx.currentTime);
      v.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + ms / 1000);
    } else fadeVolume(v.el, 0, ms);
  } catch { /* 무시 */ }
  setTimeout(() => release(v), ms + 80);
}
function start(name: string): void {
  ++token;
  playing = name;
  try {
    const v = makeVoice(name);
    if (!v) { fails.add(name); playing = null; return; }
    const old = cur;
    cur = v;
    if (ctx && v.gain) v.gain.gain.linearRampToValueAtTime(1, ctx.currentTime + CFG.fadeMs / 1000);
    else fadeVolume(v.el, level(), CFG.fadeMs);
    if (old) fadeOut(old, CFG.fadeMs);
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
      if (ctx?.state === 'running') void ctx.suspend().catch(() => {});
      for (const v of [...voices]) { if (bgmOn()) v.el.pause(); else if (v === cur) { release(v); playing = null; } else release(v); } // 탭이 가려졌으면 멈춤만, 끄면 놓아 줌
      return;
    }
    if (ctx && ctx.state !== 'running') void ctx.resume().catch(() => {});
    if (wanted && wanted !== playing && !fails.has(wanted)) start(wanted);
    else if (cur?.el.paused) cur.el.play().catch(() => {});
  } catch { /* 무시 */ }
}
function onGesture(): void { gestured = true; sync(); }
let wired = false;
function wire(): void {
  if (wired || off()) return;
  wired = true;
  for (const ev of ['pointerdown', 'keydown', 'touchend'] as const) window.addEventListener(ev, onGesture, { capture: true, passive: true });
  document.addEventListener('visibilitychange', sync);
}

// 프롤로그의 화면 내부 단계는 GameState가 바뀌지 않아도 전환된다.
const introMusic = new Map<string, Situation>([
  ['d1.pro-a', 'title'], ['d1.pro-b', 'home'],
  ['d1.door', 'rest'], ['d1.call', 'rest'], ['d1.call-b', 'rest'], ['d1.meet', 'rest'],
  ['d1.name', 'meeting'], ['d1.named', 'meeting'], ['d1.greet', 'meeting'],
  ['d1.rehearsal', 'practice'], ['d1.night', 'practice'], ['d1.leave', 'report'],
  ['d1.dm', 'night'], ['d1.group', 'night'],
]);
export function introCue(scene: string): Situation | undefined {
  return introMusic.get(scene);
}

let base: Situation = 'title';
let turn = 0;
let active: { cue: Situation } | undefined;
function refreshMusic(): void {
  const sit = active?.cue ?? base;
  if (off()) return;
  wire();
  wanted = trackFor(sit, fails.size ? new Set([...HAVE].filter((n) => !fails.has(n))) : HAVE, CFG.map, CFG.fallback, turn); // 못 여는 곡은 건너뜀
  sync();
}

/** turn = 게임 날짜: 같은 상황이라도 날마다 다른 후보 곡(하루 안에서는 같은 곡). */
export function bgmSituation(sit: Situation, day = 0): void {
  base = sit;
  turn = day;
  refreshMusic();
}

/** 장면 교체 중에는 기본곡을 끼워 넣지 않는다. 건너뛰거나 닫으면 최신 화면 곡으로 복귀. */
export function enterIntroMusic(cue: Situation): () => void {
  const owner = { cue };
  active = owner;
  refreshMusic();
  return () => {
    if (active !== owner) return;
    active = undefined;
    queueMicrotask(() => { if (!active) refreshMusic(); });
  };
}
