// HOME 밤 「차오르는 달」(DEC-378): 요일만큼 찬 큰 달 · 앞에 선 한 사람 · 왼쪽 이번 주 달과 네 사람 줄 · 오른쪽 「내일로 가기 전에」.
// 창을 띄우지 않고 이 한 장에서 읽음. 계산은 night-moon-view.ts, 눌렀을 때 하는 일은 DayFlow.tsx.
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import TEXT from '../../data/home-night.json';
import type { Rules } from '../core/config';
import type { GameState } from '../core/model';
import type { StudioState } from '../core/studio';
import { wornOutfit } from '../core/wardrobe';
import { weekTitle } from './week-header';
import { ceoImg } from './ceo-art';
import { FaceCrop } from './DayParts';
import { SdFace } from './pixel';
import { cssUrl, portraitUrl } from './Face';
import { linkBig } from './link-portraits';
import { MemberScreen, memberImg } from './member-art';
import { FrontSheet, MenuButton, useFront, useFrontSheet } from './SunHome';
import { SUN_TEXT, frontSpeech } from './sun-home-view';
import type { UrgentSay } from './urgent-say';
import { outfitArt } from './wear';
import { MOON_FILL, memberRows, moonDay, moonPath, nightDay, nightText, pageItems, shortName, teamLine, type NightItem } from './night-moon-view';
import './night-moon.css';

const BUST = 372 / 374;
const STARS = [[420, 40, 0.5], [515, 22, 0.8], [610, 52, 0.4], [700, 30, 0.7], [345, 28, 0.5], [800, 66, 0.5], [560, 70, 0.35]] as const;

/** 큰 달. 993×459 시안 좌표. */
function Sky({ day }: { day: number }) {
  return <svg class="nm-sky" viewBox="0 0 993 459" aria-hidden="true">
    <defs>
      <radialGradient id="nm-moon" cx=".42" cy=".36" r=".62"><stop offset="0" stop-color="#fbf6ff" /><stop offset=".6" stop-color="#d9caff" /><stop offset="1" stop-color="#8f72dd" /></radialGradient>
      <radialGradient id="nm-halo"><stop offset=".42" stop-color="#b79aff" stop-opacity=".6" /><stop offset="1" stop-color="#8a55f2" stop-opacity="0" /></radialGradient>
    </defs>
    {STARS.map(([x, y, o]) => <circle key={x} cx={x} cy={y} r="1" fill="#fff" opacity={o} />)}
    <g class="nm-moon" data-moon={moonDay(day)} transform="translate(510 200)"><g>
      <circle r="350" fill="url(#nm-halo)" opacity=".75" />
      <circle r="172" fill="#8f7ad0" opacity=".2" />
      <path d={moonPath(MOON_FILL[moonDay(day)]!, 172)} fill="url(#nm-moon)" />
    </g></g>
  </svg>;
}

/** 이번 주 달 다섯 개: 지난 날은 그날 모양, 오늘은 밝게, 앞날은 흐리게. */
function Week({ day }: { day: number }) {
  const today = moonDay(day);
  return <ol class="nm-week" aria-label={nightText(TEXT.moon, { 날: TEXT.days[today]! })}>
    {[...TEXT.days].map((d, i) => <li key={d} class={i < today ? 'past' : i === today ? 'on' : 'next'} aria-current={i === today ? 'date' : undefined}>
      <svg viewBox="-20 -20 40 40" aria-hidden="true">
        <circle r="17" />
        {i <= today && <path d={moonPath(MOON_FILL[i]!, 17)} />}
      </svg>{d}
    </li>)}
  </ol>;
}

const ICON = {
  mail: 'M4 7h16v11H4zM4 8l8 6 8-6',
  review: 'M5 5h14v14H5zM8 12l3 3 5-6',
  note: 'M6 8h12M6 12h12M6 16h8',
};
export function MiniFace({ face }: { face: NightItem['face'] }) {
  if ('icon' in face) return <i class="nm-face icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d={ICON[face.icon]} /></svg></i>;
  const id = 'member' in face ? face.member : face.who;
  const big = linkBig(id);
  return <i class="nm-face" aria-hidden="true">{big ? <img alt="" class="nm-photo" src={portraitUrl(big.src)} />
    : id === 'ceo' ? <img alt="" {...ceoImg('face')} /> : <FaceCrop id={id} size={38} round />}</i>;
}

/** 알림 한 줄(DEC-425): 얼굴 · 누구 · 무슨 일. 밤 HOME과 하루 진행 화면(DEC-427)이 같은 것을 씀 */
export function NoteLine({ face, label, text, go, ...rest }: { face: ComponentChildren; label: string; text: string; go: () => void; [attr: `data-${string}`]: string | boolean | undefined; 'aria-label'?: string }) {
  return <button type="button" class="nm-note" {...rest} onClick={go}>{face}<span><b>{label}</b>{text}</span><i aria-hidden="true">›</i></button>;
}

