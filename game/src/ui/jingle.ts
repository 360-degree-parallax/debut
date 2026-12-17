// 징글 재생기(화면 전용): 짧은 한 번짜리 곡을 배경음 위에 얹고, 나오는 동안 배경음을 약 -8 dB 낮춘다(rules.sound).
// 설정: 효과음 켜기 · 크기를 따름(꺼져 있으면 징글도 조용). 어떤 호출도 던지지 않음. 자동화 브라우저(webdriver) · 숨은 탭 · 파일 없음이면 조용히 false.
// 파일: public/audio/jingle/j-<이름>.ogg · .mp3 (아주 짧아서 <audio> 한 번 재생, 끝나면 놓음).
import list from 'virtual:bgm';
import { RULES } from '../core/config';
import { formatOrder, indexTracks } from './audio-files';
import { guardAudio } from './audio-wake';
import { duckBgm } from './bgm';
import { createJingleGate, jingleLevel, type JingleName } from './jingle-map';
import { sfxOn, sfxVol } from './sfx';

const TRACKS = indexTracks(list.filter((f) => /^audio\/jingle\//.test(f)));
const gate = createJingleGate(RULES.sound.jingleGapMs, RULES.sound.jingleSoftGapMs);
const url = (f: string) => `${import.meta.env.BASE_URL}${f}`;
const canOgg = () => { try { return new Audio().canPlayType('audio/ogg') !== ''; } catch { return false; } };

let lastAt = -Infinity;
/** 최근 ms 안에 징글이 시작됐는가(sfx-watch가 같은 순간의 효과음을 양보하는 데 씀). */
export const jingleRecent = (ms: number): boolean => (typeof performance === 'undefined' ? false : performance.now() - lastAt < ms);

let ctx: AudioContext | null = null;
let cur: { el: HTMLAudioElement; stop: () => void } | null = null;

// 화면이 가려지면 징글을 끊고 멈춤, 돌아오면 깨움. 돌아온 뒤 컨텍스트가 고장 나 있으면(audio-wake.ts) 다음 탭 안에서 새로 만든다
// (징글 요소는 한 번 쓰고 놓으므로 새 컨텍스트에 그대로 이어짐).
guardAudio({
  ctx: () => ctx,
  wanted: () => !!ctx && sfxOn(),
  rebuild: () => {
    cur?.stop();
    const old = ctx;
    ctx = null;
    try { void old?.close().catch(() => {}); } catch { /* 무시 */ }
    try { if (typeof AudioContext !== 'undefined') ctx = new AudioContext(); } catch { ctx = null; }
  },
  hide: () => {
    cur?.stop();
    if (ctx?.state === 'running') void ctx.suspend().catch(() => {});
  },
});

/** 징글 하나. 시작했으면 true(호출한 쪽은 같은 몫의 효과음을 내지 않음), 못 내면 false(효과음으로 대신). */
export function playJingle(name: JingleName, scene?: AbortSignal): boolean {
  try {
    if (typeof document === 'undefined' || document.hidden) return false;
    if (typeof navigator !== 'undefined' && navigator.webdriver) return false;
    if (!sfxOn() || sfxVol() <= 0) return false;
    const t = TRACKS.get(`j-${name}`);
    const files = t ? formatOrder(t, canOgg()) : [];
    if (!files.length) return false;
    const now = performance.now();
    if (scene?.aborted || (!gate.pass(name, now) && !scene)) return false;
    lastAt = now;
    cur?.stop();
    const S = RULES.sound;
    const level = jingleLevel(S.jingleGain, sfxVol());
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
    if (!gain) el.volume = level; // iOS는 el.volume이 안 먹지만 Web Audio가 없을 때만 이 길
    let i = 0, done = false, guard = 0;
    const stop = () => {
      if (done) return;
      done = true;
      scene?.removeEventListener('abort', stop);
      clearTimeout(guard);
      duckBgm(null, S.jingleDuckReleaseMs);
      try { el.pause(); el.removeAttribute('src'); el.load(); node?.disconnect(); gain?.disconnect(); } catch { /* 무시 */ }
      if (cur?.el === el) cur = null;
    };
    scene?.addEventListener('abort', stop, { once: true });
    el.addEventListener('ended', () => setTimeout(stop, 50));
    el.addEventListener('error', () => { const f = files[++i]; if (f) { el.src = url(f.file); el.play().catch(stop); } else stop(); });
    el.src = url(files[0]!.file);
    cur = { el, stop };
    guard = window.setTimeout(stop, 20000); // 어떤 일이 있어도 배경음은 20초 안에 돌아옴
    duckBgm(S.jingleDuckDb, S.jingleDuckAttackMs);
    el.play().catch(stop);
    return true;
  } catch { return false; }
}
