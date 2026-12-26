// 효과음(순수 브라우저 모듈, 엔진 밖). 화면 연출 전용 — 게임 상태 · 규칙과 무관.
// 2026-12-23: 악기와 버튼 녹음, 합성을 겹쳐 만든 묶음 파일 하나(audio/sfx/s-sfx, 자리표 data/sfx.json)를 잘라 재생한다. 2026-12-24부터 소리는 98년식 FM 음원(DEC-260, 07-ideation/bgm-renewal/retro.py). 구성은 sfx.py(SNS 4종) · sfx2.py(나머지와 묶음).
//   첫 손길에 내려받고, 아직 못 받았거나 실패했거나 묶음에 없는 이름(applause · cheer)은 아래 합성 레시피가 대신 낸다.
// ── 아래는 대신 나는 합성 소리 설명 ──
// 느낌: 업무폰 OS + 은박 수집 카드. 부드럽고 짧게(대부분 300ms 미만), 날카롭지 않게.
// 공통 재료: ① 종(bell) = 비정수배음 1 · 2.76 · 5.4 의 사인 합(금속 은빛) + 약한 디튠 + 빠른 어택(3ms) 지수 감쇠, 높은 배음일수록 빨리 사라짐
//   ② 노이즈 = 미리 만든 1초 백색 소음을 로우패스/밴드패스로 깎음 ③ 짧은 스테레오 리버브(감쇠 노이즈 임펄스 1.0초, 한 번만 생성) 약하게 섞음
//   ④ 마스터: DynamicsCompressor → 마스터 게인(약 -18 dBFS × 볼륨). 소리는 모두 이 길로만 나감.
// 소리별 레시피:
//   tap     = 종 E6 하나, 배음 약하게, 40ms 감쇠 + 아주 작은 볼륨(부드러운 눌림 틱)
//   select  = 대역 통과 노이즈 60ms(종이 튕김, 2.4k→1.2k 쓸어내림) + 나무 클릭(사인 220Hz→110Hz 25ms)
//   send    = 하이패스 노이즈를 밴드패스 800→3200Hz로 쓸어 올림 180ms(공기 같은 위쪽 스윕) + 아주 약한 종 A5
//   receive = LINK 말풍선 두 번 D5 → A5, 105ms 간격
//   notify  = 종 두 번 B4 · B4(조금 낮고 존재감 큼, 배음 더 큼) 110ms 간격 + 짧은 리버브 꼬리
//   success = 종 상승 3화음 C5 → E5 → G5(60ms 간격), 마지막 음이 길게 울림
//   great   = 종 C5 E5 G5 C6 E6 빠른 아르페지오 + 고음 배음(디튠 두 겹으로 반짝임) + 대역 노이즈 반짝 꼬리, 약 900ms
//   fail    = 낮은 사인 두 음 G3 → D3(하강) 느린 어택 · 로우패스, 벌주지 않게 작고 둥글게
//   coin    = 금속 틱 2번(종 비율 1 · 2.76 · 5.4, 짧은 감쇠 70ms, A6 · E7), 90ms 간격
//   page    = 로우패스 노이즈를 600→2500Hz 부드러운 쓸림 220ms(종이 미끄러짐) + 끝에 작은 톡
//   moment  = 사인 + 약한 톱니 코드 패드(C3 G3 E4 B4, 1.5초 스웰 후 감쇠, 로우패스) + 위에 종 E6 · C7 (900ms 지점)
// 2026-12-14 추가(같은 재료 · 같은 톤, 레시피는 RECIPE 안 주석):
//   선택 · 화면: choice · choiceKey · locked · toggleOn · toggleOff · open · close · back · error · pop · keytap · whoosh · tick
//   일정 · 카드: slotPut · slotRemove · cardFlip · shine · shutter · stamp
//   성장 · 관계: statUp · statDown · rankUp · levelUp · relUp · relDown · reward · unlock · trophy
//   하루 · 사건: dayStart · dayEnd · weekStart · buzz · ring · warn · heartbeat · applause · cheer
// 붙이는 법: 코드에서 play('이름'), 또는 버튼에 data-sfx="이름"(아래 전역 클릭). class="choice" 버튼은 저절로 choice.
// 어디서 나는지(2026-12-14):
//   클릭(sfx-map.ts 규칙): 아래 탭 page · 작은 탭 tap · 고르기 select · 선택지 choice · 중요 선택 choiceKey · 닫기 close · 뒤로 back · 열기 open
//     잠긴 것 locked · 일정 넣기 slotPut · 일정 빼기 slotRemove · 업무 카드 cardFlip · 결재 · 확정 stamp · 상점 사기 coin · 하루 시작 버튼 whoosh
//     켜고 끄는 스위치 toggleOn/toggleOff · 글 입력 keytap · 그 밖의 버튼 tap
//   상태가 바뀔 때(sfx-watch.ts): 전화 ring · LINK receive · PULSE pulseAlert · POST postAlert · 등급 오름 rankUp · 데뷔 trophy · 단계 오름 levelUp · 새로 열림 unlock · 목표 이룸 reward
//     새 주 weekStart · 새 날 dayStart · 밤 dayEnd · 체력 낮음 warn · 실력 · 컨디션 오름 statUp 내림 statDown · 호감도 신뢰도 오름 relUp 내림 relDown · 돈 늘어남 coin
//   화면 안에서 직접(play 호출): 평가 great fail · 사건 창 notify · 새 창 open · 월말 노트 page coin moment · 톡 send receive · 하루 결과 등급 소리
//   쓰지 않음: heartbeat(평가 전 긴장용) · shine · shutter · pop · tick · error · applause · cheer · success · great는 결과 장면 전용
// 제한: 같은 소리는 80ms에 한 번, 동시에 6개까지. 설정은 localStorage(debut-sfx, debut-sfx-vol). 어떤 호출도 던지지 않는다.

import sheet from '../../data/sfx.json';
import { playbackSession } from './audio-files';
import { guardAudio } from './audio-wake';
import { LOCKED_QUIET_SEL, TOGGLE_SEL, TYPING_SEL, sfxForClick, toggleSfx } from './sfx-map';

