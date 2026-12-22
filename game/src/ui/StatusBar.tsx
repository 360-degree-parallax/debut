import {singlePurchase} from '../core/edition';
import { useEffect, useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { unlockDay } from '../core/opening';
import { R } from '../game';
import { GiftIcon } from './GiftIcon';
import { HomeHeader } from './Home';
import { Sheet } from './kit';
import { resView } from './home-view';
import { useShellRequest, menuItems, rewardAlertsOn, type MenuId } from './shell-nav';
import { TutorialLock } from './TutorialLock';
import { attendBadge, useWallet } from './wallet-store';
import './statusbar.css';

interface Props {
  s: GameState; resources:()=>void;
  onNote: () => void;
  inNote: boolean;
  storeOpen: boolean;
  /** 전체 메뉴 줄을 눌렀을 때(잠긴 줄은 부르지 않음). 목적지 이동은 App이 한다. */
  go: (id: MenuId) => void;
}

const MENU_SECTIONS = [
  { title: '오늘 운영', ids: ['weekly', 'note'] },
  { title: '뉴스', ids: ['buzz', 'scoop'] },
  { title: '보상', ids: ['attend'] },
] as const satisfies readonly { title: string; ids: readonly MenuId[] }[];

function MenuLauncher({ s, reward, close, go }: { s: GameState; reward: boolean; close: () => void; go: Props['go'] }) {
  const items = new Map(menuItems(s).map(m => [m.id, m]));
  return <Sheet class="hm-sheet hm-launcher" label="전체 메뉴" onDismiss={close}>
    <header class="hm-sheet-head"><b>전체 메뉴</b><button type="button" class="hm-x" aria-label="닫기" onClick={close}>×</button></header>
    <div class="hm-launcher-body" data-full-menu>
      {MENU_SECTIONS.filter(section=>!singlePurchase||section.title!=='보상').map(({ title, ids }) => <section key={title} class="hm-launcher-group" aria-label={title}>
        <h2>{title}</h2>
        <ul class="hm-menu-list">
          {ids.map(id => {
            const m = items.get(id);
            if (!m) return null;
            return <li key={id}>
              <button type="button" data-menu={id} disabled={m.locked} onClick={() => { close(); go(id); }}>
                {id === 'attend' && <GiftIcon />}
                <span class="hm-menu-name">{m.label}</span>
                {id === 'attend' && reward && <i class="bd" role="img" aria-label="오늘 받을 보상" />}
                {m.locked && (m.lockNote === 'day2' ? <small class="tutorial-lock">DAY 2</small> : m.lockNote === 'practice' ? <small class="tutorial-lock">연습 후</small> : <TutorialLock day={unlockDay(s, 'social', R)} />)}
                {!m.locked && <span aria-hidden="true">›</span>}
              </button>
            </li>;
          })}
        </ul>
      </section>)}
    </div>
  </Sheet>;
}

// 본문과 독립적으로 유지해 탭과 일정 단계가 바뀌어도 같은 위치에서 연다.
export function StatusBar({ resources,s, onNote, inNote, storeOpen, go }: Props) {

  const [menu, setMenu] = useState(false);
  useShellRequest(['menu','resources'], id => id === 'menu' ? setMenu(true) : resources());
  const res = resView(s, R);
  const wallet = useWallet();
  const reward = !singlePurchase && rewardAlertsOn(s) && !!attendBadge(wallet);
  useEffect(() => {
    if (storeOpen) {  setMenu(false); }
  }, [storeOpen]);
  return <>
    <HomeHeader s={s} res={res} onNote={onNote} inNote={inNote} onRes={() => resources()} onMenu={() => setMenu(true)} />
    {menu && !storeOpen && <MenuLauncher s={s} reward={reward} close={() => setMenu(false)} go={go} />}
  </>;
}
