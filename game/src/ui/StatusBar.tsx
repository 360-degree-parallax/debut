import { useEffect, useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { R } from '../game';
import { HomeHeader } from './Home';
import { Sheet } from './kit';
import { resView } from './home-view';
import { useShellRequest, menuItems, type MenuId } from './shell-nav';
import { portraitUrl } from './Face';
import { scenePos } from './scene-focus';
import './statusbar.css';
import './quiet-pages.css';

const MENU_ART = 'art/story/w88.webp';

interface Props {
  s: GameState; resources:()=>void;
  storeOpen: boolean;
  /** 전체 메뉴 줄을 눌렀을 때(잠긴 줄은 부르지 않음). 목적지 이동은 App이 한다. */
  go: (id: MenuId) => void;
}

// PULSE는 아래 탭에 늘 있어 여기서는 뺐다.
const MENU_IDS: readonly MenuId[] = ['weekly', 'save', 'record', 'front'];

function MenuLauncher({ s, close, go }: { s: GameState; close: () => void; go: Props['go'] }) {
  const items = new Map(menuItems(s).map(m => [m.id, m]));
  return <Sheet class="qp qp-menu" label="전체 메뉴" onDismiss={close}>
    <div class="qp-in">
      <img class="qp-art" src={portraitUrl(MENU_ART)} alt="" style={{ objectPosition: scenePos(MENU_ART, 663 / 459) }} />
      <h1>전체 메뉴</h1>
      <button type="button" class="hm-x" aria-label="닫기" onClick={close}>×</button>
      <ul data-full-menu>{MENU_IDS.map(id => {
        const m = items.get(id);
        return m && <li key={id}><button type="button" data-menu={id} disabled={m.locked} onClick={() => { close(); go(id); }}><span>{m.label}</span></button></li>;
      })}</ul>
    </div>
  </Sheet>;
}

// 본문과 독립적으로 유지해 탭과 일정 단계가 바뀌어도 같은 위치에서 연다.
export function StatusBar({ resources,s, storeOpen, go }: Props) {

  const [menu, setMenu] = useState(false);
  useShellRequest(['menu','resources'], id => id === 'menu' ? setMenu(true) : resources());
  const res = resView(s, R);
  useEffect(() => {
    if (storeOpen) {  setMenu(false); }
  }, [storeOpen]);
  return <>
    <HomeHeader s={s} res={res} onRes={() => resources()} onMenu={() => setMenu(true)} onCash={() => go('cash')} />
    {menu && !storeOpen && <MenuLauncher s={s} close={() => setMenu(false)} go={go} />}
  </>;
}
