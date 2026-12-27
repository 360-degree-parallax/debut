// HOME 「알림」(DEC-423): 보낸 사람 네 장. 급한 사람이 가장 넓고, 누르면 그 화면(LINK 방 · POST 메일 · PULSE 글)으로 간다.
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import DAY from '../../data/home-day.json';
import { HT } from './home-view';
import { portraitUrl } from './Face';
import { useBack } from './navigation';
import { artPosition } from './road-wall-view';
import { alertPage, type AlertCard } from './alert-view';
import './alert-wall.css';

const T = DAY.alertCard;
const at = (art: string) => (/link-live|contacts/.test(art) ? '50% 14%' : /ceo-photo/.test(art) ? '54% 8%' : /M01/.test(art) ? '62% 20%' : artPosition(art));
export function AlertWall({ cards, back, open, note }: { cards: AlertCard[]; back: () => void; open: (c: AlertCard) => void; note: () => void }) {
  const [page, setPage] = useState(0);
  useBack('today', back);
  const { rows, rest } = alertPage(cards, page), need = cards.filter((c) => c.need).length;
  return <div class="arc al" data-alerts role="group" aria-label={DAY.alerts}>
    <header>
      <button type="button" class="al-back" data-alert-back aria-label={HT.detail.back} onClick={back}><span aria-hidden="true">‹</span>{DAY.alerts}</button>
      {need > 0 && <small>{T.need.replace('{n}', String(need))}</small>}
      <button type="button" class="px-btn al-side" data-alert-note onClick={note}>{T.note}</button>
      {rest > 0 && <button type="button" class="px-btn al-side" data-alert-more onClick={() => setPage((n) => n + 1)}>{T.more.replace('{n}', String(rest))}</button>}
    </header>
    {rows.length ? <ul key={page}>{rows.map((c, i) => <li key={c.key} class={i ? '' : 'lead'}>
      <button type="button" data-alert={c.key} data-today={c.today || undefined} onClick={() => open(c)}>
        <img src={portraitUrl(c.art)} alt="" draggable={false} style={{ objectPosition: at(c.art) }} />
        <span>{c.today && <em>{T.today}</em>}<b>{c.who}</b><small>{c.note}</small></span>
      </button></li>)}</ul> : <p class="al-none">{HT.news.empty}</p>}
  </div>;
}

/** 「오늘 정리」: 창에 있던 레벨 · 살필 일 · 안내 · 바로가기 */
export function AlertNote({ back, children }: { back: () => void; children: ComponentChildren }) {
  useBack('today', back, 2);
  return <div class="arc al" data-alert-page role="group" aria-label={T.note.replace(' ›', '')}>
    <header><button type="button" class="al-back" data-alert-back aria-label={HT.detail.back} onClick={back}><span aria-hidden="true">‹</span>{T.note.replace(' ›', '')}</button></header>
    <div class="al-body arc-sheet">{children}</div>
  </div>;
}
