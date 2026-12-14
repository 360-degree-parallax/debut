// 배경음: 기본 켜짐 · 작게. 설정은 localStorage(debut-bgm = 'off'면 끔, debut-bgm-vol 0~1). 어떤 호출도 던지지 않고, 파일이 없거나 재생이 막히면 조용히 넘어감.
// 곡 목록은 빌드 때(virtual:bgm, tools/art-plugin.mjs) public/audio/** 의 ogg · mp3에서 만듦. 상황 → 곡 매핑은 data/bgm.json.
// 소리는 모듈 하나가 쥐고 있음(화면이 다시 그려져도 새로 만들지 않음) — 탭을 옮겨도 곡이 다시 시작하지 않는다.
// 이음새 없는 반복: Web Audio(decodeAudioData + loop). 못 쓰면 <audio loop>.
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

let wanted: string | null = null;   // 지금 상황이 바라는 곡
let playing: string | null = null;  // 실제로 나오는 곡(또는 불러오는 중)
let gestured = false;
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let cur: { name: string; src: AudioBufferSourceNode; gain: GainNode } | null = null;
let el: HTMLAudioElement | null = null; // Web Audio를 못 쓸 때만
let token = 0;
const buffers = new Map<string, Promise<AudioBuffer | null>>();
const fails = new Set<string>();

const level = () => (bgmOn() ? bgmVol() : 0);
function applyVol(): void {
  try {
    if (master && ctx) master.gain.setTargetAtTime(level(), ctx.currentTime, 0.05);
    if (el) el.volume = level();
  } catch { /* 무시 */ }
}
const canOgg = () => { try { return new Audio().canPlayType('audio/ogg') !== ''; } catch { return false; } };

function load(name: string): Promise<AudioBuffer | null> {
  let p = buffers.get(name);
  if (!p) {
    p = (async () => {
      for (const { file } of formatOrder(TRACKS.get(name)!, canOgg())) {
        try {
          const r = await fetch(url(file));
          if (!r.ok) continue;
          return await ctx!.decodeAudioData(await r.arrayBuffer());
        } catch { /* 다음 형식 */ }
      }
      return null;
    })();
  }
  // 디코딩한 스테레오 음원은 한 곡에 약 40MB. 최근 두 곡만 유지.
  buffers.delete(name);
  buffers.set(name, p);
  if (buffers.size > 2) buffers.delete(buffers.keys().next().value!);
  return p;
}
function loopEnd(name: string, buf: AudioBuffer): number | null {
  // 형식마다 앞뒤 여백이 달라 정확한 반복 지점은 ogg에만 적어 둠. 그 외는 곡 전체 반복.
  const l = CFG.loops[name]?.ogg;
  return l && TRACKS.get(name)?.ogg && canOgg() && l.samples / l.rate <= buf.duration ? l.samples / l.rate : null;
}
function stopCur(fadeMs: number): void {
  const c = cur; cur = null;
  if (!c || !ctx) return;
  try {
    c.gain.gain.setValueAtTime(c.gain.gain.value, ctx.currentTime);
    c.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + fadeMs / 1000);
    c.src.stop(ctx.currentTime + fadeMs / 1000 + 0.05);
  } catch { /* 무시 */ }
}
function viaElement(name: string): void {
  try {
    const f = formatOrder(TRACKS.get(name)!, canOgg())[0];
    if (!f) return;
    el ??= new Audio();
    el.loop = true;
    el.src = url(f.file);
    el.volume = level();
    el.play().catch(() => { /* 막히면 다음 손길에 */ });
    playing = name;
  } catch { /* 무시 */ }
}
async function start(name: string): Promise<void> {
  const my = ++token;
  playing = name;
  try {
    const buf = ctx ? await load(name) : null;
    if (my !== token) return; // 그 사이 다른 곡을 바랐거나 껐음 — 겹쳐 쌓지 않음
    if (!buf || !ctx || !master) { stopCur(0); viaElement(name); return; }
    if (el) el.pause();
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const end = loopEnd(name, buf);
    if (end) { src.loopStart = 0; src.loopEnd = end; }
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(1, ctx.currentTime + CFG.fadeMs / 1000);
    src.connect(gain).connect(master);
    stopCur(CFG.fadeMs);
    src.start();
    cur = { name, src, gain };
  } catch { if (my === token) playing = null; }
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
    if (!on) { if (ctx?.state === 'running') void ctx.suspend().catch(() => {}); el?.pause(); return; }
    if (ctx && ctx.state !== 'running') void ctx.resume().catch(() => {});
    if (wanted && wanted !== playing && !fails.has(wanted)) void start(wanted);
    else if (el && playing && el.paused) el.play().catch(() => {});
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
  wanted = trackFor(sit, HAVE, CFG.map, CFG.fallback, turn);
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
