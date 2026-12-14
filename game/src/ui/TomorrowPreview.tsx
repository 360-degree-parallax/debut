import { WeeklyReview } from './Review';
// 하루 끝 「내일 예고」 한 줄(DEC-152 ②): 결과 카드(밤) 맨 아래 + 기력 막힘 창. 고르는 것은 core/preview.ts. 글은 data/return-loop.json(자리글, Codex).
import type { GameState } from '../core/model';
import { tomorrowPreview } from '../core/preview';
import { R } from '../game';
import './tomorrow-preview.css';

export function TomorrowPreview({ s, class: cls = '' }: { s: GameState; class?: string }) {
  const p = tomorrowPreview(s, R);
  return <><WeeklyReview s={s}/>{p && <p class={`pv-line ${cls}`} data-kind={p.kind}><i aria-hidden="true">›</i>{p.text}</p>}</>;
}
