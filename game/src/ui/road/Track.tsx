// DEC-219 노래 줄: 회의실(DEC-218)의 소리 막대(Wave)를 그대로 쓰고, 파트를 맡은 사람의 색으로 칸을 나눔.
import type { GameState } from '../../core/model';
import { CONCEPT_DATA } from '../../core/team';
import { SONG_TEXT } from '../../core/song';
import { ROAD, type RoadKey, type RoadSlot } from '../../core/road';
import { memberColor } from '../vn-logic';
import { cardArt } from '../team-view';
import { hasArt } from '../../art';
import { top } from '../meet/Stage';
import { Wave } from '../meet/Split';
import '../meet/meet.css';
import './road.css';

export const color = (id: string) => memberColor(id)?.bg ?? '#b794ff';
/** 큰 그림(상반신, 시안 ZB3x): 정해 둔 그림 → VN 새 그림 → 멤버 카드 그림. 도트 전신은 쓰지 않음. */
export const big = (id: string) => (ROAD.art.big as Record<string, string>)[id] ?? (hasArt(`art/link-live/${id}.webp`) ? `art/link-live/${id}.webp` : cardArt(id));
export const slotName = (s: GameState, k: RoadKey): string =>
  k === 'vocal' && !s.song ? ROAD.slots.plainVocal : k === 'firstVerse' ? SONG_TEXT.parts.firstVerse : k === 'rap' ? CONCEPT_DATA.roles.axes.rap : ROAD.slots[k];

/** 시안 좌표(x 40 ~ 956) 칸 자리. 칸 수마다 다름. */
const BOXES: Record<number, [number, number][]> = {
  3: [[40, 296], [346, 306], [662, 294]],
  4: [[40, 220], [270, 250], [530, 200], [740, 216]],
  5: [[40, 150], [194, 170], [368, 240], [612, 150], [766, 190]],
  6: [[40, 130], [182, 138], [332, 186], [530, 118], [660, 138], [810, 146]],
};
const SEED: Record<RoadKey, number> = { firstVerse: 1.3, rap: 2.6, vocal: 0.9, extra: 3.4, dance: 1.9, ending: 4.2 };
const boxes = (n: number) => BOXES[n] ?? BOXES[5]!;
/** i번째 칸 가운데의 진행률(0~1). */
export const midOf = (slots: RoadSlot[], i: number) => { const [x, w] = boxes(slots.length)[i]!; return (x + w / 2 - 40) / 916; };

export function Track({ s, slots, y, h, p = 1, weak, names, head }: {
  s: GameState; slots: RoadSlot[]; y: number; h: number; p?: number; weak?: RoadKey | null; names?: boolean; head?: boolean;
}) {
  return (
    <>
      {slots.map((slot, i) => {
        const [x, w] = boxes(slots.length)[i]!, lit = Math.max(0, Math.min(1, (p * 916 - (x - 40)) / (w - 10)));
        const bad = weak === slot.key, who = s.members.find((m) => m.id === slot.member)?.name ?? '';
        return (
          <div key={slot.key} class="rd-part" data-slot={slot.key} data-weak={bad ? 'yes' : undefined}>
            <span class={'rd-slot' + (bad ? ' weak' : '') + (lit || p >= 1 ? '' : ' off')} style={{ ...top(x, y, w - 10, h), '--c': color(slot.member), '--i': i } as never} aria-hidden="true">
              <Wave n={Math.floor((w - 34) / 7)} seed={SEED[slot.key]} lit={lit} />
            </span>
            <span class={'rd-label' + (bad ? ' weak' : '')} style={top(x, y + h + 4, w - 10)}><b>{slotName(s, slot.key)}</b>{names && <small>{who}</small>}</span>
          </div>
        );
      })}
      {head && p < 1 && <i class="rd-head" style={top(40 + p * 916, y - 10, 3, h + 20)} aria-hidden="true" />}
    </>
  );
}
