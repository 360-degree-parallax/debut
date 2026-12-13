// 상점(DEC-139): 스토리 재화 · 대화권 · 영구 해금(속도, DEC-049). 실제 결제는 아직 없음 — 누르면 준비 중 글만, 개발 모드(?dev)에서는 시험 지급 버튼.
// 글은 data/shop-ui.json(자리글, Codex). LINK 이미지 해금은 설명 줄만(LINK 화면에서 쓸 때 연결).
import { useState } from 'preact/hooks';
import { grant, hasUnlock, storyTotal, unlock, type Pack } from '../core/wallet';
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
  const packs = (list: Pack[], glyph: string, kind: 'storyPaid' | 'chat') => (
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
  const speedOwned = hasUnlock(w, WR.speedUnlock.id);
  const speedPrice = WR.speedUnlock.price;
  return (
    <div class="nb-body sh-page sh-shop">
      <div class="sh-head">
        <button class="nb-back sh-back" onClick={back}>{T.back}</button>
      </div>
      <h2 class="sh-title">{T.title}</h2>
      <div class="sh-bals">
        <div class="sh-bal"><span class="muted small">{T.balanceStory}</span><b class="sh-num">{G.story} {num(storyTotal(w))}</b>{w.storyPaid > 0 && <span class="muted small">{T.paidNote} <span class="sh-num">{num(w.storyPaid)}</span></span>}</div>
        <div class="sh-bal"><span class="muted small">{T.balanceChat}</span><b class="sh-num">{G.chat} {num(w.chat)}</b></div>
      </div>

      <section class="sh-sec">
        <h3>{T.story.title}</h3>
        <p class="hint nb-hint">{T.story.note}</p>
        {packs(WR.storyPacks, G.story, 'storyPaid')}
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
