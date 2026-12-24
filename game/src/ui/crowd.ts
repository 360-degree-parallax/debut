// 관객 소리(화면 전용): 실제 군중 녹음으로 만든 한 번짜리 소리(public/audio/crowd/c-*.ogg · mp3, 제작 07-ideation/bgm-renewal/crowd.py, 재료 전부 CC0).
// 배경음 · 징글 위에 얹힌다. 효과음 켜기 · 크기를 따르고, 한 번에 하나만(새 소리가 오면 앞 소리는 부드럽게 사라짐). 화면이 닫히면 사라진다.
// 어떤 호출도 던지지 않음. 자동화 브라우저(webdriver) · 숨은 탭 · 파일 없음이면 조용히 끝.
import { useEffect } from 'preact/hooks';
import list from 'virtual:bgm';
import { RULES } from '../core/config';
import { formatOrder, indexTracks } from './audio-files';
import { guardAudio } from './audio-wake';
import { CROWD_DB, type CrowdName } from './crowd-map';
import { jingleLevel } from './jingle-map';
import { sfxOn, sfxVol } from './sfx';

const TRACKS = indexTracks(list.filter((f) => /^audio\/crowd\//.test(f)));
const url = (f: string) => `${import.meta.env.BASE_URL}${f}`;
const canOgg = () => { try { return new Audio().canPlayType('audio/ogg') !== ''; } catch { return false; } };
const FADE_MS = 450;

let ctx: AudioContext | null = null;
let cur: ((ms?: number) => void) | null = null;

guardAudio({
  ctx: () => ctx,
  wanted: () => !!ctx && sfxOn(),
  rebuild: () => {
    cur?.(0);
    const old = ctx;
    ctx = null;
    try { void old?.close().catch(() => {}); } catch { /* 무시 */ }
    try { if (typeof AudioContext !== 'undefined') ctx = new AudioContext(); } catch { ctx = null; }
  },
  hide: () => {
    cur?.(0);
    if (ctx?.state === 'running') void ctx.suspend().catch(() => {});
  },
});

/** 관객 소리 하나. 돌려주는 함수를 부르면 사라진다(못 냈으면 빈 함수). */
export function playCrowd(name: CrowdName, scene?: AbortSignal): () => void {
  const none = () => {};
  try {
    if (typeof document === 'undefined' || document.hidden || scene?.aborted) return none;
    if (typeof navigator !== 'undefined' && navigator.webdriver) return none;
    if (!sfxOn() || sfxVol() <= 0) return none;
    const t = TRACKS.get(`c-${name}`);
    const files = t ? formatOrder(t, canOgg()) : [];
    if (!files.length) return none;
    cur?.();
    const level = jingleLevel(RULES.sound.crowdGain * Math.pow(10, CROWD_DB[name] / 20), sfxVol());
    const el = new Audio();
    el.preload = 'auto';
    let gain: GainNode | null = null, node: MediaElementAudioSourceNode | null = null;
    try {
      if (!ctx && typeof AudioContext !== 'undefined') ctx = new AudioContext();
      if (ctx) {
        if (ctx.state !== 'running') void ctx.resume().catch(() => {});
        node = ctx.createMediaElementSource(el);
        gain = ctx.createGain();
        gain.gain.value = level;
        node.connect(gain).connect(ctx.destination);
      }
    } catch { node = gain = null; }
    if (!gain) el.volume = level;
    let i = 0, done = false, guard = 0;
    const free = () => { try { el.pause(); el.removeAttribute('src'); el.load(); node?.disconnect(); gain?.disconnect(); } catch { /* 무시 */ } };
    const stop = (ms: number = FADE_MS) => {
      if (done) return;
      done = true;
      clearTimeout(guard);
      scene?.removeEventListener('abort', onAbort);
      if (cur === stop) cur = null;
      if (gain && ctx && ms > 0) {
        try { gain.gain.setTargetAtTime(0, ctx.currentTime, ms / 3000); } catch { /* 무시 */ }
        setTimeout(free, ms + 80);
      } else free();
    };
    const onAbort = () => stop();
    scene?.addEventListener('abort', onAbort, { once: true });
    el.addEventListener('ended', () => stop(0));
    el.addEventListener('error', () => { if (done) return; const f = files[++i]; if (f) { el.src = url(f.file); el.play().catch(() => stop(0)); } else stop(0); });
    el.src = url(files[0]!.file);
    cur = stop;
    guard = window.setTimeout(() => stop(0), 20000);
    el.play().catch(() => { if (el.error == null) stop(0); }); // 형식 오류는 위 error가 다음 파일로
    return () => stop();
  } catch { return none; }
}

/** 화면이 떠 있는 동안의 관객 소리. key가 바뀌면 다시(다음 곡 등), 닫히면 사라짐. delay = 화면이 뜬 뒤 기다리는 시간(ms). */
export function useCrowd(name: CrowdName | null, key: unknown = name, delay = 0): void {
  useEffect(() => {
    if (!name) return;
    let stop = () => {};
    const t = setTimeout(() => { stop = playCrowd(name); }, delay);
    return () => { clearTimeout(t); stop(); };
  }, [name, key]);
}
