// 한국어 조사 · 끼움 칸. {이름:은/는}, {이름A:과/와}, {이름} 형식. 쌍은 받침 있을 때가 먼저.
const DIGIT_JONG = [21, 8, 0, 16, 0, 0, 1, 8, 8, 0]; // 영 일 이 삼 사 오 육 칠 팔 구의 받침(0 = 없음, 8 = ㄹ)

/** 마지막 글자의 받침 번호(0 = 없음, 8 = ㄹ). 한글 · 숫자 외는 받침 없음으로 봄. */
export function jongOf(word: string): number {
  const ch = word.trim().slice(-1);
  if (!ch) return 0;
  const c = ch.charCodeAt(0);
  if (c >= 0xac00 && c <= 0xd7a3) return (c - 0xac00) % 28;
  if (ch >= '0' && ch <= '9') return DIGIT_JONG[Number(ch)] ?? 0;
  return 0;
}

/** "은/는"처럼 받침 있을 때/없을 때 쌍. 으로/로는 ㄹ 받침이면 '로'. */
export function josa(word: string, pair: string): string {
  if (!pair.includes('/')) return pair; // '의'처럼 받침과 무관한 조사
  const [withB, withoutB] = pair.split('/') as [string, string];
  const j = jongOf(word);
  if (withB === '으로') return j === 0 || j === 8 ? withoutB : withB;
  return j === 0 ? withoutB : withB;
}

/** 이름에 맞는 조사를 붙임. withJosa('진태건','과/와') = 진태건과 */
export const withJosa = (word: string, pair: string): string => word + josa(word, pair);

/** 틀 문장의 {칸}을 채움. 없는 칸이 있으면 null(호출하는 쪽이 중립 문장으로). */
export function render(template: string, vars: Record<string, string>): string | null {
  let missing = false;
  const out = template.replace(/\{([^}:]+)(?::([^}]+))?\}/g, (_, name: string, pair?: string) => {
    const v = vars[name];
    if (v === undefined || v === '') { missing = true; return ''; }
    return pair ? v + josa(v, pair) : v;
  });
  return missing ? null : out;
}