export const SFX_NAMES = [
  'tap', 'select', 'send', 'receive', 'pulseAlert', 'postAlert', 'notify', 'success', 'great', 'fail', 'coin', 'page', 'moment',
  'choice', 'choiceKey', 'locked', 'toggleOn', 'toggleOff', 'open', 'close', 'back', 'error', 'pop', 'keytap', 'whoosh', 'tick',
  'slotPut', 'slotRemove', 'cardFlip', 'shine', 'shutter', 'stamp',
  'statUp', 'statDown', 'rankUp', 'levelUp', 'relUp', 'relDown', 'reward', 'unlock', 'trophy',
  'dayStart', 'dayEnd', 'weekStart', 'buzz', 'ring', 'warn', 'heartbeat', 'applause', 'cheer',
  'signT01', 'signT02', 'signT03', 'signT20', // 멤버 소리 표식(member-sign.ts)
] as const;
export type SfxName = (typeof SFX_NAMES)[number];
/** 개발자 도구 미리 듣기용 한국어 이름(화면에 숨김 값 없음). */
export const SFX_LABEL: Record<SfxName, string> = {
  tap: '누름', select: '고름', send: '보냄', receive: 'LINK 수신', pulseAlert: 'PULSE 수신', postAlert: 'POST 수신', notify: '알림', success: '성공', great: '대성공', fail: '실패', coin: '돈', page: '넘김', moment: '순간',
  choice: '선택지', choiceKey: '중요 선택', locked: '잠김', toggleOn: '켬', toggleOff: '끔', open: '열기', close: '닫기', back: '뒤로', error: '안 됨', pop: '말풍선', keytap: '타자', whoosh: '전환', tick: '시간',
  slotPut: '일정 넣기', slotRemove: '일정 빼기', cardFlip: '카드 뒤집기', shine: '은박 반짝', shutter: '셔터', stamp: '결재 도장',
  statUp: '오름', statDown: '내림', rankUp: '등급 오름', levelUp: '단계 오름', relUp: '관계 오름', relDown: '관계 내림', reward: '보상', unlock: '새로 열림', trophy: '1위 · 시상',
  dayStart: '아침', dayEnd: '밤', weekStart: '새 주', buzz: '진동', ring: '전화벨', warn: '주의', heartbeat: '두근', applause: '박수', cheer: '환호',
  signT01: '승재 표식', signT02: '태건 표식', signT03: '도하 표식', signT20: '준희 표식',
};

/** 소리별 크기 보정(dB). 들리는 크기(400ms 최대 LUFS)를 등급별 목표에 맞춤: 아주 작은 틱 -38 · 화면 조작 -32 · 결과 알림 -27 · 사건 -24 · 큰 순간 -20(미리 듣기 렌더 기준).
 *  값은 개발 도구로 재서 정함(2026-12-14). 압축기 앞에 걸리므로 큰 값도 찢어지지 않음. */
// SFX_TRIM_START
export const SFX_TRIM_DB: Record<SfxName, number> = {
  keytap: 23.1, tick: 15.7,
  tap: 16.8, select: 6.9, send: 6.2, page: 3.6, choice: -2.1, locked: 3.6, toggleOn: 4.4, toggleOff: 7.9, open: 9.5, close: 8.4, back: 12.4, error: 7.8, pop: 10.5, whoosh: 5.2, slotPut: 3.4, slotRemove: 11.3, cardFlip: 8.9, shutter: 9.2,
  receive: -0.8, pulseAlert: 2.1, postAlert: 0.8, coin: 7.8, shine: 1.9, stamp: 6.0, statUp: 11.6, statDown: 13.8, relUp: -1.4, relDown: 1.6, ring: 4.2, buzz: -6.2, warn: 1.2, heartbeat: 1.9, applause: 5.7,
  notify: 2.4, success: 0.6, fail: -1.5, choiceKey: -1.3, rankUp: -2.5, levelUp: -3.2, reward: 1.2, unlock: -0.2, dayStart: -1.2, dayEnd: 0.3, weekStart: -1.1, cheer: 3.6,
  great: -0.3, trophy: -3.7, moment: -4.3,
  signT01: 0, signT02: 0, signT03: 0, signT20: 0,
};
// SFX_TRIM_END
const trimGain = (name: SfxName) => Math.pow(10, (SFX_TRIM_DB[name] ?? 0) / 20);
/** 소리 하나 몫의 보정 단계를 dry · wet 앞에 끼움. */
function trimmed(c: BaseAudioContext, o: Out, name: SfxName): Out {
  const g = trimGain(name);
  if (g === 1) return o;
  const d = c.createGain(); d.gain.value = g; d.connect(o.dry);
  const w = c.createGain(); w.gain.value = g; w.connect(o.wet);
  return { dry: d, wet: w };
}

const KEY_ON = 'debut-sfx';
const KEY_VOL = 'debut-sfx-vol';
export const THROTTLE_MS = 80;
export const MAX_VOICES = 6;

// ── 순수 부분(AudioContext 없이 시험) ──
/** 같은 소리 간격 · 동시 소리 수 제한. 통과하면 기록하고 true. */
export function createGate(throttleMs = THROTTLE_MS, maxVoices = MAX_VOICES) {
  const last = new Map<string, number>();
  let ends: number[] = [];
  return {
    pass(name: string, now: number, durMs: number): boolean {
      ends = ends.filter((e) => e > now);
      const l = last.get(name);
      if (l !== undefined && now - l < throttleMs) return false;
      if (ends.length >= maxVoices) return false;
      last.set(name, now);
      ends.push(now + durMs);
      return true;
    },
  };
}
export const clamp01 = (n: number) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0.6);

// ── 설정 ──
const store = (): Storage | null => { try { return localStorage; } catch { return null; } };
export function sfxOn(): boolean { try { return store()?.getItem(KEY_ON) !== 'off'; } catch { return true; } }
export function setSfx(on: boolean): void { try { if (on) store()?.removeItem(KEY_ON); else store()?.setItem(KEY_ON, 'off'); } catch { /* 저장 불가 무시 */ } }
export function sfxVol(): number {
  try { const v = store()?.getItem(KEY_VOL); return v == null || v === '' ? 0.6 : clamp01(Number(v)); } catch { return 0.6; }
}
export function setSfxVol(v: number): void {
  const c = clamp01(v);
  try { store()?.setItem(KEY_VOL, String(c)); } catch { /* 무시 */ }
  if (master && ctx) master.gain.setTargetAtTime(masterGain(c), ctx.currentTime, 0.02);
}
const masterGain = (vol: number) => 0.126 * (vol / 0.6); // 0.126 ≈ -18 dBFS (볼륨 0.6 기준)

// ── 오디오 그래프 ──
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let dry: GainNode | null = null;
let wet: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;
let dead = false;
const gate = createGate();

