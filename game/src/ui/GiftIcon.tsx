/** 선물 아이콘(장식). 보상 안내 · 메뉴 출석 줄 · 수령 연출에서 같은 모양을 씀. */
export function GiftIcon({ size = 20 }: { size?: number }) {
  return (
    <svg class="gift-ico" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M3 9h18v4H3zM5 13v8h14v-8M12 9v12M12 9C9 9 7.5 7.5 7.5 6S9 3.5 10.5 4.5 12 7 12 9zM12 9c3 0 4.5-1.5 4.5-3S15 3.5 13.5 4.5 12 7 12 9z" />
    </svg>
  );
}
