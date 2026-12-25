// DEC-219 노래 줄 · DEC-276 객석 응원봉. 노래 줄은 회의실(DEC-218)의 소리 막대(Wave)를 쓰고, 파트를 맡은 사람의 색으로 칸을 나눔.
import type { GameState } from '../../core/model';
import { CONCEPT_DATA } from '../../core/team';
import { SONG_TEXT } from '../../core/song';
import { ROAD, type RoadKey, type RoadSlot } from '../../core/road';
import { memberColor } from '../vn-logic';
import { Wave } from '../meet/Split';
import '../meet/meet.css';
import './road.css';

export const color = (id: string) => memberColor(id)?.bg ?? '#b794ff';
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
const pct = (v: number) => `${(v / 916) * 100}%`;

export function Track({ s, slots, p = 1, weak, names, head }: {
  s: GameState; slots: RoadSlot[]; p?: number; weak?: RoadKey | null; names?: boolean; head?: boolean;
}) {
  return (
    <div class={'rd-track' + (names ? ' named' : '')}>
      {slots.map((slot, i) => {
        const [x, w] = boxes(slots.length)[i]!, lit = Math.max(0, Math.min(1, (p * 916 - (x - 40)) / (w - 10)));
        const bad = weak === slot.key, who = s.members.find((m) => m.id === slot.member)?.name ?? '';
        return (
          <div key={slot.key} class="rd-part" data-slot={slot.key} data-weak={bad ? 'yes' : undefined} style={{ left: pct(x - 40), width: pct(w - 10), '--c': color(slot.member), '--i': i } as never}>
            <span class={'rd-slot' + (bad ? ' weak' : '') + (lit || p >= 1 ? '' : ' off')} aria-hidden="true">
              <Wave n={Math.floor((w - 34) / 7)} seed={SEED[slot.key]} lit={lit} />
            </span>
            <span class={'rd-label' + (bad ? ' weak' : '')}><b>{slotName(s, slot.key)}</b>{names && <small>{who}</small>}</span>
          </div>
        );
      })}
      {head && p < 1 && <i class="rd-head" style={{ left: `${p * 100}%` }} aria-hidden="true" />}
    </div>
  );
}

/** 사람 한 명이 서는 칸: 옆 칸과 조금 겹쳐 팔 · 머리가 잘리지 않게 함. */
export const standAt = (i: number, n: number) => ({ left: `${(i / n) * 100 - 3}%`, width: `${100 / n + 6}%` });
/** 화면 너비의 share 만큼 되는 상반신(Half의 z). */
export const STAND_Z = (n: number, share: number) => share / (1 / n + 0.06);

/** 응원봉 두 줄(뒤 · 앞을 엇갈림). 자리 · 키 · 색은 번호로 정해 늘 같음. */
const STICKS = [0, 1].flatMap((row) => Array.from({ length: 30 }, (_, i) => ({ row, x: ((i + row * 0.5) / 30) * 100 + 0.4, h: (i * 7 + row * 3) % 5, tone: (i + row) % 3, rank: (i * 2 + row * 31) % 60 })));
/** 객석 응원봉(DEC-276). ratio 만큼 불이 켜짐. 읽어 주는 말이 있으면 그림으로 읽힘. */
export function Sticks({ ratio, label }: { ratio: number; label?: string }) {
  const lit = Math.round(Math.max(0, Math.min(1, ratio)) * STICKS.length);
  return (
    <div class="rd-sticks" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'}>
      {STICKS.map((x, i) => <i key={i} class={`r${x.row} t${x.tone}` + ((x.rank * 23) % STICKS.length < lit ? ' on' : '')} style={{ left: `${x.x}%`, '--h': x.h } as never} />)}
    </div>
  );
}