/** 달 앞의 한 사람. 급한 톡이면 말과 「답하기」, 아니면 실제로 온 말 한 줄(없으면 이름만). */
function Center({ s, R, id, urgent, onChange, go }: { s: GameState; R: Rules; id?: string; urgent: UrgentSay | null; onChange?: () => void; go: (room: string) => void }) {
  if (!id) return null;
  const ceo = id === 'ceo';
  // 허리 위까지. 칸 비율은 night-moon.css의 372×374와 같음
  const img = ceo ? ceoImg('arms', BUST) : memberImg(portraitUrl(outfitArt(id, wornOutfit(s, id))), 'arms', { screen: 'home', aspect: BUST });
  const say = urgent ? null : frontSpeech(s, R, id);
  const label = shortName(s, id);
  // DEC-425 답을 기다리는 톡은 본문 대신 알림 한 줄. 누르면 LINK 방으로
  const note = urgent?.ask ? { room: id, label: urgent.label, text: TEXT.note.urgent } : say?.wait && say.room ? { room: say.room, label: nightText(TEXT.reply, { 이름: label }), text: TEXT.note.wait } : null;
  return <>
    <div class={'nm-bust' + (ceo ? ' ceo' : '')} data-front={id}><img alt="" src={img.src} style={img.style} draggable={false} />
      {onChange && <button type="button" class="nm-bust-hit" data-front-open onClick={onChange} aria-label={`${SUN_TEXT.front} 바꾸기`} />}</div>
    <div class={'nm-say' + (urgent ? ' urgent' : '')}>
      {note ? <NoteLine data-chip="talk" data-sun-answer data-room={note.room} aria-label={note.label} go={() => go(note.room)} label={label} text={note.text}
        face={ceo ? <MiniFace face={{ who: id }} /> : <SdFace id={id} size={40} />} />
      : urgent ? <><b>{label}</b><p data-sun-say={id}>{urgent.text}</p></> : say?.room ? <button type="button" data-sun-say={id} onClick={() => go(say.room!)}><b>{label}</b><span>{say.text}<i aria-hidden="true">›</i></span></button>
        : <><b>{label}</b>{say && <p data-sun-say={id}>{say.text}</p>}</>}
    </div>
  </>;
}

export interface NightProps {
  s: GameState; R: Rules; studio: StudioState;
  /** 오늘 일한 사람(앞에 설 사람 자동 고름) */
  jobIds: string[];
  run: (f: (x: GameState) => unknown) => void;
  dday: { head: string; n: string; unit: string };
  go: (room: string) => void;
  items: NightItem[];
  act: (item: NightItem) => void;
  /** 첫 주 금요일(퇴근길 없는 한 주 정리): 이번 주 값 */
  week: boolean;
  half?: ComponentChildren;
}
export function NightMoon({ s, R, studio, jobIds, run, dday, go, items, act, week, half }: NightProps) {
  const [sheet, setSheet] = useFrontSheet();
  const { front, setPick, say: urgent } = useFront(s, jobIds);
  const [page, setPage] = useState(0);
  const rows = memberRows(s, R, studio), line = teamLine(s, R, studio, week), list = pageItems(items, page);
  // 네 줄에 이미 적힌 일정 이름은 아래 한 줄에서 뺌
  const team = { ...line, parts: line.parts.filter((p) => !rows.some((r) => r.what === p.text)) };
  return <MemberScreen.Provider value="home">
    <div class="nm-bg" aria-hidden="true" style={{ '--nm-dorm': cssUrl('art/story/dorm-night.webp') }} />
    <Sky day={s.day} />
    <Center s={s} R={R} id={front} urgent={urgent} go={go} onChange={s.members.length > 1 ? () => setSheet(true) : undefined} />
    <i class="nm-foot" aria-hidden="true" />
    <div class="nm-head"><b>{nightDay(s.day)}</b><small>{weekTitle(s)}</small></div>
    <div class="nm-top">
      <span class="nm-dday"><small>{dday.head.replace(/까지$/, '')}</small> {dday.n}<em>{dday.unit}</em></span>
      <MenuButton s={s} />
    </div>
    <div class="nm-left">
      <Week day={s.day} />
      <ul class="nm-rows">{rows.map((r) => <li key={r.id} data-night-member={r.id} data-up={r.value || undefined}>
        <MiniFace face={{ member: r.id }} />
        <span class="nm-name">{r.name}<span>{r.what}</span>{r.tired && <em data-tired>{TEXT.tired}</em>}</span>
        {r.value > 0 && <><b>+{r.value.toLocaleString('ko-KR')}</b><i class="nm-bar" style={{ '--w': r.bar }} /></>}
      </li>)}</ul>
      {team.parts.length > 0 && <p class="nm-team" data-night-team>{team.parts.map((p) => <span key={p.text} data-visit-gains={p.visit || undefined}>{p.text}</span>)}</p>}
      {team.mission && <p class="nm-team" data-night-mission>{team.mission}</p>}
    </div>
    {(items.length > 0 || half) && <div class="nm-todo" role="group" aria-label={TEXT.todo}>
      {items.length > 0 && <h2>{TEXT.todo}</h2>}
      <ul>{list.rows.map((x) => <li key={x.key}>
        <button type="button" class="nm-item" data-night-item={x.key} data-chip={x.chip} data-room={x.room}
          data-must={x.must || undefined} aria-label={x.aria} onClick={() => act(x)}>
          <MiniFace face={x.face} />
          <span>{x.label}{x.must && <small>{TEXT.locked}</small>}</span>
          {x.due && !x.must && <em class={x.due}>{x.due === 'today' ? TEXT.today : TEXT.later}</em>}
        </button></li>)}</ul>
      {list.rest > 0 && <button type="button" class="nm-more" data-chip-more onClick={() => setPage((n) => n + 1)}>{nightText(TEXT.more, { n: list.rest })}</button>}
      {half}
    </div>}
    {sheet && <FrontSheet s={s} run={run} close={() => setSheet(false)} done={() => setPick('')} />}
  </MemberScreen.Provider>;
}
