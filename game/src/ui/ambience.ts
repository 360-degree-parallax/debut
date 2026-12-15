// 환경음: 배경음 밑에 얇게 깔리는 40초 반복 소리 한 겹(비 · 거리 · 사무실 …). 고르는 법은 data/ambience.json — 지금 배경음 상황(또는 고른 곡)만 봄, 게임 숨김 값과 무관.
// 설정 localStorage debut-ambience('on'을 직접 선택한 경우에만 켬). 데이터 절약(saveData · is-saver)이면 켜 두었어도 꺼짐.
// 재생은 bgm.ts와 같은 방식: <audio loop> 하나를 스트리밍(통째로 디코드하지 않음). AudioContext가 있으면 MediaElementSource → gain으로 페이드, 없으면 el.volume.
// 어떤 호출도 던지지 않고, 파일이 없거나 재생이 막히면 조용히 넘어감. 자동화 브라우저(webdriver)에서는 소리 없음.
import list from 'virtual:bgm';
import amb from '../../data/ambience.json';
import { formatOrder, indexTracks } from './audio-files';

interface Cfg { bySituation: Record<string, string[]>; byTrack: Record<string, string> }
const CFG = amb as unknown as Cfg;
export interface AmbienceRules { ambienceVolume: number; ambienceFadeMs: number }

// ── 순수 부분(시험 가능) ──
/** 지금 상황 · 고른 곡 → 깔 환경음 이름(없으면 null). 곡이 상황보다 먼저, 상황 후보는 turn(날짜)마다 돌려 씀. 파일이 없는 이름은 건너뜀. */
export function ambienceFor(sit: string, track: string | null, turn: number, have: ReadonlySet<string>, cfg: Cfg = CFG): string | null {
  const t = track ? cfg.byTrack[track] : undefined;
  if (t && have.has(t)) return t;
  const own = (cfg.bySituation[sit] ?? []).filter((n) => have.has(n));
  return own.length ? own[(Math.max(0, Math.floor(turn)) || 0) % own.length]! : null;
}
/** 켜져 있는가: 설정이 꺼짐이 아니고 데이터 절약이 아닐 때. */
export const ambienceActive = (pref: boolean, saver: boolean): boolean => pref && !saver;

// ── 설정 ──
const KEY = 'debut-ambience';
const store = (): Storage | null => { try { return localStorage; } catch { return null; } };
/** 사용자가 고른 설정(데이터 절약은 따로 봄). */
export function ambiencePref(): boolean { try { return store()?.getItem(KEY) === 'on'; } catch { return false; } }
export function saveDataOn(): boolean {
  try {
    return !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData || !!document.documentElement.classList.contains('is-saver');
  } catch { return false; }
}
export const ambienceOn = (): boolean => ambienceActive(ambiencePref(), saveDataOn());
export function setAmbienceOn(on: boolean): void {
  try { store()?.setItem(KEY, on ? 'on' : 'off'); } catch { /* 저장 불가 무시 */ }
  apply();
}

