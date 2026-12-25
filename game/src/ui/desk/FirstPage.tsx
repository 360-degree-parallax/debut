// DEC-352: 1주차 수첩 「할 일」. 왼쪽 머리(날 · 이번 주 목표)와 오른쪽 사진(본 날) · 아직 안 온 날의 자리.
import data from '../../../data/first-note.json';
import { seenByDay } from '../../core/replay';
import { tutScene } from '../../core/tutscene';
import { available, draft } from '../../core/studio';
import { missionHint, missionName } from '../../core/mission-flow';
import { todayGoal } from '../../core/today';
import type { GameState } from '../../core/model';
import { R } from '../../game';
import { at, fs } from '../act/kit';
import { PRACTICE_BG } from '../new-art';
import { PlaceShot } from '../PlaceShot';
import { Pic } from '../NotebookPic';
import { dayTitle } from '../chapter';
import { photoOf } from './Saves';
import '../notebook-first.css';

export const NOTE = data;
export const weekdayName = (day: number) => '월화수목금토일'[day % 7]!;
export const dayLabel = (day: number) => NOTE.day.replace('{날}', weekdayName(day));
/** 「네 명을 처음 만난 날」의 장면: 첫날 본 장면 가운데 첫 만남. */
export function meetScene(s: GameState): string | undefined {
  const ids = seenByDay(s).find((d) => d.day === 0)?.ids.filter((id) => tutScene(id)) ?? [];
  return ['d1.meet', 'd1.greet'].find((id) => ids.includes(id)) ?? ids[0];
}
export const MeetShot = ({ s }: { s: GameState }) => <PlaceShot pic={{ place: PRACTICE_BG, who: s.members.slice(0, 4).map((m) => m.id) }} y={.6} iw={.8} />;

export function FirstHead({ s }: { s: GameState }) {
  const title = s.day ? dayTitle(s.day + 1) : NOTE.head;
  return <div class="dk-firsthead"><small>{dayLabel(s.day)}</small>{title && <h2>{title}</h2>}</div>;
}

/** 이번 주 목표(값 · 글은 BookPages의 Dash와 같음). */
export function FirstGoal({ s }: { s: GameState }) {
  const w = available(s, R) ? draft(s, R) : null;
  const goal = todayGoal(s, R);
  const hint = w?.week ? missionHint(w) : '';
  return <div class="dk-firstgoal"><p><span>{NOTE.weekGoal}</span><b>{w?.week ? missionName(w) : goal.name}</b></p>{hint && <small>{hint}</small>}</div>;
}

export function FirstPhotos({ s, open }: { s: GameState; open: (id: string) => void }) {
  const meet = meetScene(s);
  const seen = seenByDay(s).filter((d) => d.day > 0 && d.day < 7 && d.ids.some((id) => tutScene(id))).slice(-2);
  const last = Math.max(s.day, 0, ...seen.map((d) => d.day));
  // 남는 자리는 아직 안 온(사진 없는) 날
  const later = [...Array(7).keys()].filter((d) => d >= Math.max(1, last) && !seen.some((x) => x.day === d));
  const slots = [...seen.map((d) => ({ day: d.day, id: d.ids.filter((id) => tutScene(id)).at(-1)! })), ...later.map((day) => ({ day, id: '' }))].slice(0, 2);
  const spots = [{ x: 450, y: 302, w: 170, h: 118, r: 3 }, { x: 636, y: 296, w: 172, h: 124, r: -2 }];
  return <>
    {meet ? <button type="button" class="dk-photo dk-meet" data-scene={meet} style={{ ...at(448, 42, 360, 232), rotate: '-2deg' }} onClick={() => open(meet)}><MeetShot s={s} /><b style={fs(19)}>{NOTE.meet}</b></button>
      : <div class="dk-slot dk-meet" style={{ ...at(448, 42, 360, 232), rotate: '-2deg' }}><b style={fs(17)}>{NOTE.empty}</b></div>}
    {slots.map((d, i) => {
      const p = spots[i]!, label = `${weekdayName(d.day)}요일`, css = { ...at(p.x, p.y, p.w, p.h), rotate: p.r + 'deg' };
      return d.id ? <button key={d.day} type="button" class="dk-photo" data-day={d.day} style={css} onClick={() => open(d.id)}><Pic s={s} path={photoOf(s, d.day)} frame={p.w / p.h} /><b style={fs(16)}>{label}</b></button>
        : <div key={d.day} class="dk-slot" data-day={d.day} style={css}><b style={fs(16)}>{label}</b></div>;
    })}
  </>;
}
