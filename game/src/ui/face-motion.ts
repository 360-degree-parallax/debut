import type { VnLine } from './vn-logic';

export const junheeBase = 'roster/pixel/member-bust/T20/neutral.webp';
export const speechOf = (line?: VnLine) =>
  line?.who === 'T20' && !line.kind && !line.speakerphone ? line.text : '';

export type Lip = 'rest' | 'part' | 'open' | 'round';
interface Beat { lip: Lip; ms: number }

// 음성이 없는 대본용. 한글 중성으로 입의 폭을 정하고 종성 ㅁ·ㅂ에서 입술을 닫는다.
export function lipBeats(text: string, budget: number): Beat[] {
  const beats: Beat[] = [];
  const add = (lip: Lip, ms: number) => {
    const last = beats.at(-1);
    if (last?.lip === lip) last.ms += ms;
    else beats.push({lip, ms});
  };
  add('rest', 65);
  for (const ch of text) {
    if (/\s/u.test(ch)) { add('rest', 55); continue; }
    if (!/[\p{L}\p{N}]/u.test(ch)) {
      add('rest', /[,…!?，.]/u.test(ch) ? 170 : 50);
      continue;
    }
    const code = ch.charCodeAt(0) - 0xac00;
    const vowel = code >= 0 && code < 11172 ? Math.floor(code / 28) % 21 : -1;
    const shape = [8,11,12,13,16,17].includes(vowel) ? 'round'
      : [0,1,2,3,4,6,9,14].includes(vowel) ? 'open' : 'part';
    add(shape, 105);
    if (code >= 0 && [16,17].includes(code % 28)) add('rest', 56);
    else if (shape !== 'part') add('part', 38);
  }
  while (beats.at(-1)?.lip === 'rest') beats.pop();
  if (!beats.length) return [];
  add('part', 55);
  const scale = Math.min(1, budget / beats.reduce((sum, b) => sum + b.ms, 0));
  return beats.map(b => ({ lip: b.lip, ms: Math.floor(b.ms * scale) }));
}