function ensure(): AudioContext | null {
  if (dead || typeof window === 'undefined') return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) { dead = true; return null; }
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -24; comp.knee.value = 18; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.18;
      master = ctx.createGain();
      master.gain.value = masterGain(sfxVol());
      comp.connect(master); master.connect(ctx.destination);
      dry = ctx.createGain(); dry.gain.value = 1; dry.connect(comp);
      // 리버브: 감쇠 노이즈 임펄스(스테레오 1.0초), 한 번만
      const len = Math.floor(ctx.sampleRate * 1.0);
      const ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = ir.getChannelData(c);
        let lp = 0;
        for (let i = 0; i < len; i++) { lp += (Math.random() * 2 - 1 - lp) * 0.35; d[i] = lp * Math.pow(1 - i / len, 2.6) * 1.6; }
      }
      const conv = ctx.createConvolver(); conv.buffer = ir;
      wet = ctx.createGain(); wet.gain.value = 0.22;
      wet.connect(conv); conv.connect(comp);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const nd = noiseBuf.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    }
    loadBank(ctx);
    if (ctx.state !== 'running') void ctx.resume().catch(() => {}); // suspended뿐 아니라 iOS 'interrupted'(전화 · 다른 앱 소리 뒤)도 다시 깨움
    return ctx;
  } catch { dead = true; return null; }
}

// ── 악기로 만든 소리(묶음 파일) ──
/** 이름 → [시작 초, 길이 초]. 없는 이름은 합성으로. */
export const sampleAt = (name: SfxName): readonly [number, number] | undefined => (sheet.at as unknown as Record<string, [number, number] | undefined>)[name];
/** 묶음을 낼 크기: 합성 길(masterGain)과 같은 비율. 파일은 게임보다 4배 크게 만들어 둠. */
export const sampleGain = (vol: number): number => masterGain(vol) * 1.984;
let bank: AudioBuffer | null = null;
let bankTry = 0; // 받는 중이거나 실패가 쌓이면 다시 받지 않음
let bankBusy = false;
function loadBank(c: AudioContext): void {
  if (bank || bankBusy || bankTry >= 3 || typeof fetch === 'undefined') return;
  if (typeof navigator !== 'undefined' && navigator.webdriver) return;
  bankBusy = true; bankTry++;
  void (async () => {
    let ogg = false;
    try { ogg = new Audio().canPlayType('audio/ogg; codecs=opus') !== ''; } catch { /* mp3로 */ }
    for (const ext of ogg ? ['ogg', 'mp3'] : ['mp3']) {
      try {
        const r = await fetch(`${import.meta.env.BASE_URL}audio/sfx/s-sfx.${ext}?v=${sheet.v}`); // 자리표와 파일이 어긋나지 않게 판 번호를 붙임
        if (!r.ok) continue;
        bank = await c.decodeAudioData(await r.arrayBuffer());
        break;
      } catch { /* 다음 형식 */ }
    }
    bankBusy = false;
  })();
}
/** 묶음에서 하나 재생. 못 내면 false. */
function playSample(c: AudioContext, name: SfxName): boolean {
  const at = sampleAt(name);
  if (!bank || !at) return false;
  const src = c.createBufferSource(); src.buffer = bank;
  const g = c.createGain(); g.gain.value = sampleGain(sfxVol());
  src.connect(g); g.connect(c.destination);
  src.onended = () => { src.disconnect(); g.disconnect(); };
  src.start(c.currentTime + 0.005, Math.max(0, at[0]), at[1]);
  return true;
}

/** 돌아온 뒤 컨텍스트가 고장 나 있으면(audio-wake.ts) 놓아 준다. 바로 이어지는 ensure()가 탭 안에서 새로 만든다. */
function drop(): void {
  const old = ctx;
  ctx = master = dry = wet = null;
  noiseBuf = null;
  try { void old?.close().catch(() => {}); } catch { /* 무시 */ }
}

// 첫 사용자 동작에서 컨텍스트를 만들어 두고(자동 재생 규칙), 이후 타이머로 나는 소리도 나게 함.
// 손길마다(once 아님): iOS는 전화 · 다른 앱 · 화면 끔 뒤 컨텍스트가 멈춰 있어 다음 손길에 다시 깨워야 하고, 깨워도 안 나면 새로 만든다.
// 화면이 가려지면 멈춤(남은 꼬리 소리도 끊음), 돌아오면 깨움.
guardAudio({
  ctx: () => ctx,
  wanted: () => !!ctx && sfxOn(),
  rebuild: drop,
  hide: () => { if (ctx?.state === 'running') void ctx.suspend().catch(() => {}); },
  gesture: () => { playbackSession(); ensure(); },
});

type Out = { dry: AudioNode; wet: AudioNode };
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** 종 한 음: 비정수배음 합 + 디튠. send = 리버브 보내기 양. */
function bell(c: AudioContext, o: Out, t: number, f: number, o2: { g?: number; dec?: number; send?: number; pan?: number; ratios?: number[]; amps?: number[]; detune?: number } = {}) {
  const g = o2.g ?? 0.5, dec = o2.dec ?? 0.22, ratios = o2.ratios ?? [1, 2.76, 5.4], amps = o2.amps ?? [1, 0.38, 0.14];
  const out = c.createGain();
  const pan = c.createStereoPanner?.();
  if (pan) { pan.pan.value = o2.pan ?? 0; out.connect(pan); pan.connect(o.dry as AudioNode); } else out.connect(o.dry as AudioNode);
  const s = c.createGain(); s.gain.value = o2.send ?? 0.5; out.connect(s); s.connect(o.wet as AudioNode);
  ratios.forEach((r, i) => {
    const osc = c.createOscillator(); osc.type = 'sine';
    osc.frequency.value = f * r;
    osc.detune.value = rnd(-(o2.detune ?? 4), o2.detune ?? 4);
    const e = c.createGain(); const peak = g * (amps[i] ?? 0.1);
    const d = dec / (1 + i * 0.9); // 높은 배음일수록 빨리 사라짐
    e.gain.setValueAtTime(0.0001, t);
    e.gain.linearRampToValueAtTime(peak, t + 0.003);
    e.gain.exponentialRampToValueAtTime(0.0001, t + 0.003 + d);
    osc.connect(e); e.connect(out);
    osc.start(t); osc.stop(t + d + 0.05);
  });
}

/** 깎은 노이즈 한 번: 필터를 f0 → f1로 쓸어 줌. */
function noise(c: AudioContext, o: Out, t: number, dur: number, type: BiquadFilterType, f0: number, f1: number, g: number, q = 0.8, send = 0.3, attack = 0.01) {
  if (!noiseBuf) return;
  const src = c.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  const f = c.createBiquadFilter(); f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const e = c.createGain();
  e.gain.setValueAtTime(0.0001, t);
  e.gain.linearRampToValueAtTime(g, t + attack);
  e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(e); e.connect(o.dry as AudioNode);
  const s = c.createGain(); s.gain.value = send; e.connect(s); s.connect(o.wet as AudioNode);
  src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
}

