import { newStoryGame } from '../src/game';
import { sceneCue } from '../src/ui/scene-music';
import cfg from '../data/bgm.json';
// 배경음 순수 부분: 상황 → 곡, 없는 곡 대체, 형식 고르기, 크기 보정.
import { describe, expect, it } from 'vitest';
import { introCue, isMusicFile, tintedTrack, leadMember, memberSituation, clamp01, formatOrder, indexTracks, situationOf, trackFor } from '../src/ui/bgm';

const UI = import.meta.glob(['../src/ui/**/*.tsx'], { eager: true, query: '?raw', import: 'default' }) as Record<string, string>;

describe('bgm', () => {
  it('모든 상황에 서로 다른 전용 곡, 빠지면 일상 또는 타이틀', () => {
    const names = (Object.keys(cfg.map) as Array<keyof typeof cfg.map>).filter((n) => !/^(member|birthday)-/.test(n)); // 멤버 테마는 아래, 생일곡은 scene-sound.test.ts에서 따로
    expect(names).toHaveLength(13);
    for (const name of names) {
      expect(trackFor(name, new Set(names))).toBe(name);
      expect(trackFor(name, new Set(['home']))).toBe('home');
      expect(trackFor(name, new Set(['title']))).toBe('title');
    }
  });
  it('실행 중인 업무별로 전환하고 밤에는 야간 곡', () => {
    const s = newStoryGame(42);
    s.opening = undefined;
    s.phase = 'running';
    for (const [task, song] of Object.entries({ train_team4: 'practice', care_leave: 'rest', field_shoot: 'field', co_report: 'report', song_rehearsal: 'stage' })) {
      s.running = { order: { task, uid: 'test', approach: 'order', members: [] }, startedAt: 0, endsAt: 60 };
      expect(situationOf(s, false)).toBe(song);
    }
    s.running = null;
    s.phase = 'night';
    expect(situationOf(s, false)).toBe('night');
  });
  it('21곡(멤버 테마 4곡 · 생일곡 4곡 · 졸업곡 포함) 모두 어느 상황엔 나오고 반복 정보가 있음', () => {
    const all = new Set(Object.values(cfg.map).flat());
    expect(all.size).toBe(21);
    expect(new Set(Object.keys(cfg.loops))).toEqual(all);
  });
  it('후보 곡이 여럿이면 날마다 돌려 씀(0일 = 맨 앞 곡), 없는 후보는 건너뜀', () => {
    // 지금 설정은 상황마다 한 곡이라 후보가 여럿인 예시 목록으로 확인
    const field = ['field', 'field-b', 'field-c'];
    const map = { ...cfg.map, field };
    const have = new Set([...Object.values(cfg.map).flat(), ...field]);
    expect(trackFor('field', have, map, cfg.fallback, 0)).toBe('field');
    expect(field.map((_, d) => trackFor('field', have, map, cfg.fallback, d))).toEqual(field);
    expect(trackFor('field', have, map, cfg.fallback, field.length)).toBe('field');
    expect(trackFor('field', new Set(['field', 'field-c']), map, cfg.fallback, 1)).toBe('field-c');
    expect(trackFor('home', have, map, cfg.fallback, -3)).toBe('home');
  });
  it('곡이 하나도 없으면 null(조용히)', () => {
    expect(trackFor('home', new Set())).toBeNull();
  });
  it('파일 목록을 곡 이름별로 묶음', () => {
    const m = indexTracks(['audio/a.ogg', 'audio/a.mp3', 'audio/bgm/b.MP3', 'audio/x.txt']);
    expect(m.get('a')).toEqual({ ogg: 'audio/a.ogg', mp3: 'audio/a.mp3' });
    expect(m.get('b')).toEqual({ mp3: 'audio/bgm/b.MP3' });
    expect(m.size).toBe(2);
  });
  it('형식: ogg 재생 가능이면 ogg 먼저, 아니면 mp3만', () => {
    const t = { ogg: 'a.ogg', mp3: 'a.mp3' };
    expect(formatOrder(t, true).map((x) => x.fmt)).toEqual(['ogg', 'mp3']);
    expect(formatOrder(t, false).map((x) => x.fmt)).toEqual(['mp3']);
    expect(formatOrder({ ogg: 'a.ogg' }, false)).toEqual([]);
  });
  it('크기는 0~1, 이상한 값은 기본 0.25', () => {
    expect(clamp01(2)).toBe(1);
    expect(clamp01(-1)).toBe(0);
    expect(clamp01(NaN)).toBe(0.25);
  });
});

