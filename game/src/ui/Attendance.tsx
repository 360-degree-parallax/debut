// 출석 체크(DEC-139): 달력형. 하루 한 번 스토리 재화를 받고, 빠진 날은 채우지 않는다. 글은 data/shop-ui.json(자리글, Codex).
import { useState } from 'preact/hooks';
import uiJson from '../../data/shop-ui.json';
import { attendState, checkIn, storyTotal, type Reward } from '../core/wallet';
import { WR, commit, todayStr, useWallet } from './wallet-store';
import './shop.css';

export const SHOP_UI = uiJson as unknown as {
  glyph: { story: string; chat: string }; weekdays: string[];
  me: Record<string, string>; attend: Record<string, string>;
  shop: Record<string, any>;
};
const T = SHOP_UI.attend;
const G = SHOP_UI.glyph;
const pad = (n: number) => String(n).padStart(2, '0');

export function Attendance({ back }: { back: () => void }) {
  const w = useWallet();
  const date = todayStr();
  const v = attendState(w, date, WR);
  const [got, setGot] = useState<Reward | null>(null);
  const [past, setPast] = useState(false);
  const go = () => {
    const r = commit((x) => checkIn(x, date, WR));
    if (r.ok) { setGot(r.reward); setPast(false); } else if (r.why === 'past') setPast(true);
  };
  return (
    <div class="nb-body sh-page sh-att">
      <div class="sh-head">
        <button class="nb-back sh-back" onClick={back}>{T.back}</button>
      </div>
      <h2 class="sh-title">{T.title}</h2>
      <div class="sh-bal" aria-label={T.balance}>
        <span class="muted small">{T.balance}</span>
        <b class="sh-num">{G.story} {storyTotal(w).toLocaleString('ko-KR')}</b>
        {v.streak > 0 && <span class="sh-streak small muted">{T.streak} <b class="sh-num">{v.streak}</b></span>}
      </div>
      <p class="hint nb-hint">{T.intro}</p>
      <h3 class="sh-month sh-num">{v.year}-{pad(v.monthNo)}</h3>
      <div class="sh-cal" role="grid" aria-label={`${v.year}-${pad(v.monthNo)}`}>
        {SHOP_UI.weekdays.map((d, i) => <span key={d} class={`sh-wd ${i === 0 ? 'sun' : ''}`} role="columnheader">{d}</span>)}
        {Array.from({ length: v.firstWeekday }, (_, i) => <span key={`b${i}`} class="sh-day blank" aria-hidden="true" />)}
        {v.cells.map((c) => (
          <span key={c.day} role="gridcell" class={`sh-day ${c.checked ? 'on' : ''} ${c.today ? 'today' : ''} ${c.milestone || c.last ? 'ms' : ''} ${c.missed ? 'missed' : ''}`}
            aria-current={c.today ? 'date' : undefined}
            aria-label={`${c.day} ${c.checked ? T.checked : c.missed ? T.missed : ''} ${c.milestone ? T.milestone : ''} ${c.last ? T.lastDay : ''}`.replace(/\s+/g, ' ').trim()}>
            <i class="sh-dn">{c.day}</i>
            {c.checked
              ? <b class="sh-stamp" aria-hidden="true">✓</b>
              : <b class="sh-rw sh-num" aria-hidden="true">{G.story}{c.reward.story}{c.reward.chat > 0 && <em>{G.chat}{c.reward.chat}</em>}</b>}
            {(c.milestone || c.last) && <u class="sh-star" aria-hidden="true">★</u>}
          </span>
        ))}
      </div>
      <button class="primary sh-go" disabled={v.todayDone} onClick={go}>{v.todayDone ? T.done : T.button}</button>
      {got && <p class="sh-got" role="status">{T.got} <b class="sh-num">{G.story} +{got.story}{got.chat > 0 ? ` · ${G.chat} +${got.chat}` : ''}</b>{got.streak ? <span class="small muted"> ({T.streakGot} {G.story}+{got.streak})</span> : null}</p>}
      {past && <p class="hint" role="status">{T.past}</p>}
    </div>
  );
}