/** 사인/톱니 한 음(패드 · 나무 클릭 · 낮은 음). lp = 로우패스 주파수. */
function tone(c: AudioContext, o: Out, t: number, f0: number, f1: number, dur: number, g: number, o2: { type?: OscillatorType; attack?: number; lp?: number; send?: number; hold?: number } = {}) {
  const osc = c.createOscillator(); osc.type = o2.type ?? 'sine';
  osc.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o2.lp ?? 4000;
  const e = c.createGain(); const a = o2.attack ?? 0.004;
  e.gain.setValueAtTime(0.0001, t);
  e.gain.linearRampToValueAtTime(g, t + a);
  if (o2.hold) e.gain.setValueAtTime(g, t + a + o2.hold);
  e.gain.exponentialRampToValueAtTime(0.0001, t + a + (o2.hold ?? 0) + dur);
  osc.connect(lp); lp.connect(e); e.connect(o.dry as AudioNode);
  const s = c.createGain(); s.gain.value = o2.send ?? 0.3; e.connect(s); s.connect(o.wet as AudioNode);
  osc.start(t); osc.stop(t + a + (o2.hold ?? 0) + dur + 0.05);
}

const N = { A3: 220, C4: 261.63, D4: 293.66, F4: 349.23, G4: 392, A4: 440, D5: 587.33, F5: 698.46, A5b: 830.61, B5: 987.77, D6: 1174.66, G6: 1567.98, B6: 1975.53, E7b: 2637, B7: 3951.07, G3: 196, D3: 146.83, C3: 130.81, E4: 329.63, B4: 493.88, A5: 880, C5: 523.25, E5: 659.25, G5: 783.99, GS5: 830.61, C6: 1046.5, E6: 1318.5, A6: 1760, C7: 2093, E7: 2637 };

