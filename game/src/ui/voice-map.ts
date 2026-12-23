// 감정 보이스 고르기(순수, DEC-250). 풀보이스가 아니라 대사 첫마디(「네.」 「괜찮아요.」)와 감탄사 · 한숨 · 웃음만 낸다.
//  ① 첫마디가 data/voice-clips.json words와 같으면 그 말. 화면에 없는 말을 소리로 내지 않으려고 글자와 물음표까지 맞춘다.
//  ② 아니면 표정(대본 mood 또는 VnStage와 같은 짐작)에 맞는 감탄사. 자주 나오면 피곤하므로 줄 간격을 둔다.
import json from '../../data/voice-clips.json';

interface Word { key: string; say: string; forms: string[]; q?: boolean }
export interface VoiceCfg {
  words: Record<string, Word[]>;
  sounds: Record<string, string>;
  moods: Record<string, string>;
  people: Record<string, string>;
  skip: Record<string, string[]>;
}
export const VOICE = json as unknown as VoiceCfg;

/** 그 사람이 낼 수 있는 소리 이름 전부. */
export function voiceKeys(who: string, cfg: VoiceCfg = VOICE): string[] {
  const kind = cfg.people[who];
  if (!kind) return [];
  const skip = cfg.skip[who] ?? [];
  return [...cfg.words[kind]!.map((w) => w.key).filter((k) => !skip.includes(k)), ...Object.keys(cfg.sounds)];
}

export interface VoicePick { key: string; word: boolean }
/** 대사 한 줄 → 낼 소리(없으면 null). mood는 이미 정해진 표정. */
export function voiceFor(who: string, text: string, mood?: string, cfg: VoiceCfg = VOICE): VoicePick | null {
  const keys = voiceKeys(who, cfg);
  if (!keys.length) return null;
  const t = text.trim().replace(/^[…."'“‘「\s]+/, '');
  const m = /^([가-힣]+(?: [가-힣]+)?)\s*([.,!?~…]+|$)/.exec(t);
  if (m) {
    const q = m[2]!.includes('?');
    const w = cfg.words[cfg.people[who]!]!.find((x) => !!x.q === q && x.forms.includes(m[1]!) && keys.includes(x.key));
    if (w) return { key: w.key, word: true };
  }
  if (!t) return { key: 'think', word: false }; // 「…….」만 있는 줄
  if (/^(푸)?하하/.test(t)) return { key: 'laugh', word: false };
  const key = mood ? cfg.moods[mood] : undefined;
  return key && keys.includes(key) ? { key, word: false } : null;
}

/** 너무 자주 나지 않게: 같은 사람의 같은 소리는 repeatMs 안에 한 번, 감탄사는 앞 소리 뒤로 moodGap줄이 지나야 함. */
export function createVoiceGate(repeatMs: number, moodGap: number) {
  const last = new Map<string, number>();
  let since = Infinity;
  return {
    /** 대사 한 줄마다 한 번 부름. 소리를 내도 되면 true. */
    pass(who: string, pick: VoicePick | null, now: number): boolean {
      since++;
      if (!pick || (!pick.word && since <= moodGap)) return false;
      const id = `${who}/${pick.key}`;
      if (now - (last.get(id) ?? -Infinity) < repeatMs) return false;
      last.set(id, now);
      since = 0;
      return true;
    },
  };
}
