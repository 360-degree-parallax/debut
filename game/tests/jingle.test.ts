// 징글 · 환경음 고르기(순수): 순간 → 징글, 상황 · 곡 → 환경음, 간격 문, 크기. 화면에 보이는 값만 읽는다.
import { describe, expect, it, vi } from 'vitest';
import { newStoryGame } from '../src/game';
import ambCfg from '../data/ambience.json';
import bgmCfg from '../data/bgm.json';
import { ambienceActive, ambienceFor, ambiencePref, setAmbienceOn } from '../src/ui/ambience';
import { JINGLE_COVERS, JINGLE_NAMES, createJingleGate, evalJingle, jingleFor, jingleLevel } from '../src/ui/jingle-map';
import { momentSnapOf, type MomentSnap } from '../src/ui/moment-watch';
import { RULES } from '../src/core/config';

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const base = (): MomentSnap => momentSnapOf(newStoryGame(7));
const AMB = new Set(['a-rain', 'a-practice-room', 'a-cafe', 'a-street', 'a-office', 'a-night-insects', 'a-rooftop-wind', 'a-dorm-night']);

describe('징글 고르기(순간 → 징글)', () => {
  it('첫 모습 · 날이 거꾸로 간 것(불러오기)은 징글 없음', () => {
    const a = base();
    expect(jingleFor(null, a)).toBeNull();
    const b = clone(a); b.base.day = a.base.day + 3; b.base.debuted = true;
    expect(jingleFor(b, a)).toBeNull();
  });
  it('변화가 없으면 없음', () => {
    const a = base();
    expect(jingleFor(a, clone(a))).toBeNull();
  });
  it('데뷔 → 팡파르, 첫 1위 → 1위, 탈퇴 → 징글 없음', () => {
    const a = base();
    const d = clone(a); d.base.debuted = true;
    expect(jingleFor(a, d)).toBe('debut-fanfare');
    const w = clone(a); w.wins = 1;
    expect(jingleFor(a, w)).toBe('first-place');
    const w2 = clone(w); w2.wins = 2;
    expect(jingleFor(w, w2)).toBeNull(); // 첫 1위만
    const x = clone(a); x.exits = a.exits + 1;
    expect(jingleFor(a, x)).toBeNull();
  });
  it('승급 · 제안 확정 → 계약, 월말 장부 → 챕터, 컴백 시작 → 컴백', () => {
    const a = base(); a.base.tier = 0;
    const t = clone(a); t.base.tier = 1;
    expect(jingleFor(a, t)).toBe('contract');
    const r = clone(a); r.base.reportDay = 30;
    expect(jingleFor(a, r)).toBe('chapter');
    const bk = clone(a); bk.booked = a.booked + 1;
    expect(jingleFor(a, bk)).toBe('contract');
    const c = clone(a); c.comeback = 40;
    expect(jingleFor(a, c)).toBe('comeback');
    expect(jingleFor(c, clone(c))).toBeNull(); // 이미 활동 중이면 다시 안 남
  });
  it('결과 카드는 보이는 등급으로만: 성공 · 대성공 = 작은 성공, 실패 · 큰 실패 = 부드러운 실패', () => {
    const a = base();
    for (const [g, j] of [['success', 'small-win'], ['great', 'small-win'], ['fail', 'soft-fail'], ['botch', 'soft-fail']] as const) {
      const b = clone(a); b.resultId = 'r1'; b.grade = g;
      expect(jingleFor(a, b)).toBe(j);
    }
    const none = clone(a); none.resultId = 'r1'; none.grade = null;
    expect(jingleFor(a, none)).toBeNull();
  });
  it('새 날 · 새 주 · 밤 → 하루 징글, 새 소식 → 소식', () => {
    const a = base();
    const d = clone(a); d.base.day = a.base.day + 1; d.base.weekday = (a.base.weekday + 1) % 7 || 1;
    expect(jingleFor(a, d)).toBe('day-start');
    const w = clone(a); w.base.day = a.base.day + 1; w.base.weekday = 0;
    expect(jingleFor(a, w)).toBe('week-start');
    const n = clone(a); n.base.phase = 'night'; a.base.phase = 'running';
    expect(jingleFor(a, n)).toBe('day-end');
    const m = clone(a); m.news = a.news + 1;
    expect(jingleFor(a, m)).toBe('news');
    m.base.alerts.pulseAlert.push('msg:scoop');
    expect(jingleFor(a, m)).toBeNull();
  });
  it('높은 것이 먼저: 데뷔 카드는 새 날 · 결과 · 소식보다 앞', () => {
    const a = base();
    const b = clone(a); b.base.debuted = true; b.base.day = a.base.day + 1; b.resultId = 'r9'; b.grade = 'fail'; b.news = a.news + 2;
    expect(jingleFor(a, b)).toBe('debut-fanfare');
  });
  it('평가 장면: 통과 → 결과 발표, 미달 → 부드러운 실패', () => {
    expect(evalJingle(true)).toBe('eval-reveal');
    expect(evalJingle(false)).toBe('soft-fail');
  });
  it('징글 14개, 효과음을 양보하는 몫은 하루 · 승급 · 데뷔 소리', () => {
    expect(JINGLE_NAMES).toHaveLength(14);
    expect(new Set(JINGLE_NAMES).size).toBe(14);
    for (const n of ['trophy', 'rankUp', 'dayStart', 'weekStart', 'dayEnd'] as const) expect(JINGLE_COVERS.has(n)).toBe(true);
    expect(JINGLE_COVERS.has('ring')).toBe(false);
  });
  it('스냅샷에 숨김 값이 없음', () => {
    const keys = JSON.stringify(Object.keys(base()).concat(Object.keys(base().base)));
    for (const k of ['temper', 'speech', 'potential', 'combi', 'crack', 'loyal', 'trust', 'success']) expect(keys).not.toMatch(new RegExp(k, 'i'));
  });
});