describe('멤버 테마 상황', () => {
  it('멤버 id → 테마 상황(테마 없는 멤버는 undefined)', () => {
    expect(memberSituation('T01')).toBe('member-T01');
    expect(memberSituation('T02')).toBe('member-T02');
    expect(memberSituation('T03')).toBe('member-T03');
    expect(memberSituation('T20')).toBe('member-T20');
    expect(memberSituation('T04')).toBeUndefined();
    expect(memberSituation('')).toBeUndefined();
    expect(memberSituation(null)).toBeUndefined();
    expect(memberSituation('T01', { T01: 'nowhere' })).toBeUndefined(); // 없는 상황 이름은 무시
  });
  it('테마 상황은 그 멤버 곡 하나, 곡이 없으면 일상 곡', () => {
    const have = new Set(Object.values(cfg.map).flat());
    expect(trackFor('member-T01', have)).toBe('theme-seungjae');
    expect(trackFor('member-T20', have)).toBe('theme-junhee');
    expect(trackFor('member-T03', new Set(['home']))).toBe('home');
  });
  it('장면에 멤버가 한 명일 때만 주인공', () => {
    expect(leadMember(['T01'])).toBe('T01');
    expect(leadMember(['T01', 'T01'])).toBe('T01');
    expect(leadMember(['T01', 'T02'])).toBeUndefined();
    expect(leadMember([])).toBeUndefined();
  });
  it('배경음 목록에서 하위 폴더는 빠짐', () => {
    expect(isMusicFile('audio/theme-doha.ogg')).toBe(true);
    expect(isMusicFile('audio/jingle/j-news.ogg')).toBe(false);
    expect(isMusicFile('audio/archive/test.mp3')).toBe(false);
  });
});

describe('전체 화면 장면의 배경음(자리표)', () => {
  it('표의 곡은 모두 있는 상황', () => {
    for (const [key, sit] of Object.entries(cfg.scenes)) expect(Object.keys(cfg.map), key).toContain(sit);
  });
  it('무대 화면은 무대 곡, 발표 직전은 끝나지 않는 평가 곡, 탈퇴는 밤 곡', () => {
    for (const k of ['show-live', 'rank-encore', 'concert-song', 'masked-record'] as const) expect(sceneCue(k)).toBe('stage');
    for (const k of ['grad-stage', 'grad-photo'] as const) expect(sceneCue(k)).toBe('graduation'); // 졸업 무대와 사진은 전용곡 하나로 이어짐
    for (const k of ['show-backstage', 'rank-draw', 'concert-call'] as const) expect(sceneCue(k)).toBe('evaluation');
    for (const k of ['exit-talk', 'exit-leave'] as const) expect(sceneCue(k)).toBe('night');
  });
  it('표의 장면은 모두 화면에서 쓰임', () => {
    const src = Object.values(UI).join('\n');
    const built = /^(show-|concert-(high|mid|low|cancelled)$)/; // `show-${step}` · `concert-${결과}`로 만들어 씀
    for (const k of Object.keys(cfg.scenes)) if (!built.test(k)) expect(src, k).toMatch(new RegExp(`['"]${k}['"]`));
  });
});

describe('DAY 1 프롤로그 BGM', () => {
  it('출근 → 면담 → 첫 만남 → 작명, 이름 입력 전후에는 같은 곡', () => {
    const steps = ['pro-a', 'pro-b', 'door', 'call', 'call-b', 'meet', 'name', 'named', 'greet', 'rehearsal', 'night', 'leave', 'dm', 'group'];
    expect(steps.map(id => introCue('d1.' + id))).toEqual([
      'title', 'home', 'rest', 'rest', 'rest', 'rest', 'meeting', 'meeting', 'meeting', 'practice', 'practice', 'report', 'night', 'night',
    ]);
  });
  it('건너뛰기와 이후 장면은 기존 상황별 음악을 따른다', () => {
    for (const id of ['d1.blank', 'd2.door', 'd7.exit']) {
      expect(introCue(id)).toBeUndefined();
    }
  });
});
