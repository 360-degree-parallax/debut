// 배경음: 기본 켜짐 · 작게. 설정은 localStorage(debut-bgm = 'off'면 끔, debut-bgm-vol 0~1). 어떤 호출도 던지지 않고, 파일이 없거나 재생이 막히면 조용히 넘어감.
// 곡 목록은 빌드 때(virtual:bgm, tools/art-plugin.mjs) public/audio/** 의 ogg · mp3에서 만듦. 상황 → 곡 매핑은 data/bgm.json.
// 소리는 모듈 하나가 쥐고 있음(화면이 다시 그려져도 새로 만들지 않음) — 탭을 옮겨도 곡이 다시 시작하지 않는다.
// 이음새 없는 반복: Web Audio(decodeAudioData + loop). 못 쓰면 <audio loop>.
import list from 'virtual:bgm';
import bgmJson from '../../data/bgm.json';
import { morningKinds } from '../core/morning';
import type { GameState } from '../core/model';

export type Situation = 'title' | 'home' | 'practice' | 'night' | 'tense';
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
/** 상황에 쓸 곡 이름: 후보 순서대로 있는 것, 없으면 기본 후보, 그래도 없으면 null(조용히). */
export function trackFor(sit: Situation, have: ReadonlySet<string>, map = CFG.map, fallback = CFG.fallback): string | null {
  for (const n of [...(map[sit] ?? []), ...fallback]) if (have.has(n)) return n;
  return null;
}
/** 재생해 볼 파일 순서: 브라우저가 ogg를 재생할 수 있으면 ogg → mp3, 아니면 mp3만. */
export function formatOrder(t: { ogg?: string; mp3?: string }, canOgg: boolean): { fmt: 'ogg' | 'mp3'; file: string }[] {
  const out: { fmt: 'ogg' | 'mp3'; file: string }[] = [];
  if (canOgg && t.ogg) out.push({ fmt: 'ogg', file: t.ogg });
  if (t.mp3) out.push({ fmt: 'mp3', file: t.mp3 });
  return out;
}
/** 게임 상태 → 상황. 첫 장면 · 선택 → title, 사건 · 평가 → tense, 업무 중 → practice, 밤 → night, 나머지 home. */
export function situationOf(s: GameState): Situation {
  const o = s.opening?.stage;
  if (o === 'prologue' || o === 'select') return 'title';
  const k = morningKinds(s, false);
  if (k.includes('incident') || k.includes('evaluation')) return 'tense';
  if (s.phase === 'running') return 'practice';
  if (s.phase === 'night') return 'night';
  return 'home';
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
    buffers.set(name, p);
  }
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

/** 상황이 바뀔 때 부름(같은 곡이면 아무 일 없음). */
export function bgmSituation(sit: Situation): void {
  if (off()) return;
  wire();
  wanted = trackFor(sit, HAVE);
  sync();
}