describe('징글 간격 · 크기', () => {
  it('작은 징글은 앞 징글 뒤 gap 안에 안 나오고, 큰 징글은 800ms만 비우면 나옴', () => {
    const g = createJingleGate(4000, 30000);
    expect(g.pass('day-start', 0)).toBe(true);
    expect(g.pass('day-end', 1000)).toBe(false);
    expect(g.pass('debut-fanfare', 1000)).toBe(true);
    expect(g.pass('chapter', 1500)).toBe(false);
    expect(g.pass('chapter', 1900)).toBe(true);
  });
  it('작은 성공 같은 이름은 softGap 안에 다시 안 나옴', () => {
    const g = createJingleGate(4000, 30000);
    expect(g.pass('small-win', 0)).toBe(true);
    expect(g.pass('small-win', 10000)).toBe(false);
    expect(g.pass('soft-fail', 10000)).toBe(true); // 다른 이름은 별개
    expect(g.pass('small-win', 31000)).toBe(true);
  });
  it('크기는 효과음 크기를 따라가고 0~1로 잘림', () => {
    const S = RULES.sound;
    expect(jingleLevel(S.jingleGain, 0.6)).toBeCloseTo(S.jingleGain);
    expect(jingleLevel(S.jingleGain, 0)).toBe(0);
    expect(jingleLevel(S.jingleGain, 1)).toBeGreaterThan(S.jingleGain);
    expect(jingleLevel(1, 1)).toBe(1);
  });
  it('rules.sound는 가안, 징글 동안 배경음 약 -8 dB', () => {
    expect(RULES.sound.jingleDuckDb).toBe(-8);
    expect(Math.pow(10, RULES.sound.jingleDuckDb / 20)).toBeCloseTo(0.398, 2);
  });
});

