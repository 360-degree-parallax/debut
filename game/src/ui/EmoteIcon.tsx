// 대본 로그 무대의 감정 아이콘 8종(땀 · 물음표 · 하트 · 번개 · 놀람 · 음표 · 점점점 · 반짝). 직접 그린 단순한 SVG(색은 currentColor).
import type { Emote } from './script-log';

const P: Record<Emote, preact.JSX.Element> = {
  sweat: <path d="M12 3 C12 3 5.5 11 5.5 15 a6.5 6.5 0 0 0 13 0 C18.5 11 12 3 12 3 Z" />,
  question: <><path d="M8 8.5 a4 4 0 1 1 6.2 3.3 C12.8 12.7 12 13.4 12 15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" /><circle cx="12" cy="19.5" r="1.8" /></>,
  heart: <path d="M12 20.5 C4 14.5 3 10.5 3 8.5 a4.8 4.8 0 0 1 9-2.3 a4.8 4.8 0 0 1 9 2.3 c0 2-1 6-9 12 Z" />,
  anger: <path d="M4 9 Q9 9 9 4 M20 9 Q15 9 15 4 M4 15 Q9 15 9 20 M20 15 Q15 15 15 20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" />,
  surprise: <><path d="M10 3 h4 l-.8 11 h-2.4 Z" /><circle cx="12" cy="19" r="2" /></>,
  music: <path d="M9 18.5 V5.5 l9-2 v12.5 M9 18.5 a3 2.4 0 1 1-3-2.4 a3 2.4 0 0 1 3 2.4 Z M18 16 a3 2.4 0 1 1-3-2.4 a3 2.4 0 0 1 3 2.4 Z" />,
  dots: <><circle cx="5" cy="12" r="2.2" /><circle cx="12" cy="12" r="2.2" /><circle cx="19" cy="12" r="2.2" /></>,
  sparkle: <path d="M12 2 L14 10 L22 12 L14 14 L12 22 L10 14 L2 12 L10 10 Z" />,
};

export function EmoteIcon({ kind, size = 28 }: { kind: Emote; size?: number }) {
  return <svg class={`sl-emo-i e-${kind}`} viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true" focusable="false">{P[kind]}</svg>;
}
