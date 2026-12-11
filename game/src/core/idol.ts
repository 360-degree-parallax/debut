// 임시: 유형 엔진 갈래의 파일로 교체됨.
// 화면(수첩 배지)을 먼저 맞추려고 같은 이름 · 같은 모양의 idolBadge만 둔 stub. 판정 로직 없음.
// 이름은 07-ideation/con-05-idol-types-proposal.md(DEC-074) 표에서 몇 개만 옮김.

export type IdolFamily = '본업' | '현장력' | '스타성' | '성장';

const BADGES: Record<string, { name: string; family: IdolFamily; top: boolean }> = {
  'IDOL-01': { name: '믿듣멤', family: '본업', top: false },
  'IDOL-02': { name: '춤선천재', family: '본업', top: false },
  'IDOL-04': { name: '황금밸런스', family: '본업', top: false },
  'IDOL-05': { name: '아이돌의정석', family: '본업', top: true },
  'IDOL-07': { name: '직캠 강자', family: '현장력', top: false },
  'IDOL-09': { name: '예능 치트키', family: '현장력', top: false },
  'IDOL-13': { name: '입덕 요정', family: '스타성', top: false },
  'IDOL-15': { name: '팬잘알', family: '스타성', top: false },
  'GROW-02': { name: '떡상주', family: '성장', top: false },
  'GROW-03': { name: '노력캐', family: '성장', top: false },
};

export function idolBadge(id: string): { name: string; family: IdolFamily; top: boolean } | undefined {
  return BADGES[id];
}