/** 소리별 [길이(ms) 대략, 재생 함수] */
/** 멤버 표식 대신 소리: 부드러운 사인 음 두셋. */
function sign(c: BaseAudioContext, o: Out, t: number, notes: readonly (readonly [number, number])[]): void {
  for (const [f, at] of notes) tone(c as AudioContext, o, t + at, f, f, 0.3, 0.12, { attack: 0.01, lp: 2400, send: 0.3 });
}
const RECIPE: Record<SfxName, [number, (c: AudioContext, o: Out, t: number) => void]> = {
  tap: [90, (c, o, t) => bell(c, o, t, N.E6, { g: 0.12, dec: 0.04, send: 0.1, amps: [1, 0.2, 0.05] })],
  select: [160, (c, o, t) => {
    noise(c, o, t, 0.07, 'bandpass', 2400, 1200, 0.28, 0.9, 0.12, 0.004);
    tone(c, o, t + 0.01, 220, 110, 0.03, 0.3, { attack: 0.002, lp: 900, send: 0.05 });
  }],
  send: [260, (c, o, t) => {
    noise(c, o, t, 0.18, 'bandpass', 800, 3200, 0.2, 1.2, 0.35, 0.05);
    bell(c, o, t + 0.1, N.A5, { g: 0.07, dec: 0.12, send: 0.5, amps: [1, 0.15, 0.04] });
  }],
  // LINK · 가볍게 위로 튀는 말풍선. 둘째 음에만 짧은 유리 울림을 남긴다.
  receive: [320, (c, o, t) => {
    tone(c, o, t, 475, N.D5, 0.102, 0.43, { attack: 0.006, send: 0.13 });
    tone(c, o, t + 0.105, 795, N.A5, 0.18, 0.37, { attack: 0.006, send: 0.2 });
    bell(c, o, t + 0.11, N.A5, { g: 0.11, dec: 0.17, amps: [1, 0.15, 0.025], send: 0.23 });
  }],
  // PULSE · 높은 세 음이 한 번 굴러서 가라앉는다. 가운데 음은 약박.
  pulseAlert: [390, (c, o, t) => {
    bell(c, o, t, N.C6, { g: 0.26, dec: 0.12, pan: -0.18, amps: [1, 0.19, 0.035] });
    bell(c, o, t + 0.065, N.E6, { g: 0.19, dec: 0.11, pan: 0.18, amps: [1, 0.12, 0.02] });
    bell(c, o, t + 0.155, N.G5, { g: 0.3, dec: 0.22, send: 0.48, amps: [1, 0.22, 0.04] });
  }],
  // POST · 종이가 들어오는 마찰음 뒤에 낮은 도착음 한 번.
  postAlert: [490, (c, o, t) => {
    noise(c, o, t, 0.145, 'bandpass', 3200, 950, 0.23, 0.72, 0.07, 0.026);
    tone(c, o, t + 0.115, 255, 158, 0.06, 0.26, { lp: 650, send: 0.05 });
    bell(c, o, t + 0.12, N.G4, { g: 0.36, dec: 0.35, ratios: [1, 2, 3.01], amps: [1, 0.42, 0.16], send: 0.23 });
  }],
  notify: [480, (c, o, t) => {
    bell(c, o, t, N.B4, { g: 0.42, dec: 0.2, send: 0.6, amps: [1, 0.5, 0.2] });
    bell(c, o, t + 0.11, N.B4, { g: 0.46, dec: 0.3, send: 0.7, amps: [1, 0.5, 0.2] });
  }],
  success: [560, (c, o, t) => {
    [N.C5, N.E5, N.G5].forEach((f, i) => bell(c, o, t + i * 0.06, f, { g: 0.3, dec: i === 2 ? 0.45 : 0.2, send: 0.5, pan: (i - 1) * 0.12 }));
  }],
  great: [1000, (c, o, t) => {
    [N.C5, N.E5, N.G5, N.C6, N.E6].forEach((f, i) => {
      bell(c, o, t + i * 0.065, f, { g: 0.28, dec: 0.35 + i * 0.05, send: 0.65, pan: (i - 2) * 0.15, detune: 6 });
      bell(c, o, t + i * 0.065 + 0.004, f * 2.005, { g: 0.1, dec: 0.5, send: 0.8, ratios: [1, 2.76], amps: [1, 0.3], detune: 9 }); // 반짝이는 고음 겹
    });
    bell(c, o, t + 0.4, N.C7, { g: 0.12, dec: 0.5, send: 0.9, amps: [1, 0.3, 0.1] });
    noise(c, o, t + 0.3, 0.55, 'bandpass', 6500, 9500, 0.07, 2.5, 0.9, 0.08); // 은박 반짝 꼬리
  }],
  fail: [520, (c, o, t) => {
    tone(c, o, t, N.G3, N.G3 * 0.98, 0.22, 0.3, { attack: 0.02, lp: 700, send: 0.25 });
    tone(c, o, t + 0.16, N.D3, N.D3 * 0.97, 0.3, 0.33, { attack: 0.03, lp: 600, send: 0.3 });
  }],
  coin: [300, (c, o, t) => {
    bell(c, o, t, N.A6, { g: 0.17, dec: 0.07, send: 0.25, amps: [1, 0.7, 0.35] });
    bell(c, o, t + 0.09, N.E7, { g: 0.15, dec: 0.09, send: 0.3, amps: [1, 0.7, 0.35] });
  }],
  page: [320, (c, o, t) => {
    noise(c, o, t, 0.22, 'lowpass', 600, 2500, 0.32, 0.6, 0.15, 0.06);
    tone(c, o, t + 0.2, 180, 100, 0.03, 0.15, { attack: 0.002, lp: 700, send: 0.05 });
  }],
  moment: [1700, (c, o, t) => {
    [N.C3, N.G3, N.E4, N.B4].forEach((f, i) => {
      tone(c, o, t, f, f, 0.75, 0.16 - i * 0.015, { type: i < 2 ? 'sawtooth' : 'sine', attack: 0.7, hold: 0.1, lp: 1100 + i * 250, send: 0.7 });
    });
    bell(c, o, t + 0.9, N.E6, { g: 0.26, dec: 0.7, send: 0.9 });
    bell(c, o, t + 1.0, N.C7, { g: 0.13, dec: 0.7, send: 0.9, amps: [1, 0.3, 0.1] });
  }],
  // ── 선택 · 화면 ──
  // choice: 선택지 고름 = 종이 튕김(짧은 밴드 노이즈) + 은 종 G5 → C6 빠른 두 음(「딸깍-링」), 따뜻하게
  choice: [300, (c, o, t) => {
    noise(c, o, t, 0.05, 'bandpass', 2600, 1400, 0.2, 0.9, 0.1, 0.003);
    bell(c, o, t + 0.015, N.G5, { g: 0.2, dec: 0.12, send: 0.35, pan: -0.08, amps: [1, 0.3, 0.08] });
    bell(c, o, t + 0.07, N.C6, { g: 0.22, dec: 0.2, send: 0.45, pan: 0.08, amps: [1, 0.3, 0.08] });
  }],
  // choiceKey: 갈림길 선택 = 낮은 종 C4 · G4 겹침 + 사인 패드가 살짝 부풂(무게 있게, 길지 않게)
  choiceKey: [900, (c, o, t) => {
    noise(c, o, t, 0.06, 'bandpass', 2000, 1000, 0.18, 0.9, 0.1, 0.003);
    bell(c, o, t + 0.02, N.C4, { g: 0.36, dec: 0.55, send: 0.7, amps: [1, 0.45, 0.15] });
    bell(c, o, t + 0.05, N.G4, { g: 0.24, dec: 0.6, send: 0.75, amps: [1, 0.35, 0.1] });
    tone(c, o, t + 0.02, N.C5, N.C5, 0.5, 0.06, { attack: 0.25, lp: 1400, send: 0.8 });
  }],
  // locked: 잠긴 것 누름 = 둔한 나무 두 번(300 → 200Hz), 작게 — 벌주는 소리 아님
  locked: [200, (c, o, t) => {
    tone(c, o, t, 300, 210, 0.04, 0.22, { attack: 0.002, lp: 800, send: 0.04 });
    tone(c, o, t + 0.07, 280, 190, 0.05, 0.18, { attack: 0.002, lp: 700, send: 0.04 });
  }],
  toggleOn: [180, (c, o, t) => { tone(c, o, t, 200, 140, 0.02, 0.18, { attack: 0.002, lp: 900, send: 0.03 }); bell(c, o, t + 0.02, N.A5, { g: 0.12, dec: 0.06, send: 0.2 }); bell(c, o, t + 0.06, N.E6, { g: 0.13, dec: 0.1, send: 0.25 }); }],
  toggleOff: [160, (c, o, t) => { tone(c, o, t, 180, 120, 0.02, 0.16, { attack: 0.002, lp: 800, send: 0.03 }); bell(c, o, t + 0.02, N.E6, { g: 0.09, dec: 0.05, send: 0.15 }); bell(c, o, t + 0.06, N.A5, { g: 0.1, dec: 0.08, send: 0.2 }); }],
  // open: 시트 · 서랍 열림 = 로우패스 노이즈 400 → 1800 쓸어 올림 + 작은 종 E6
  open: [220, (c, o, t) => { noise(c, o, t, 0.13, 'lowpass', 400, 1800, 0.22, 0.7, 0.15, 0.03); bell(c, o, t + 0.1, N.E6, { g: 0.07, dec: 0.08, send: 0.3, amps: [1, 0.2, 0.05] }); }],
  // close: 닫힘 = 반대로 1800 → 400 + 나무 톡
  close: [200, (c, o, t) => { noise(c, o, t, 0.11, 'lowpass', 1800, 400, 0.2, 0.7, 0.1, 0.01); tone(c, o, t + 0.1, 170, 100, 0.03, 0.14, { attack: 0.002, lp: 700, send: 0.04 }); }],
  back: [160, (c, o, t) => { tone(c, o, t, 190, 120, 0.035, 0.2, { attack: 0.002, lp: 800, send: 0.05 }); noise(c, o, t, 0.06, 'lowpass', 1500, 600, 0.1, 0.6, 0.05, 0.005); }],
  // error: 입력이 안 됨 = 세모파 두 음이 살짝 어긋나 맥놀이(330 · 311Hz), 로우패스로 둥글게
  error: [260, (c, o, t) => {
    tone(c, o, t, 330, 330, 0.16, 0.1, { type: 'triangle', attack: 0.01, lp: 900, send: 0.1 });
    tone(c, o, t, 311, 311, 0.16, 0.1, { type: 'triangle', attack: 0.01, lp: 900, send: 0.1 });
  }],
  // pop: 말풍선 = 사인 600 → 1200 아주 짧게 + 작은 고음 종
  pop: [120, (c, o, t) => { tone(c, o, t, 600, 1250, 0.045, 0.2, { attack: 0.002, lp: 3000, send: 0.1 }); bell(c, o, t + 0.03, N.E7, { g: 0.04, dec: 0.04, send: 0.2 }); }],
  // keytap: 타자 = 4kHz 대역 노이즈 15ms(아주 작게, 연속으로 써도 거슬리지 않게)
  keytap: [40, (c, o, t) => { noise(c, o, t, 0.018, 'bandpass', 4200, 3400, 0.09, 1.4, 0.02, 0.001); }],
  // whoosh: 화면 전환 = 밴드 노이즈 500 → 4000 300ms, 리버브 많이
  whoosh: [360, (c, o, t) => { noise(c, o, t, 0.3, 'bandpass', 500, 4000, 0.17, 1.1, 0.5, 0.12); }],
  // tick: 시간이 흐름 = 아주 작은 나무 틱 1kHz
  tick: [60, (c, o, t) => { tone(c, o, t, 1100, 900, 0.015, 0.08, { attack: 0.001, lp: 2500, send: 0.05 }); }],

  // ── 일정 · 카드 ──
  // slotPut: 칸에 일정 넣기 = 카드 끼우는 딸깍(노이즈 3000 → 1500) + 나무 260 → 130 + 작은 종 C6
  slotPut: [260, (c, o, t) => {
    noise(c, o, t, 0.04, 'bandpass', 3000, 1500, 0.24, 1, 0.08, 0.002);
    tone(c, o, t + 0.008, 260, 130, 0.04, 0.26, { attack: 0.002, lp: 1000, send: 0.05 });
    bell(c, o, t + 0.05, N.C6, { g: 0.13, dec: 0.14, send: 0.35 });
  }],
  slotRemove: [220, (c, o, t) => {
    tone(c, o, t, 140, 240, 0.04, 0.2, { attack: 0.002, lp: 900, send: 0.04 });
    noise(c, o, t + 0.02, 0.08, 'lowpass', 2200, 700, 0.14, 0.6, 0.06, 0.005);
  }],
  // cardFlip: 카드 뒤집기 = 노이즈 1200 → 4000 쓱 90ms + 끝에 톡
  cardFlip: [200, (c, o, t) => { noise(c, o, t, 0.09, 'bandpass', 1200, 4000, 0.22, 0.9, 0.15, 0.01); tone(c, o, t + 0.09, 420, 260, 0.025, 0.14, { attack: 0.001, lp: 1600, send: 0.06 }); }],
  // shine: 은박 반짝(SS 카드 등) = 높은 종 B6 · E7(디튠 두 겹) + 8~11kHz 노이즈 반짝 꼬리
  shine: [700, (c, o, t) => {
    [N.B6, N.E7, N.B7].forEach((f, i) => bell(c, o, t + i * 0.05, f, { g: 0.08, dec: 0.4, send: 0.9, pan: (i - 1) * 0.3, detune: 12, amps: [1, 0.25, 0.08] }));
    noise(c, o, t + 0.05, 0.6, 'bandpass', 8000, 11000, 0.06, 3, 0.95, 0.1);
  }],
  // shutter: 카메라 셔터(3일차 카메라) = 짧은 노이즈 딸깍 두 번 70ms 간격 + 낮은 기계 툭
  shutter: [220, (c, o, t) => {
    noise(c, o, t, 0.022, 'bandpass', 2600, 2000, 0.34, 1.6, 0.06, 0.001);
    tone(c, o, t + 0.01, 120, 80, 0.03, 0.18, { attack: 0.002, lp: 500, send: 0.02 });
    noise(c, o, t + 0.07, 0.03, 'bandpass', 3200, 2200, 0.28, 1.6, 0.08, 0.001);
  }],
  // stamp: 대표 결재 도장 = 사인 90 → 50Hz 쿵 + 종이 노이즈(로우패스 900)
  stamp: [300, (c, o, t) => {
    tone(c, o, t, 95, 48, 0.12, 0.5, { attack: 0.003, lp: 400, send: 0.15 });
    noise(c, o, t, 0.06, 'lowpass', 1200, 500, 0.24, 0.7, 0.1, 0.002);
    noise(c, o, t + 0.09, 0.08, 'bandpass', 2400, 1500, 0.06, 0.8, 0.08, 0.01);
  }],

  // ── 성장 · 관계 ──
  // statUp: 작은 수치 오름 = 사인 880 → 1320 짧게 + 종 E6
  statUp: [200, (c, o, t) => { tone(c, o, t, 880, 1320, 0.06, 0.1, { attack: 0.003, lp: 4000, send: 0.15 }); bell(c, o, t + 0.05, N.E6, { g: 0.12, dec: 0.12, send: 0.35 }); }],
  statDown: [220, (c, o, t) => { tone(c, o, t, 660, 440, 0.09, 0.16, { attack: 0.006, lp: 1800, send: 0.12 }); }],
  // rankUp: 등급 오름 = 종 G5 C6 E6 G6 빠르게 + 은박 반짝 꼬리
  rankUp: [900, (c, o, t) => {
    [N.G5, N.C6, N.E6, N.G6].forEach((f, i) => bell(c, o, t + i * 0.055, f, { g: 0.24, dec: 0.25 + i * 0.07, send: 0.6, pan: (i - 1.5) * 0.12, detune: 6 }));
    noise(c, o, t + 0.25, 0.45, 'bandpass', 7000, 10000, 0.05, 2.5, 0.9, 0.08);
  }],
  // levelUp: 매니저 기술 단계 = 종 C5 · G5 두 음 뒤에 C6 E6 G6 함께(화음), 따뜻하게 길게
  levelUp: [1000, (c, o, t) => {
    bell(c, o, t, N.C5, { g: 0.26, dec: 0.25, send: 0.5 });
    bell(c, o, t + 0.08, N.G5, { g: 0.26, dec: 0.25, send: 0.5 });
    [N.C6, N.E6, N.G6].forEach((f, i) => bell(c, o, t + 0.18, f, { g: 0.17, dec: 0.7, send: 0.8, pan: (i - 1) * 0.2, detune: 5 }));
    tone(c, o, t + 0.18, N.C4, N.C4, 0.6, 0.06, { attack: 0.15, lp: 900, send: 0.8 });
  }],
  // relUp: 호감도 · 신뢰도 오름 = 종 F5 → A5 느리게, 좌우로 벌림 + 낮은 사인 패드(따뜻함)
  relUp: [800, (c, o, t) => {
    bell(c, o, t, N.F5, { g: 0.22, dec: 0.35, send: 0.65, pan: -0.25, amps: [1, 0.28, 0.08] });
    bell(c, o, t + 0.13, N.A5, { g: 0.24, dec: 0.45, send: 0.7, pan: 0.25, amps: [1, 0.28, 0.08] });
    tone(c, o, t, N.F4, N.F4, 0.55, 0.05, { attack: 0.12, lp: 900, send: 0.7 });
  }],
  // relDown: 경계심 오름 · 관계 내림 = 종 A4 → F4 낮게, 배음 작게(어둡지만 무겁지 않게)
  relDown: [700, (c, o, t) => {
    bell(c, o, t, N.A4, { g: 0.2, dec: 0.3, send: 0.5, amps: [1, 0.18, 0.04] });
    bell(c, o, t + 0.16, N.F4, { g: 0.2, dec: 0.4, send: 0.55, amps: [1, 0.18, 0.04] });
  }],
  // reward: 보상 받음 = 동전 틱 + 종 D6 · A6 반짝
  reward: [600, (c, o, t) => {
    bell(c, o, t, N.A6, { g: 0.14, dec: 0.07, send: 0.25, amps: [1, 0.7, 0.35] });
    bell(c, o, t + 0.07, N.D6, { g: 0.22, dec: 0.3, send: 0.6 });
    bell(c, o, t + 0.13, N.A6, { g: 0.18, dec: 0.4, send: 0.7, detune: 7 });
  }],
  // unlock: 새 기능 열림 = 노이즈 300 → 3000 올라감 + 종 E5 B5 E6 화음
  unlock: [900, (c, o, t) => {
    noise(c, o, t, 0.28, 'bandpass', 300, 3000, 0.14, 1, 0.5, 0.15);
    [N.E5, N.B5, N.E6].forEach((f, i) => bell(c, o, t + 0.25 + i * 0.02, f, { g: 0.2, dec: 0.55, send: 0.8, pan: (i - 1) * 0.2 }));
  }],
  // trophy: 1위 · 시상 = great보다 큼: 패드 스웰 + 종 아르페지오 C5~C7 + 은박 꼬리, 약 1.6초
  trophy: [1700, (c, o, t) => {
    [N.C4, N.G4, N.E5].forEach((f, i) => tone(c, o, t, f, f, 0.9, 0.1 - i * 0.02, { type: i === 0 ? 'sawtooth' : 'sine', attack: 0.35, hold: 0.2, lp: 1200 + i * 300, send: 0.8 }));
    [N.C5, N.E5, N.G5, N.C6, N.E6, N.G6, N.C7].forEach((f, i) => bell(c, o, t + 0.2 + i * 0.06, f, { g: 0.24, dec: 0.4 + i * 0.06, send: 0.75, pan: (i - 3) * 0.12, detune: 6 }));
    noise(c, o, t + 0.6, 0.9, 'bandpass', 7000, 11000, 0.07, 2.5, 0.95, 0.15);
  }],

  // ── 하루 · 사건 ──
  // dayStart: 아침 = 종 E5 G#5 B5 E6 천천히 올라감(업무폰 알람 느낌, 부드럽게)
  dayStart: [900, (c, o, t) => { [N.E5, N.GS5, N.B5, N.E6].forEach((f, i) => bell(c, o, t + i * 0.11, f, { g: 0.22, dec: 0.3 + i * 0.05, send: 0.55, pan: (i - 1.5) * 0.15 })); }],
  // dayEnd: 밤 = 낮은 종 G4 → D4 느리게 + 낮은 패드, 리버브 많이
  dayEnd: [1300, (c, o, t) => {
    bell(c, o, t, N.G4, { g: 0.24, dec: 0.6, send: 0.85, amps: [1, 0.25, 0.06] });
    bell(c, o, t + 0.28, N.D4, { g: 0.24, dec: 0.8, send: 0.9, amps: [1, 0.25, 0.06] });
    tone(c, o, t, N.G3, N.G3, 0.9, 0.05, { attack: 0.3, lp: 700, send: 0.9 });
  }],
  // weekStart: 새 주 = 종 C5 G5 C6 + 짧은 패드
  weekStart: [900, (c, o, t) => {
    [N.C5, N.G5, N.C6].forEach((f, i) => bell(c, o, t + i * 0.09, f, { g: 0.24, dec: 0.35 + i * 0.1, send: 0.6, pan: (i - 1) * 0.15 }));
    tone(c, o, t, N.C4, N.C4, 0.5, 0.05, { attack: 0.15, lp: 900, send: 0.7 });
  }],
  // buzz: 폰 진동 = 네모파 150Hz를 로우패스 300으로, 120ms 켜짐 · 80ms 꺼짐 세 번
  buzz: [700, (c, o, t) => { for (let i = 0; i < 3; i++) tone(c, o, t + i * 0.2, 150, 148, 0.1, 0.22, { type: 'square', attack: 0.01, hold: 0.02, lp: 300, send: 0.02 }); }],
  // ring: 전화벨 = 종 B5 · E6 번갈아 네 번(가볍게), 두 묶음
  ring: [1100, (c, o, t) => { for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) bell(c, o, t + k * 0.5 + i * 0.06, i % 2 ? N.E6 : N.B5, { g: 0.15, dec: 0.08, send: 0.3, amps: [1, 0.3, 0.1] }); }],
  // warn: 주의(체력 낮음 등) = 종 D5 두 번, 로우패스 느낌(배음 작게) — notify보다 어둡게
  warn: [520, (c, o, t) => {
    bell(c, o, t, N.D5, { g: 0.32, dec: 0.18, send: 0.45, amps: [1, 0.2, 0.05] });
    bell(c, o, t + 0.16, N.D5, { g: 0.3, dec: 0.25, send: 0.5, amps: [1, 0.2, 0.05] });
  }],
  // heartbeat: 긴장(평가 전) = 사인 55Hz 쿵-쿵 두 번
  heartbeat: [600, (c, o, t) => {
    tone(c, o, t, 62, 45, 0.11, 0.55, { attack: 0.006, lp: 200, send: 0.1 });
    tone(c, o, t + 0.2, 58, 42, 0.14, 0.42, { attack: 0.006, lp: 200, send: 0.1 });
  }],
  // 멤버 표식: 묶음을 못 받았을 때만. 멤버 테마의 첫 두세 음
  signT01: [700, (c, o, t) => sign(c, o, t, [[659.3, 0], [493.9, 0.12], [392, 0.24]])],
  signT02: [900, (c, o, t) => sign(c, o, t, [[370, 0], [440, 0.15], [587.3, 0.3]])],
  signT03: [900, (c, o, t) => sign(c, o, t, [[370, 0], [554.4, 0.24]])],
  signT20: [700, (c, o, t) => sign(c, o, t, [[587.3, 0], [587.3, 0.11], [740, 0.22]])],
  // applause: 박수 = 대역 노이즈 짧은 짝 소리 40개를 1.4초에 흩뿌림, 가운데가 가장 큼
  applause: [1600, (c, o, t) => {
    for (let i = 0; i < 40; i++) {
      const at = Math.pow(Math.random(), 0.8) * 1.4;
      const g = 0.2 * Math.sin(Math.PI * Math.min(1, at / 1.4)) + 0.05;
      noise(c, o, t + at, 0.03, 'bandpass', rnd(1500, 2600), rnd(1200, 2000), g, 1.2, 0.4, 0.001);
    }
  }],
  // cheer: 환호 = 노이즈 900 → 1400 부풀었다 줄어듦 1.2초 + 가벼운 박수
  cheer: [1500, (c, o, t) => {
    noise(c, o, t, 1.2, 'bandpass', 900, 1400, 0.18, 0.8, 0.6, 0.4);
    noise(c, o, t + 0.1, 1.1, 'bandpass', 2000, 2600, 0.09, 1, 0.6, 0.35);
    for (let i = 0; i < 18; i++) noise(c, o, t + 0.2 + Math.random() * 1, 0.03, 'bandpass', rnd(1600, 2600), 1500, 0.1, 1.2, 0.4, 0.001);
  }],
};


