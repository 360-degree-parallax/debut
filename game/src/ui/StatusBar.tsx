import { useEffect, useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { unlockDay } from '../core/opening';
import { available } from '../core/studio';
import { R } from '../game';
import { GiftIcon } from './GiftIcon';
import { HomeHeader, ResSheet, Sheet } from './Home';
import { resView } from './home-view';
import { useShellRequest, menuItems, rewardAlertsOn, type MenuId } from './shell-nav';
import { StudioMeter } from './Studio';
import { TutorialLock } from './TutorialLock';
import { attendBadge, useWallet } from './wallet-store';
import './statusbar.css';

interface Props {
  s: GameState;
  onNote: () => void;
  inNote: boolean;
  storeOpen: boolean;
  /** 전체 메뉴 줄을 눌렀을 때(잠긴 줄은 부르지 않음). 목적지 이동은 App이 한다. */
  go: (id: MenuId) => void;
}

// 본문과 독립적으로 유지해 탭과 일정 단계가 바뀌어도 같은 위치에서 연다.
export function StatusBar({ s, onNote, inNote, storeOpen, go }: Props) {
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  useShellRequest(['menu','resources'], id => id === 'menu' ? setMenu(true) : setOpen(true));
  const res = resView(s, R);
  const reward = rewardAlertsOn(s) && !!attendBadge(useWallet());
  useEffect(() => {
    if (storeOpen) { setOpen(false); setMenu(false); }
  }, [storeOpen]);
  return <>
    <HomeHeader s={s} res={res} onNote={onNote} inNote={inNote} onRes={() => setOpen(true)} onMenu={() => setMenu(true)} />
    {open && !storeOpen && <ResSheet s={s} res={res} onClose={() => setOpen(false)}
      extra={available(s, R) ? <StudioMeter s={s} /> : null} />}
    {menu && !storeOpen && <Sheet label="전체 메뉴" onClose={() => setMenu(false)}>
      <ul class="hm-menu-list" data-full-menu>
        {menuItems(s).map((m) => (
          <li key={m.id}>
            <button type="button" data-menu={m.id} disabled={m.locked} onClick={() => { setMenu(false); go(m.id); }}>
              {m.id === 'attend' && <GiftIcon />}
              <span>{m.label}</span>
              {m.id === 'attend' && reward && <i class="bd" role="img" aria-label="오늘 받을 보상" />}
              {m.locked && (m.lockNote === 'day2' ? <small class="tutorial-lock">DAY 2</small> : m.lockNote === 'practice' ? <small class="tutorial-lock">연습 후</small> : <TutorialLock day={unlockDay(s, 'social', R)} />)}
              {!m.locked && <span aria-hidden="true">›</span>}
            </button>
          </li>
        ))}
      </ul>
    </Sheet>}
  </>;
}
