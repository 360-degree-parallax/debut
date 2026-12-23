// 감정 보이스 재생기(화면 전용, DEC-250). 고르기는 voice-map.ts, 부르는 곳은 VnStage 하나.
// 설정은 효과음과 따로(localStorage). 어떤 호출도 던지지 않음. 자동화 브라우저 · 숨은 탭 · 파일 없음이면 조용히 넘어감.
// 짧은 소리라 받아서 풀어 두고(AudioBuffer) 낸다. 늦게 받은 소리는 다음 대사에 겹치지 않게 버린다.
import list from 'virtual:bgm';
import { RULES } from '../core/config';
import { formatOrder, indexTracks } from './audio-files';
import { guardAudio } from './audio-wake';
import { clamp01 } from './sfx';
import { createVoiceGate, voiceFor, type VoicePick } from './voice-map';

const KEY_ON = 'debut-voice', KEY_VOL = 'debut-voice-vol';
const store = (): Storage | null => { try { return localStorage; } catch { return null; } };
export function voiceOn(): boolean { try { return store()?.getItem(KEY_ON) !== 'off'; } catch { return true; } }
export function setVoice(on: boolean): void {
  try { if (on) store()?.removeItem(KEY_ON); else store()?.setItem(KEY_ON, 'off'); } catch { /* 저장 불가 무시 */ }
  if (!on) stopVoice();
}
export function voiceVol(): number {
  try { const v = store()?.getItem(KEY_VOL); return v == null || v === '' ? 0.6 : clamp01(Number(v)); } catch { return 0.6; }
}
export function setVoiceVol(v: number): void { try { store()?.setItem(KEY_VOL, String(clamp01(v))); } catch { /* 무시 */ } }

/** 인물별 파일. 이름이 인물마다 겹치므로 폴더로 나눠 찾음. */
const files = (who: string, key: string) => {
  const t = indexTracks(list.filter((f) => f.startsWith(`audio/voice/${who}/`))).get(key);
  return t ? formatOrder(t, canOgg()).map((x) => `${import.meta.env.BASE_URL}${x.file}`) : [];
};
const canOgg = () => { try { return new Audio().canPlayType('audio/ogg; codecs=opus') !== ''; } catch { return false; } };
const quiet = () => typeof document === 'undefined' || document.hidden || typeof AudioContext === 'undefined' || !!navigator.webdriver || !voiceOn() || voiceVol() <= 0;

let ctx: AudioContext | null = null;
let cur: AudioBufferSourceNode | null = null;
let turn = 0; // 줄이 바뀌면 올라감. 받는 동안 바뀌었으면 내지 않음
const buffers = new Map<string, Promise<AudioBuffer | null>>();
const gate = createVoiceGate(RULES.sound.voiceRepeatMs, RULES.sound.voiceMoodGapLines);

guardAudio({
  ctx: () => ctx,
  wanted: () => !!ctx && voiceOn(),
  rebuild: () => {
    stopVoice();
    const old = ctx;
    ctx = null;
    try { void old?.close().catch(() => {}); } catch { /* 무시 */ }
    ensure();
  },
  hide: () => { stopVoice(); if (ctx?.state === 'running') void ctx.suspend().catch(() => {}); },
});

function ensure(): AudioContext | null {
  try {
    ctx ??= new AudioContext();
    if (ctx.state !== 'running') void ctx.resume().catch(() => {});
    return ctx;
  } catch { return null; }
}
function load(who: string, key: string): Promise<AudioBuffer | null> {
  const id = `${who}/${key}`;
  const have = buffers.get(id);
  if (have) return have;
  const got = (async () => {
    for (const url of files(who, key)) {
      try {
        const r = await fetch(url);
        const c = ensure();
        if (r.ok && c) return await c.decodeAudioData(await r.arrayBuffer());
      } catch { /* 다음 형식으로 */ }
    }
    return null;
  })();
  buffers.set(id, got);
  void got.then((b) => { if (!b) buffers.delete(id); });
  return got;
}

/** 지금 나는 소리를 끊음(다음 줄 · 멈춤 · 장면 닫힘). */
export function stopVoice(): void {
  turn++;
  try { cur?.stop(); } catch { /* 이미 끝남 */ }
  cur = null;
}
async function sound(who: string, pick: VoicePick): Promise<void> {
  const mine = turn, at = performance.now();
  const buf = await load(who, pick.key);
  if (!buf || mine !== turn || performance.now() - at > RULES.sound.voiceLateMs || quiet()) return;
  const c = ensure();
  if (!c) return;
  const src = c.createBufferSource(), gain = c.createGain();
  src.buffer = buf;
  gain.gain.value = Math.min(1, RULES.sound.voiceGain * (voiceVol() / 0.6));
  src.connect(gain).connect(c.destination);
  src.onended = () => { gain.disconnect(); if (cur === src) cur = null; };
  cur = src;
  src.start();
}
/** 대사 한 줄이 새로 나왔을 때. 앞 소리는 끊고, 맞는 소리가 있으면 낸다. */
export function speakLine(who: string, text: string, mood?: string): void {
  try {
    stopVoice();
    if (quiet()) return;
    const pick = voiceFor(who, text, mood);
    if (gate.pass(who, pick, performance.now())) void sound(who, pick!).catch(() => {});
  } catch { /* 소리 때문에 장면이 멈추지 않게 */ }
}
/** 다음 줄 소리를 미리 받아 둠. */
export function warmLine(who: string, text: string, mood?: string): void {
  try {
    const pick = quiet() ? null : voiceFor(who, text, mood);
    if (pick) void load(who, pick.key).catch(() => {});
  } catch { /* 무시 */ }
}
/** 설정에서 크기를 바꿀 때 들려주는 한마디. */
export function sampleVoice(): void {
  try { stopVoice(); if (!quiet()) void sound('T20', { key: 'gwaenchanayo', word: true }).catch(() => {}); } catch { /* 무시 */ }
}