/** 실제로 소리가 난 횟수. 같은 클릭에 소리가 두 번 나지 않게 비교하는 데만 쓴다. */
let played = 0;
let lastPlayAt = -Infinity;
export const playedCount = (): number => played;

/** waitMs 뒤에 재생하되, 부른 때(15ms 전부터)와 그 사이에 다른 소리가 났으면 건너뜀(같은 화면 갱신에서 화면이 직접 낸 소리와 겹치지 않게). */
export function playIfQuiet(name: SfxName, waitMs = 0): void {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
  setTimeout(() => { if (lastPlayAt < t0 - 15) play(name); }, waitMs);
}

/** 소리 하나 재생. 꺼져 있거나 숨은 탭 · 자동화 브라우저 · 오디오 없음이면 조용히 끝. 던지지 않는다. */
export function play(name: SfxName): void {
  try {
    if (typeof document === 'undefined' || document.hidden) return;
    // 화면 검사기(webdriver)에서는 소리를 만들지 않음: 헤드리스에서 오디오 장치 오류 · 타이밍 흔들림을 막고, 검사가 소리에 영향받지 않게 함
    if (typeof navigator !== 'undefined' && navigator.webdriver) return;
    if (!sfxOn() || sfxVol() <= 0) return;
    const r = RECIPE[name];
    if (!r) return;
    if (!gate.pass(name, performance.now(), r[0])) return;
    const c = ensure();
    if (!c || !dry || !wet || c.state === 'closed') return;
    if (!playSample(c, name)) r[1](c, trimmed(c, { dry, wet }, name), c.currentTime + 0.01);
    played++; lastPlayAt = performance.now();
  } catch { /* 소리는 없어도 게임은 그대로 */ }
}

