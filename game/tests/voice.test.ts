// 감정 보이스(DEC-233): 화면에 있는 말만 소리로, 감탄사는 드물게, 파일은 빠짐없이.
import { describe, expect, it } from 'vitest';
import { RULES } from '../src/core/config';
import { lineMood } from '../src/ui/vn-expression';
import { VOICE, createVoiceGate, voiceFor, voiceKeys } from '../src/ui/voice-map';
import { speakLine, stopVoice, voiceOn, voiceVol, warmLine } from '../src/ui/voice';

const spec = 'node:fs'; // tsconfig에 node 형식이 없어 이름을 변수로
const { existsSync, readFileSync, statSync } = await import(spec) as { existsSync(f: string): boolean; readFileSync(f: string, e: string): string; statSync(f: string): { size: number } };
const of = (who: string, text: string, mood?: string) => voiceFor(who, text, mood)?.key ?? null;

describe('감정 보이스 고르기', () => {
  it('첫마디가 같으면 그 말을 냄', () => {
    expect(of('T20', '괜찮아요. 저 먼저 갈게요.')).toBe('gwaenchanayo');
    expect(of('T03', '아니에요. 기범이 좋죠.')).toBe('anieyo');
    expect(of('T01', '아, 네. 죄송합니다. 표승재입니다.')).toBe('a');
    expect(of('T20', '형, 근데 그거 형 앞에서 물어보면 다 형이라고 하지 않아요?')).toBe('hyung');
    expect(of('ceo', '아이고. 잠깐만.')).toBe('aigo');
  });
  it('물음표까지 맞아야 함', () => {
    expect(of('T02', '네.')).toBe('ne');
    expect(of('T02', '네?')).toBe('ne_q');
    expect(of('T01', '……네?')).toBe('ne_q');
    expect(of('ceo', '그래?')).toBe('geurae_q');
  });
  it('비슷하게 시작하는 다른 말은 말소리를 내지 않음', () => {
    expect(of('T20', '네가 먼저 해.')).toBeNull();
    expect(of('T01', '아니에요라고 했잖아요.')).toBeNull();
    expect(of('T03', '괜찮아요라는 말은 안 했어요.')).toBeNull();
    expect(of('T02', '형, 이거요.')).toBeNull(); // 태건은 형이 없음
  });
  it('첫마디가 없으면 표정에 맞는 감탄사, 평소 표정은 조용', () => {
    expect(of('T02', '오늘 세 번 뛰었어요.', 'tired')).toBe('sigh');
    expect(of('ceo', '푸하하하하!')).toBe('laugh');
    expect(of('T01', '…….')).toBe('think');
    expect(of('T03', '연습실 가는 길이에요.', 'neutral')).toBeNull();
    expect(of('T03', '연습실 가는 길이에요.')).toBeNull();
  });
  it('매니저 · 단역 · 트레이너는 소리 없음', () => {
    for (const who of ['manager', 'trainer', 'rental', '', 'T05']) expect(of(who, '네.', 'laugh')).toBeNull();
  });
  it('감탄사는 줄 간격을 두고, 같은 소리는 잇달아 나지 않음', () => {
    const g = createVoiceGate(2500, 3);
    const sigh = { key: 'sigh', word: false }, ne = { key: 'ne', word: true };
    expect(g.pass('T01', sigh, 0)).toBe(true);
    expect(g.pass('T02', sigh, 3000)).toBe(false);
    expect(g.pass('T01', null, 6000)).toBe(false);
    expect(g.pass('T01', null, 9000)).toBe(false);
    expect(g.pass('T01', sigh, 12000)).toBe(true);
    expect(g.pass('T01', ne, 13000)).toBe(true); // 말은 간격과 무관
    expect(g.pass('T01', ne, 14000)).toBe(false);
    expect(g.pass('T02', ne, 14100)).toBe(true);
  });
});

describe('감정 보이스 자료', () => {
  it('목록의 모든 소리에 ogg · mp3가 있고 짧고 가벼움', () => {
    for (const who of Object.keys(VOICE.people)) for (const key of voiceKeys(who)) for (const ext of ['ogg', 'mp3']) {
      const f = `public/audio/voice/${who}/${key}.${ext}`;
      expect(existsSync(f), f).toBe(true);
      expect(statSync(f).size, f).toBeLessThan(40_000);
    }
  });
  it('표정이 가리키는 소리가 다섯 명 모두에게 있음', () => {
    for (const who of Object.keys(VOICE.people)) for (const key of Object.values(VOICE.moods)) expect(voiceKeys(who), `${who} ${key}`).toContain(key);
  });
  it('튜토리얼 실제 대사: 다섯 명 모두 소리가 나고, 전체의 절반은 넘지 않음', () => {
    const lines: { who: string; text: string; mood?: string }[] = [];
    const walk = (o: unknown): void => {
      if (Array.isArray(o)) { o.forEach(walk); return; }
      if (!o || typeof o !== 'object') return;
      const l = o as { who?: unknown; text?: unknown; mood?: string; kind?: string };
      if (typeof l.who === 'string' && l.who in VOICE.people && typeof l.text === 'string' && !l.kind) lines.push({ who: l.who, text: l.text, mood: l.mood });
      Object.values(o).forEach(walk);
    };
    walk(JSON.parse(readFileSync('data/tutorial-scenes.json', 'utf8')));
    const gate = createVoiceGate(0, RULES.sound.voiceMoodGapLines);
    const spoken = lines.filter((l, i) => gate.pass(l.who, voiceFor(l.who, l.text, lineMood(l.who, l.text, l.mood)), i * 4000));
    expect(new Set(spoken.map((l) => l.who)).size).toBe(5);
    expect(spoken.length / lines.length).toBeGreaterThan(0.15);
    expect(spoken.length / lines.length).toBeLessThan(0.5);
  });
  it('브라우저 없는 곳에서 던지지 않고, 처음에는 켜져 있음', () => {
    expect(voiceOn()).toBe(true);
    expect(voiceVol()).toBe(0.6);
    expect(() => { speakLine('T20', '네.'); warmLine('T20', '네.'); stopVoice(); }).not.toThrow();
  });
});