// ── 재생(브라우저) ──
const TRACKS = indexTracks(list.filter((f) => /^audio\/ambience\//.test(f)));
const HAVE = new Set(TRACKS.keys());
const off = () => typeof window === 'undefined' || typeof document === 'undefined' || !!navigator.webdriver;
const url = (f: string) => `${import.meta.env.BASE_URL}${f}`;
const canOgg = () => { try { return new Audio().canPlayType('audio/ogg') !== ''; } catch { return false; } };

interface Voice { name: string; el: HTMLAudioElement; gain: GainNode | null; node: MediaElementAudioSourceNode | null; files: { fmt: 'ogg' | 'mp3'; file: string }[]; i: number }
let rules: AmbienceRules = { ambienceVolume: 0.6, ambienceFadeMs: 1500 };
let wanted: string | null = null;
let gestured = false;
let ctx: AudioContext | null = null;
let cur: Voice | null = null;
const voices = new Set<Voice>();
const fails = new Set<string>();
let wired = false;

function release(v: Voice): void {
  voices.delete(v);
  try { v.el.pause(); v.el.removeAttribute('src'); v.el.load(); v.node?.disconnect(); v.gain?.disconnect(); } catch { /* 무시 */ }
  if (cur === v) cur = null;
}
function fadeTo(v: Voice, to: number, ms: number): void {
  try {
    if (ctx && v.gain) {
      v.gain.gain.cancelScheduledValues(ctx.currentTime);
      v.gain.gain.setValueAtTime(v.gain.gain.value, ctx.currentTime);
      v.gain.gain.linearRampToValueAtTime(to, ctx.currentTime + ms / 1000);
    } else {
      const from = v.el.volume, t0 = Date.now();
      const step = () => { const k = Math.min(1, (Date.now() - t0) / ms); try { v.el.volume = from + (to - from) * k; } catch { return; } if (k < 1 && voices.has(v)) setTimeout(step, 50); };
      step();
    }
  } catch { /* 무시 */ }
}
const vol = () => Math.min(1, Math.max(0, rules.ambienceVolume));
function nextFile(v: Voice): void {
  if (!voices.has(v)) return;
  const f = v.files[++v.i];
  if (f) { v.el.src = url(f.file); v.el.play().catch(() => {}); return; }
  fails.add(v.name);
  const was = cur === v;
  release(v);
  if (was) apply();
}
function makeVoice(name: string): Voice | null {
  const files = formatOrder(TRACKS.get(name)!, canOgg());
  if (!files.length) return null;
  const el = new Audio();
  el.loop = true;
  el.preload = 'auto';
  const v: Voice = { name, el, gain: null, node: null, files, i: 0 };
  if (ctx) {
    try {
      v.node = ctx.createMediaElementSource(el);
      v.gain = ctx.createGain();
      v.gain.gain.setValueAtTime(0, ctx.currentTime);
      v.node.connect(v.gain).connect(ctx.destination);
    } catch { v.node = v.gain = null; }
  }
  if (!v.gain) el.volume = 0;
  el.addEventListener('error', () => nextFile(v));
  el.src = url(files[0]!.file);
  voices.add(v);
  return v;
}
function apply(): void {
  if (off() || !gestured || (!voices.size && !ambienceOn() && !ctx)) return;
  try {
    const on = ambienceOn() && !document.hidden;
    const want = on && wanted && !fails.has(wanted) ? wanted : null;
    if (!on) { // 끔 · 탭이 가려짐: 멈춤(꺼졌으면 놓아 줌)
      for (const v of [...voices]) { if (ambienceOn()) v.el.pause(); else release(v); }
      if (ctx?.state === 'running') void ctx.suspend().catch(() => {});
      return;
    }
    if (!ctx && typeof AudioContext !== 'undefined') ctx = new AudioContext();
    if (ctx && ctx.state !== 'running') void ctx.resume().catch(() => {});
    if (!want) { if (cur) { const old = cur; cur = null; fadeTo(old, 0, rules.ambienceFadeMs); setTimeout(() => release(old), rules.ambienceFadeMs + 80); } return; }
    if (cur?.name === want) { cur.el.play().catch(() => {}); fadeTo(cur, vol(), 200); return; }
    const v = makeVoice(want);
    if (!v) { fails.add(want); return; }
    const old = cur;
    cur = v;
    fadeTo(v, vol(), rules.ambienceFadeMs);
    v.el.play().catch(() => { /* 막히면 다음 손길에 */ });
    if (old) { fadeTo(old, 0, rules.ambienceFadeMs); setTimeout(() => release(old), rules.ambienceFadeMs + 80); }
  } catch { /* 무시 */ }
}
function wire(): void {
  if (wired || off()) return;
  wired = true;
  const onGesture = () => { gestured = true; apply(); };
  for (const ev of ['pointerdown', 'keydown', 'touchend'] as const) window.addEventListener(ev, onGesture, { capture: true, passive: true });
  document.addEventListener('visibilitychange', apply);
}

/** bgm.ts가 상황 · 곡이 바뀔 때 부름. track = 지금 고른 배경음 곡 이름. */
export function setAmbience(sit: string, track: string | null, turn: number, r?: AmbienceRules): void {
  if (off()) return;
  if (r) rules = r;
  wire();
  wanted = ambienceFor(sit, track, turn, fails.size ? new Set([...HAVE].filter((n) => !fails.has(n))) : HAVE);
  apply();
}
