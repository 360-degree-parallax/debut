// 사운드 기획 3~8(2026-12-24): 관객 · 발표 긴장 · 장면 안 음악 변화 · 멤버 표식 · 졸업곡의 순수 판정과 파일.
import { describe, expect, it } from 'vitest';
import cfg from '../data/bgm.json';
import { tintedTrack } from '../src/ui/bgm';
import { birthdayMusic, secondHands } from '../src/ui/birthday-sound';
import type { Arrivals } from '../src/ui/channel-alerts';
import type { GameState } from '../src/core/model';
import { CROWD_DB, CROWD_NAMES, concertCrowd, showCrowd } from '../src/ui/crowd-map';
import { senderOf, signGate, signOf } from '../src/ui/member-sign';
import { CALM_LINES, TINT0, nextTint, type TintState } from '../src/ui/scene-tint';
import { SFX_NAMES } from '../src/ui/sfx';
import { sfxForChange, type SfxSnap } from '../src/ui/sfx-watch';
import { heartTimes } from '../src/ui/tension';

const files = Object.keys(import.meta.glob('../public/audio/**/*.{ogg,mp3}')).map((f) => f.replace('../public/', ''));
const pair = (base: string) => ['ogg', 'mp3'].every((e) => files.includes(`${base}.${e}`));

describe('관객 소리', () => {
  it('이름마다 ogg · mp3가 있고 남는 파일이 없음', () => {
    for (const n of CROWD_NAMES) expect(pair(`audio/crowd/c-${n}`), n).toBe(true);
    expect(files.filter((f) => f.startsWith('audio/crowd/'))).toHaveLength(CROWD_NAMES.length * 2);
  });
  it('공연장이 클수록 큰 객석, 자리가 비면 작아짐', () => {
    expect([1, 2, 3, 4, 5].map((t) => concertCrowd(t, 'high'))).toEqual(['small', 'mid', 'mid', 'big', 'big']);
    expect([1, 3, 5].map((t) => concertCrowd(t, 'mid'))).toEqual(['small', 'small', 'mid']);
    expect([1, 5].map((t) => concertCrowd(t, 'low'))).toEqual(['few', 'small']);
    expect([0, 14999, 15000].map(showCrowd)).toEqual(['small', 'small', 'mid']);
    expect(CROWD_DB.win).toBe(Math.max(...Object.values(CROWD_DB)));
  });
});

describe('발표 직전의 긴장', () => {
  it('심장 소리는 시간 안에서 점점 빨라짐', () => {
    const t = heartTimes(2800);
    expect(t.length).toBeGreaterThanOrEqual(3);
    expect(t.at(-1)!).toBeLessThan(2800);
    for (let i = 2; i < t.length; i++) expect(t[i]! - t[i - 1]!).toBeLessThanOrEqual(t[i - 1]! - t[i - 2]!);
  });
});

describe('장면 안에서 변하는 음악', () => {
  const walk = (...xs: Parameters<typeof nextTint>[1][]): TintState => xs.reduce((s: TintState, x) => nextTint(s, x), TINT0);
  it('아픈 말이 이어지면 피아노만, 한 줄로는 안 바뀜', () => {
    expect(walk({ mood: 'upset' }).tint).toBeNull();
    expect(walk({ mood: 'upset' }, { mood: 'down' }).tint).toBe('thin');
    expect(walk({ mood: 'cry' }).tint).toBe('thin');
    expect(walk({ mood: 'smile' }, { mood: 'laugh' }).tint).toBeNull();
  });
  it('풀리면 현악을 더하고, 평범한 말이 이어지면 원래대로', () => {
    expect(walk({ mood: 'cry' }, { mood: 'smile' }).tint).toBe('thin');
    expect(walk({ mood: 'cry' }, { mood: 'smile' }, { mood: 'relief' }).tint).toBe('warm');
    expect(walk({ rel: 'down' }).tint).toBe('thin');
    expect(walk({ rel: 'down' }, { rel: 'up' }).tint).toBe('warm');
    expect(walk({ rel: 'up' }).tint).toBeNull();
    expect(walk({ mood: 'cry' }, ...Array.from({ length: CALM_LINES }, () => ({}))).tint).toBeNull();
  });
  it('멤버 테마 네 곡에 두 편곡이 있고, 없는 곡 · 못 여는 파일은 원래 곡', () => {
    const songs = Object.values(cfg.memberThemes).map((s) => cfg.map[s as keyof typeof cfg.map][0]!);
    for (const n of songs) for (const t of ['thin', 'warm']) expect(pair(`audio/mood/${n}-${t}`), n).toBe(true);
    const has = new Set(['theme-doha-thin']);
    expect(tintedTrack('theme-doha', 'thin', has, new Set())).toBe('theme-doha-thin');
    expect(tintedTrack('theme-doha', 'warm', has, new Set())).toBe('theme-doha');
    expect(tintedTrack('theme-doha', null, has, new Set())).toBe('theme-doha');
    expect(tintedTrack('theme-doha', 'thin', has, new Set(['theme-doha-thin']))).toBe('theme-doha');
  });
});