it('환경음은 명시적 켜기만 복원하고 저장소를 읽지 못해도 조용히 시작한다', () => {
  const data = new Map<string, string>();
  try {
    vi.stubGlobal('localStorage', { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => data.set(k, v) });
    expect(ambiencePref()).toBe(false);
    data.set('debut-ambience', 'unknown');
    expect(ambiencePref()).toBe(false);
    setAmbienceOn(true);
    expect(ambiencePref()).toBe(true);
    setAmbienceOn(false);
    expect(ambiencePref()).toBe(false);
    vi.stubGlobal('localStorage', { getItem() { throw Error('blocked'); } });
    expect(ambiencePref()).toBe(false);
  } finally { vi.unstubAllGlobals(); }
});

describe('환경음 고르기(상황 · 곡 → 환경음)', () => {
  it('상황별 기본 배정', () => {
    expect(ambienceFor('practice', 'practice', 0, AMB)).toBe('a-practice-room');
    expect(ambienceFor('field', 'field', 0, AMB)).toBe('a-street');
    expect(ambienceFor('meeting', 'meeting', 0, AMB)).toBe('a-office');
    expect(ambienceFor('report', 'report', 0, AMB)).toBe('a-office');
    expect(ambienceFor('night', 'night', 0, AMB)).toBe('a-dorm-night');
  });
  it('밤은 날마다 돌려 씀, 환경음이 없는 상황은 null', () => {
    expect(ambienceFor('night', 'night', 1, AMB)).toBe('a-night-insects');
    expect(ambienceFor('night', 'night', 2, AMB)).toBe('a-dorm-night');
    for (const s of ['title', 'home', 'rest', 'call', 'tense', 'evaluation', 'stage']) expect(ambienceFor(s, s, 0, AMB)).toBeNull();
  });
  it('고른 곡이 상황보다 먼저: 비 오는 숙소 → 비, 카페 → 카페, 옥상 → 바람', () => {
    expect(ambienceFor('night', 'rainy-dorm', 0, AMB)).toBe('a-rain');
    expect(ambienceFor('field', 'cafe-jazz', 0, AMB)).toBe('a-cafe');
    expect(ambienceFor('night', 'rooftop-sunset', 0, AMB)).toBe('a-rooftop-wind');
  });
  it('파일이 없으면 상황 후보로, 그것도 없으면 null', () => {
    expect(ambienceFor('night', 'rainy-dorm', 0, new Set(['a-dorm-night']))).toBe('a-dorm-night');
    expect(ambienceFor('night', 'rainy-dorm', 0, new Set())).toBeNull();
  });
  it('데이터: 쓰는 환경음 이름이 8곡 안, 곡 이름은 배경음 목록에 있음', () => {
    const used = [...Object.values(ambCfg.bySituation).flat(), ...Object.values(ambCfg.byTrack)];
    for (const n of used) expect(AMB.has(n)).toBe(true);
    const tracks = new Set(Object.values(bgmCfg.map).flat());
    for (const t of Object.keys(ambCfg.byTrack)) expect(tracks.has(t)).toBe(true);
  });
  it('끔 · 데이터 절약이면 꺼짐', () => {
    expect(ambienceActive(true, false)).toBe(true);
    expect(ambienceActive(false, false)).toBe(false);
    expect(ambienceActive(true, true)).toBe(false);
  });
});

describe('오디오 파일', () => {
  it('징글 14개 · 환경음 8개 · 멤버 테마 4곡이 ogg와 mp3 둘 다 있음', async () => {
    const spec = 'node:fs';
    const { existsSync } = (await import(/* @vite-ignore */ spec)) as { existsSync: (u: URL) => boolean };
    const pub = (f: string) => existsSync(new URL(`../public/${f}`, import.meta.url));
    for (const n of JINGLE_NAMES) for (const e of ['ogg', 'mp3']) expect(pub(`audio/jingle/j-${n}.${e}`), `${n}.${e}`).toBe(true);
    for (const n of AMB) for (const e of ['ogg', 'mp3']) expect(pub(`audio/ambience/${n}.${e}`), `${n}.${e}`).toBe(true);
    for (const n of ['theme-seungjae', 'theme-taegeon', 'theme-doha', 'theme-junhee']) for (const e of ['ogg', 'mp3']) expect(pub(`audio/${n}.${e}`), `${n}.${e}`).toBe(true);
  });
});
