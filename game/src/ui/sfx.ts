// 효과음(순수 브라우저 모듈, 엔진 밖): 파일 없이 Web Audio로 그 자리에서 합성한다. 화면 연출 전용 — 게임 상태 · 규칙과 무관.
// 느낌: 업무폰 OS + 은박 수집 카드. 부드럽고 짧게(대부분 300ms 미만), 날카롭지 않게.
// 공통 재료: ① 종(bell) = 비정수배음 1 · 2.76 · 5.4 의 사인 합(금속 은빛) + 약한 디튠 + 빠른 어택(3ms) 지수 감쇠, 높은 배음일수록 빨리 사라짐
//   ② 노이즈 = 미리 만든 1초 백색 소음을 로우패스/밴드패스로 깎음 ③ 짧은 스테레오 리버브(감쇠 노이즈 임펄스 1.0초, 한 번만 생성) 약하게 섞음
//   ④ 마스터: DynamicsCompressor → 마스터 게인(약 -18 dBFS × 볼륨). 소리는 모두 이 길로만 나감.
// 소리별 레시피:
//   tap     = 종 E6 하나, 배음 약하게, 40ms 감쇠 + 아주 작은 볼륨(부드러운 눌림 틱)
//   select  = 대역 통과 노이즈 60ms(종이 튕김, 2.4k→1.2k 쓸어내림) + 나무 클릭(사인 220Hz→110Hz 25ms)
//   send    = 하이패스 노이즈를 밴드패스 800→3200Hz로 쓸어 올림 180ms(공기 같은 위쪽 스윕) + 아주 약한 종 A5
//   receive = 은 종 두 음 E5 → G#5(장3도 위), 90ms 간격, 각 220ms 감쇠
//   notify  = 종 두 번 B4 · B4(조금 낮고 존재감 큼, 배음 더 큼) 110ms 간격 + 짧은 리버브 꼬리
//   success = 종 상승 3화음 C5 → E5 → G5(60ms 간격), 마지막 음이 길게 울림
//   great   = 종 C5 E5 G5 C6 E6 빠른 아르페지오 + 고음 배음(디튠 두 겹으로 반짝임) + 대역 노이즈 반짝 꼬리, 약 900ms
//   fail    = 낮은 사인 두 음 G3 → D3(하강) 느린 어택 · 로우패스, 벌주지 않게 작고 둥글게
//   coin    = 금속 틱 2번(종 비율 1 · 2.76 · 5.4, 짧은 감쇠 70ms, A6 · E7), 90ms 간격
//   page    = 로우패스 노이즈를 600→2500Hz 부드러운 쓸림 220ms(종이 미끄러짐) + 끝에 작은 톡
//   moment  = 사인 + 약한 톱니 코드 패드(C3 G3 E4 B4, 1.5초 스웰 후 감쇠, 로우패스) + 위에 종 E6 · C7 (900ms 지점)
// 제한: 같은 소리는 80ms에 한 번, 동시에 6개까지. 설정은 localStorage(debut-sfx, debut-sfx-vol). 어떤 호출도 던지지 않는다.

export type SfxName = 'tap' | 'select' | 'send' | 'receive' | 'notify' | 'success' | 'great' | 'fail' | 'coin' | 'page' | 'moment';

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
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
    return ctx;
  } catch { dead = true; return null; }
}

// 첫 사용자 동작에서 컨텍스트를 만들어 두고(자동 재생 규칙), 이후 타이머로 나는 소리도 나게 함
if (typeof window !== 'undefined') {
  const unlock = () => { ensure(); };
  for (const ev of ['pointerdown', 'keydown', 'touchend'] as const) window.addEventListener(ev, unlock, { once: true, passive: true } as AddEventListenerOptions);
}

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

const N = { G3: 196, D3: 146.83, C3: 130.81, E4: 329.63, B4: 493.88, A5: 880, C5: 523.25, E5: 659.25, G5: 783.99, GS5: 830.61, C6: 1046.5, E6: 1318.5, A6: 1760, C7: 2093, E7: 2637 };

/** 소리별 [길이(ms) 대략, 재생 함수] */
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
  receive: [380, (c, o, t) => {
    bell(c, o, t, N.E5, { g: 0.34, dec: 0.22, pan: -0.15 });
    bell(c, o, t + 0.09, N.GS5, { g: 0.32, dec: 0.26, pan: 0.15 });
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
};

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
    r[1](c, { dry, wet }, c.currentTime + 0.01);
  } catch { /* 소리는 없어도 게임은 그대로 */ }
}
