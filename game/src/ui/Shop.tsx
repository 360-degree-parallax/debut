// 상점(DEC-139 · DEC-145): 매니저 패스 · 대화권 · 영구 해금(속도, DEC-049). 스토리 재화 묶음은 나중(DEC-145)까지 숨김. 실제 결제는 아직 없음 — 누르면 준비 중 글만, 개발 모드(?dev)에서는 시험 지급 버튼.
// 글은 data/shop-ui.json(자리글, Codex). LINK 이미지 해금은 설명 줄만(LINK 화면에서 쓸 때 연결).
import { useState } from 'preact/hooks';
import { buyPass, chatTotal, claimPass, grant, hasUnlock, passActive, passDaysLeft, passPrice, storyTotal, unlock, type Pack } from '../core/wallet';
import { SHOP_UI } from './Attendance';
import { WR, commit, todayStr, useWallet } from './wallet-store';
import './shop.css';

const T = SHOP_UI.shop;
const G = SHOP_UI.glyph;
const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;
const num = (n: number) => n.toLocaleString('ko-KR');

export function Shop({ back, dev }: { back: () => void; dev: boolean }) {
  const w = useWallet();
  const [note, setNote] = useState<string | null>(null); // 「결제 준비 중」을 보여 줄 상품 id
  const give = (f: () => void) => { f(); setNote(null); };
  const packs = (list: Pack[], glyph: string, kind: 'chat') => (
    <ul class="sh-grid">
      {list.map((p) => (
        <li key={p.id} class="sh-card">
          <b class="sh-amt sh-num">{glyph} {num(p.amount + p.bonus)}</b>
          <span class="sh-bonus small muted">{p.bonus > 0 ? <>{T.bonus} <span class="sh-num">+{num(p.bonus)}</span></> : ' '}</span>
          <span class="sh-price sh-num">{won(p.price)}</span>
          <button class="sh-buy" onClick={() => setNote(note === p.id ? null : p.id)}>{T.buy}</button>
          {dev && <button class="ghost sh-dev" onClick={() => give(() => commit((x) => grant(x, kind, p.amount + p.bonus, `시험 지급 ${p.id}`, todayStr(), WR)))}>{T.dev} +{num(p.amount + p.bonus)}</button>}
          {note === p.id && <p class="sh-pend small" role="status">{T.pending}</p>}
        </li>
      ))}
    </ul>
  );
  const date = todayStr();
  const passOn = passActive(w, date);
  const price = passPrice(w, date, WR);
  const launch = price !== WR.passPrice;
  const claimable = passOn && w.pass.lastClaim !== date;
  const [passGot, setPassGot] = useState(0);
  const speedOwned = hasUnlock(w, WR.speedUnlock.id);
  const speedPrice = WR.speedUnlock.price;
  return (
    <div class="nb-body sh-page sh-shop">
      <div class="sh-head">
        <button class="nb-back sh-back" onClick={back}>{T.back}</button>
      </div>
      <h2 class="sh-title">{T.title}</h2>
      <div class="sh-bals">
        {storyTotal(w) > 0 && <div class="sh-bal"><span class="muted small">{T.balanceStory}</span><b class="sh-num">{G.story} {num(storyTotal(w))}</b>{w.storyPaid > 0 && <span class="muted small">{T.paidNote} <span class="sh-num">{num(w.storyPaid)}</span></span>}</div>}
        <div class="sh-bal"><span class="muted small">{T.balanceChat}</span><b class="sh-num">{G.chat} {num(chatTotal(w))}</b>{w.chatFree > 0 && <span class="muted small">{T.freeNote} <span class="sh-num">{num(w.chatFree)}</span></span>}</div>
      </div>

      <section class="sh-sec sh-passsec">
        <h3>{T.pass.title}</h3>
        <p class="hint nb-hint">{T.pass.note}</p>
        <ul class="sh-grid one">
          <li class={`sh-card wide sh-pass ${passOn ? 'owned' : ''}`}>
            <b class="sh-amt">{T.pass.name}</b>
            <span class="sh-bonus small muted">{T.pass.buyNote} <span class="sh-num">{G.chat} +{num(WR.passBuyChat)}</span> · <span class="sh-num">{G.chat} +{num(WR.passDailyChat)}</span></span>
            <span class="sh-price sh-num">
              {launch && <><s class="sh-was muted">{won(WR.passPrice)}</s>{' '}</>}{won(price)}{launch && <span class="sh-tag small">{T.pass.launch}</span>}
            </span>
            {passOn && <span class="sh-owned">{T.pass.owned} · {T.pass.left} <span class="sh-num">{passDaysLeft(w, date)}{T.pass.daysUnit}</span></span>}
            {passOn && (claimable
              ? <button class="primary sh-buy" onClick={() => { const n = commit((x) => claimPass(x, date, WR)); setPassGot(n); }}>{T.pass.claim}</button>
              : <span class="sh-owned small muted">{T.pass.claimed}{passGot ? <> · {T.pass.got} <span class="sh-num">{G.chat} +{passGot}</span></> : null}</span>)}
            <button class="sh-buy" onClick={() => setNote(note === 'pass' ? null : 'pass')}>{T.buy}</button>
            {dev && <button class="ghost sh-dev" onClick={() => give(() => commit((x) => buyPass(x, date, WR)))}>{T.dev}</button>}
            {note === 'pass' && <p class="sh-pend small" role="status">{T.pending}</p>}
          </li>
        </ul>
      </section>

      <section class="sh-sec">
        <h3>{T.chat.title}</h3>
        <p class="hint nb-hint">{T.chat.note}</p>
        {packs(WR.chatPacks, G.chat, 'chat')}
      </section>

      <section class="sh-sec">
        <h3>{T.unlock.title}</h3>
        <p class="hint nb-hint">{T.unlock.note}</p>
        <ul class="sh-grid one">
          <li class="sh-card wide">
            <b class="sh-amt">{T.unlock.speedName}</b>
            <span class="sh-bonus small muted">{T.unlock.speedDesc}</span>
            <span class="sh-price sh-num">{speedPrice === null ? T.unlock.priceTbd : won(speedPrice)}</span>
            {speedOwned
              ? <span class="sh-owned">{T.unlock.owned}</span>
              : <button class="sh-buy" onClick={() => setNote(note === 'speed' ? null : 'speed')}>{T.buy}</button>}
            {dev && !speedOwned && <button class="ghost sh-dev" onClick={() => give(() => commit((x) => unlock(x, WR.speedUnlock.id, '시험 지급', todayStr(), WR)))}>{T.dev}</button>}
            {note === 'speed' && <p class="sh-pend small" role="status">{T.pending}</p>}
          </li>
        </ul>
      </section>

      <section class="sh-sec">
        <h3>{T.link.title}</h3>
        <div class="sh-row">
          <p class="hint nb-hint">{T.link.note}</p>
          <span class="sh-price sh-num">{G.story} {WR.linkImageCost} <span class="muted small">{T.link.per}</span></span>
        </div>
      </section>
    </div>
  );
}
