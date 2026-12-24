import { useEffect, useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { R } from '../game';
import { HomeHeader } from './Home';
import { Sheet } from './kit';
import { resView } from './home-view';
import { useShellRequest, menuItems, type MenuId } from './shell-nav';
import './statusbar.css';

interface Props {
  s: GameState; resources:()=>void;
  storeOpen: boolean;
  /** 전체 메뉴 줄을 눌렀을 때(잠긴 줄은 부르지 않음). 목적지 이동은 App이 한다. */
  go: (id: MenuId) => void;
}

const MENU_SECTIONS = [
  { title: '오늘 운영', ids: ['weekly', 'book', 'record', 'front'] },
  { title: '뉴스', ids: ['pulse'] },
] as const satisfies readonly { title: string; ids: readonly MenuId[] }[];

function MenuLauncher({ s, close, go }: { s: GameState; close: () => void; go: Props['go'] }) {
  const items = new Map(menuItems(s).map(m => [m.id, m]));
  return <Sheet class="hm-sheet hm-launcher" label="전체 메뉴" onDismiss={close}>
    <header class="hm-sheet-head"><b>전체 메뉴</b><button type="button" class="hm-x" aria-label="닫기" onClick={close}>×</button></header>
    <div class="hm-launcher-body" data-full-menu>
      {MENU_SECTIONS.filter(({ ids }) => ids.some(id => items.has(id))).map(({ title, ids }) => <section key={title} class="hm-launcher-group" aria-label={title}>
        <h2>{title}</h2>
        <ul class="hm-menu-list">
          {ids.map(id => {
            const m = items.get(id);
            if (!m) return null;
            return <li key={id}>
              <button type="button" data-menu={id} disabled={m.locked} onClick={() => { close(); go(id); }}>
                <span class="hm-menu-name">{m.label}</span>
                {m.locked && <small class="tutorial-lock">{m.lockNote === 'day2' ? 'DAY 2' : '연습 후'}</small>}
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
