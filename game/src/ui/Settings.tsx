// 설정(DEC-202): 「보기와 소리」(왼쪽 미리보기 + 오른쪽 조절) · 「저장과 구매」(지금 저장 + 옮기기 · 전체 이용 · 그 밖). Me.tsx가 부름.
// 값은 모두 기기 설정 · 지갑 · 저장에 있던 그대로이고 여기서는 모양만 새로 잡음.
import { useEffect, useState } from 'preact/hooks';
import T from '../../data/edition-ui.json';
import { freeChatAllowed } from '../core/aichat';
import { calOf, weekday } from '../core/calendar';
import { owned } from '../core/edition';
import type { GameState } from '../core/model';
import { F, R } from '../game';
import SHOP_UI from '../../data/shop-ui.json';
import { paidMode } from './edition-store';
import { portraitUrl } from './Face';
import { useTabs } from './kit';
import { PlayLogBox } from './PlayLogBox';
import { Purchase } from './Purchase';
import { readResultLines } from './result-pref';
import { SavesScreen } from './desk/Saves';
import deskText from '../../data/desk.json';
import { SpeedPicker } from './SpeedPicker';
import { readStillArt } from './still-art';
import { MusicCredits, ThemeSwitch } from './ThemeSwitch';
import { graphemes, perChar, readTyping } from './typing';
import { useWallet } from './wallet-store';
import './settings.css';

const S = T.settings;
const WD = ['월', '화', '수', '목', '금', '토', '일'];
const TABS = ['look', 'data'] as const;
export type SettingsTab = typeof TABS[number];

/** 왼쪽 미리보기: 타이핑 · 정지 그림 · 관계 변화 표시 · 진행 속도가 바로 보임(설정이 바뀌면 부모가 다시 그림). */
function Preview({ s }: { s: GameState }) {
  const w = useWallet();
  const speed = w.speed ?? 1;
  const typing = readTyping(), still = readStillArt(), rel = readResultLines();
  const all = graphemes(S.preview.line);
  const [n, setN] = useState(all.length);
  useEffect(() => {
    if (!typing || matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(all.length); return; }
    let i = 0;
    setN(0);
    const timer = setInterval(() => { setN(++i); if (i >= all.length) clearInterval(timer); }, perChar(all.length) * 2);
    return () => clearInterval(timer);
  }, [typing]);
  const name = s.members.find((m) => m.id === S.preview.member)?.name ?? '';
  return (
    <div class={'st-preview' + (still ? ' still' : '')} data-preview data-typing={typing ? 'on' : 'off'}>
      <img src={portraitUrl(S.preview.art, 0.6)} alt="" />
      <div class="st-say">
        <small>{name}</small>
        <p aria-label={S.preview.line}>{all.slice(0, n).join('') || ' '}</p>
        {rel && <span class="st-rel">{S.preview.rel}</span>}
        {paidMode() && <span class="st-pace" aria-hidden="true"><i key={speed} style={{ animationDuration: 6 / speed + 's' }} /></span>}
        <b>{S.preview.hint}</b>
      </div>
    </div>
  );
}

function ResetBox({ reset }: { reset: () => void }) {
  const [ask, setAsk] = useState(false);
  return (
    <section class="st-reset">
      <p>{S.restartNote}</p>
      {ask
        ? <div class="st-row">
            <button class="danger" onClick={() => { setAsk(false); reset(); }}>{S.restartYes}</button>
            <button onClick={() => setAsk(false)}>{S.restartNo}</button>
          </div>
        : <div class="st-row"><button class="danger" onClick={() => setAsk(true)}>{S.restartAsk}</button></div>}
    </section>
  );
}

function AgeEntry({ open }: { open: () => void }) {
  const w = useWallet();
  const M = SHOP_UI.me;
  return (
    <button class="me-entry st-box" onClick={open}>
      <span><b>{M.ageRow}</b><span class="sub">{w.age === null ? M.ageSubNone : freeChatAllowed(w, R.aiChat) ? M.ageSubOk : M.ageSubNo}</span></span>
    </button>
  );
}

export function Settings({ s, load, dev, reset, close, verify, tab, select }: {
  /** 고른 탭은 Me가 들고 있음(나이 확인에 다녀와도 그대로). */
  tab: SettingsTab; select: (t: SettingsTab) => void;
  s: GameState; load: (g: GameState, manual?: boolean) => void; dev: boolean; reset: () => void; close: () => void; verify: () => void;
}) {
  const tabs = useTabs<SettingsTab>(TABS, tab, select);
  const [, setRev] = useState(0);
  const [saves, setSaves] = useState(false);
  const [buy, setBuy] = useState<'open' | 'restore' | null>(null);
  const w = useWallet();
  const full = owned(w), paid = paidMode();
  const when = S.when.replace('{n}', String(Math.floor(s.day / 7) + 1)).replace('{날}', WD[weekday(s.day, calOf(s, F))]!);
  return (
    <div class="st-settings">
      <div class="st-head">
        <button class="st-back" aria-label="설정 닫기" onClick={close}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4L7 12L15 20" /></svg>
          <h2>{S.title}</h2>
        </button>
        <div class="st-tabs" role="tablist" aria-label={S.title}>
          {TABS.map((t) => <button key={t} {...tabs.button(t)}>{t === 'look' ? S.look : S.data}</button>)}
        </div>
      </div>
      {tab === 'look' ? (
        <div class="st-body st-look" {...tabs.panel()}>
          <Preview s={s} />
          <div class="st-scroll st-controls">
            {paid && <SpeedPicker />}
            <ThemeSwitch credits={false} onChange={() => setRev((x) => x + 1)} />
            <ThemeSwitch audio={false} onChange={() => setRev((x) => x + 1)} />
          </div>
        </div>
      ) : (
        <div class="st-body st-data" {...tabs.panel()}>
          <div class="st-save">
            <figure>
              <img src={portraitUrl(S.saveArt, 0.4)} alt="" />
              <figcaption><small>{S.saved}</small><b>{when}</b></figcaption>
            </figure>
          </div>
          <div class="st-scroll">
            <h3>{S.move}</h3>
            <div class="st-move"><button type="button" class="st-saves" onClick={() => setSaves(true)}>{deskText.save.start}</button></div>
            {paid ? <>
              <h3>{S.buySection}</h3>
              <div class="st-box st-full" data-full={full ? 'owned' : 'none'}>
                <span><b>{T.store.shelf}</b>{full && <small>{T.store.owned}</small>}</span>
                <div>
                  {!full && <button data-open-purchase onClick={() => setBuy('open')}>{T.store.open}</button>}
                  {window.debutStoryStore && <button class="quiet" data-restore onClick={() => setBuy('restore')}>{T.restore}</button>}
                </div>
              </div>
            </> : <AgeEntry open={verify} />}
            {/iPhone|iPod/.test(navigator.userAgent) && <details class="st-more">
              <summary>{S.iphone.head}</summary>
              {S.iphone.lines.map((x) => <p key={x}>{x}</p>)}
            </details>}
            {dev && <details class="st-more diagnostics"><summary>{S.log}</summary><PlayLogBox s={s} dev={dev} /></details>}
            <div class="st-foot">
              <div class="st-credits"><MusicCredits /></div>
              <details class="st-restart"><summary>{S.restart}</summary><ResetBox reset={reset} /></details>
            </div>
          </div>
        </div>
      )}
      {saves && <SavesScreen s={s} dev={dev} load={load} close={() => setSaves(false)} />}
      {buy && <Purchase s={s} restore={buy === 'restore'} onClose={() => setBuy(null)} />}
    </div>
  );
}
