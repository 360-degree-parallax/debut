import { badgeLabel, badgeText, type Badge } from './badges';

/** 알림 표시 하나: 행동 = 빨간 숫자(`<i class="bn">`), 정보 = 점(`<i class="bd">`). 없으면 그리지 않음. */
export function BadgeMark({ b }: { b: Badge }) {
  if (!b) return null;
  return b.kind === 'action'
    ? <i class="bn" aria-label={badgeLabel(b)}>{badgeText(b.n)}</i>
    : <i class="bd" role="img" aria-label={badgeLabel(b)} />;
}