describe('멤버 소리 표식', () => {
  const none: Arrivals = { receive: [], pulseAlert: [], postAlert: [] };
  const s = { inbox: [{ id: 'a', from: 'T01', channel: 'dm' }, { id: 'b', from: 'T02', channel: 'dm' }, { id: 'g', from: 'T03', channel: 'group' }], chat: { threads: [{ id: 'c', room: 'T20' }, { id: 'd', room: 'group' }] } } as unknown as GameState;
  const got = (...receive: string[]) => senderOf(none, { ...none, receive }, s);
  it('개인 톡 한 사람일 때만', () => {
    expect(got('msg:a')).toBe('T01');
    expect(got('chat:c')).toBe('T20');
    expect(got('msg:a', 'msg:b')).toBeUndefined();
    expect(got('msg:g')).toBeUndefined();
    expect(got('chat:d')).toBeUndefined();
    expect(got()).toBeUndefined();
  });
  it('네 멤버 모두 소리가 있고 같은 멤버는 20초에 한 번', () => {
    for (const id of Object.keys(cfg.memberThemes)) expect(SFX_NAMES).toContain(signOf(id));
    const g = signGate();
    expect([g('T01', 0), g('T01', 19999), g('T02', 19999), g('T01', 20000)]).toEqual([true, false, true, true]);
  });
});

describe('마감 임박', () => {
  const snap = (due: number): SfxSnap => ({ day: 3, phase: 'running', weekday: 1, tier: 0, debuted: false, balance: 0, reportDay: -1, goals: 0, levels: 0, linkOpen: true, mailOpen: true, ringing: false, alerts: { receive: [], pulseAlert: [], postAlert: [] }, due, members: {}, rel: {} });
  it('기한이 한 시간 안으로 들어올 때 한 번', () => {
    expect(sfxForChange(snap(90), snap(60))).toBe('tick');
    expect(sfxForChange(snap(60), snap(30))).toBeNull();
    expect(sfxForChange(snap(Infinity), snap(40))).toBeNull(); // 막 생긴 사건은 알림이 따로 남
    expect(sfxForChange(snap(30), snap(Infinity))).toBeNull();
  });
});

describe('생일 「열두 시 정각」의 소리', () => {
  it('네 멤버 모두 생일곡과 두 편곡이 있고 길이가 같음', () => {
    for (const [id, theme] of Object.entries(cfg.memberThemes)) {
      const n = cfg.map[`birthday-${id}` as 'birthday-T01'][0]!;
      expect(n).toBe(cfg.map[theme as 'member-T01'][0]!.replace('theme-', 'birthday-'));
      for (const f of [`audio/${n}`, `audio/mood/${n}-thin`, `audio/mood/${n}-warm`]) expect(pair(f), f).toBe(true);
      expect(cfg.loops[n as 'birthday-doha'].ogg.samples).toBe(3400019);
    }
  });
  it('카운트다운은 밤 곡, 자정 · 낮 · 저녁은 같은 곡의 다른 편곡', () => {
    expect(birthdayMusic('count', 'T03')).toEqual({ cue: 'night', tint: null });
    expect((['midnight', 'noon', 'evening'] as const).map((x) => birthdayMusic(x, 'T03'))).toEqual([
      { cue: 'birthday-T03', tint: 'thin' }, { cue: 'birthday-T03', tint: null }, { cue: 'birthday-T03', tint: 'warm' }]);
    expect(birthdayMusic('noon', 'T99').cue).toBe('title');
  });
  it('초침은 00:00 앞에서 1초마다 다섯 번', () => {
    expect(secondHands(7000)).toEqual([2000, 3000, 4000, 5000, 6000]);
    expect(secondHands(2500)).toEqual([500, 1500]);
  });
});
