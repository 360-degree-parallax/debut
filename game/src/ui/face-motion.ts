import type { VnLine } from './vn-logic';

export const junheeBase = 'roster/pixel/member-bust/T20/neutral.webp';
export const junheeSurprised = 'roster/pixel/member-bust/T20/surprised.webp';
export const speechOf = (line: VnLine | undefined, front: string) =>
  line && front && line.who === front && !line.kind && !line.speakerphone ? line.text : '';

export type Lip = 'rest' | 'part' | 'open' | 'round';
interface Beat { lip: Lip; ms: number }

// 한 번에 보이는 대사 전체를 한 호흡으로 센다. 짧은 감탄사와 다음 문장도 합쳐 최대 두 번.
export function lipBeats(text: string, budget: number): Beat[] {
  const letters = text.match(/[\p{L}\p{N}]/gu) ?? [];
  if (!letters.length || budget <= 0) return [];
  const first = letters[0]!;
  const vowel = Math.floor((first.charCodeAt(0) - 0xac00) / 28) % 21;
  const rounded = /[가-힣]/.test(first) && [8,11,12,13,16,17].includes(vowel);
  const beats: Beat[] = [
    { lip: 'rest', ms: /^\s*…/.test(text) ? 240 : 90 },
    { lip: rounded ? 'round' : letters.length <= 3 ? 'part' : 'open', ms: 185 },
  ];
  if (letters.length >= 10 && budget >= 800) {
    beats.push({ lip: 'rest', ms: 345 }, { lip: 'part', ms: 155 });
  }
  const scale = Math.min(1, budget / beats.reduce((sum, b) => sum + b.ms, 0));
  return beats.map(b => ({ lip: b.lip, ms: Math.floor(b.ms * scale) }));
}