/** 레시피 길이(ms) — 시험 · 미리 듣기용. */
export const sfxLength = (name: SfxName): number => RECIPE[name]?.[0] ?? 0;

// 전역 입력: ① 클릭 — data-sfx="이름"이 먼저, 없으면 sfx-map.ts 규칙(스위치는 켬/끔). 눌린 직후 화면이 직접 낸 소리가 있으면(chat-opt · DayHand 버튼 등) 건너뜀.
// ② 눌러도 안 되는 버튼(disabled)을 누르면 locked. ③ 글 입력 칸에서 키를 치면 keytap(같은 소리 80ms 제한이 알아서 솎음).
if (typeof document !== 'undefined') {
  const named = (v: string | null): SfxName | null => (v && (SFX_NAMES as readonly string[]).includes(v) ? (v as SfxName) : null);
  document.addEventListener('click', (e) => {
    try {
      const t = e.target as Element | null;
      if (!t || typeof t.closest !== 'function') return;
      if (t.closest('[data-sfx-skip]')) return; // 비주얼노벨 답: 불이 켜진 뒤 다시 누르는 몫(소리는 처음 누를 때 남)
      const before = played;
      const sw = !!t.closest(TOGGLE_SEL);
      setTimeout(() => {
        try {
          if (played !== before) return; // 화면이 이미 소리를 냄
          const d = t.closest('[data-sfx]');
          const n = (d && named(d.getAttribute('data-sfx'))) || (sw ? toggleSfx(t) : null) || sfxForClick(t);
          if (n) play(n);
        } catch { /* 무시 */ }
      }, sw ? 30 : 0); // 스위치는 화면이 새 상태를 그린 뒤에 읽음
    } catch { /* 무시 */ }
  }, { capture: true, passive: true });
  document.addEventListener('pointerdown', (e) => {
    try {
      const t = e.target as Element | null;
      const el = t?.closest?.('button:disabled, input:disabled, textarea:disabled');
      if (el && !el.closest(LOCKED_QUIET_SEL)) play('locked');
    } catch { /* 무시 */ }
  }, { capture: true, passive: true });
  document.addEventListener('keydown', (e) => {
    try {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as Element | null;
      if (!t?.matches?.(TYPING_SEL) || (t as HTMLInputElement).readOnly || (t as HTMLInputElement).disabled) return;
      if (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Process') play('keytap'); // Process = 한글 조합 중
    } catch { /* 무시 */ }
  }, { capture: true, passive: true });
}

/** 개발용: 소리 하나를 오프라인으로 그려 AudioBuffer로(미리 듣기 파일 만들기). 실제 재생 길과 같은 압축 · 리버브 · 마스터. */
export async function renderSfx(name: SfxName, sampleRate = 44100, vol = 0.6): Promise<AudioBuffer | null> {
  const r = RECIPE[name];
  if (!r || typeof OfflineAudioContext === 'undefined') return null;
  const c = new OfflineAudioContext(2, Math.ceil(sampleRate * (r[0] / 1000 + 1.1)), sampleRate);
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -24; comp.knee.value = 18; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.18;
  const m = c.createGain(); m.gain.value = masterGain(vol) * 4; // 파일로 들을 때는 조금 크게(약 -6 dBFS)
  comp.connect(m); m.connect(c.destination);
  const d = c.createGain(); d.connect(comp);
  const len = Math.floor(sampleRate * 1.0);
  const ir = c.createBuffer(2, len, sampleRate);
  for (let ch = 0; ch < 2; ch++) { const a = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < len; i++) { lp += (Math.random() * 2 - 1 - lp) * 0.35; a[i] = lp * Math.pow(1 - i / len, 2.6) * 1.6; } }
  const conv = c.createConvolver(); conv.buffer = ir;
  const w = c.createGain(); w.gain.value = 0.22; w.connect(conv); conv.connect(comp);
  const keep = noiseBuf;
  noiseBuf = c.createBuffer(1, sampleRate, sampleRate);
  const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  r[1](c as unknown as AudioContext, trimmed(c, { dry: d, wet: w }, name), 0.02);
  const out = await c.startRendering();
  noiseBuf = keep;
  return out;
}
