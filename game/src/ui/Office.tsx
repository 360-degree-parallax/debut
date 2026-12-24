import { useLayoutEffect, useRef } from 'preact/hooks';
import { Attendance } from './Attendance';
import { Shop } from './Shop';
import type { MeOpen } from './me-nav';
import type { GameState } from '../core/model';
import { useBack } from './navigation';
import './office.css';

/**
 * STORE 서비스 판(하단 탭 마지막, UX 인계 02-shell). 원래 서비스는 그대로 마운트해 두므로 입력 · 스크롤 · 게임 시각이 유지된다.
 * 상점과 출석은 이 판 하나를 같이 쓴다. 뒤로 가기는 한 번에 한 겹: 확인창(<dialog>) → 출석 → 상점 → 원래 서비스.
 */
export function Storefront({ page, setPage, close, dev, active, s, run }: {
  page: MeOpen; setPage: (p: MeOpen) => void; close: () => void; dev: boolean; active: boolean;
  s: GameState; run: (f: (x: GameState) => unknown) => void;
}) {
  const root = useRef<HTMLElement>(null);
  const shopTop = useRef<{ catalog: number; nav: number } | undefined>(undefined);
  // 상점 안에서 출석을 열었으면 닫을 때 상점으로, 메뉴 · 홈 안내에서 바로 열었으면 원래 서비스로.
  const viaShop = useRef(false);
  const shopKind: MeOpen = page === 'tickets' ? 'tickets' : 'shop';
  const back = () => {
    if (page === 'attend' && viaShop.current) { viaShop.current = false; setPage('shop'); }
    else { viaShop.current = false; shopTop.current = undefined; close(); }
  };
  useBack('store', active ? back : undefined);
  useLayoutEffect(() => {
    if (!active) return;
    const el = root.current!;
    const returning = page !== 'attend' && shopTop.current !== undefined;
    const catalog = el.querySelector<HTMLElement>('.catalog');
    const nav = el.querySelector<HTMLElement>('.store146 nav');
    if (returning) {
      if (catalog) catalog.scrollTop = shopTop.current!.catalog;
      if (nav) nav.scrollTop = shopTop.current!.nav;
    }
    el.querySelector<HTMLElement>(returning ? '.scene' : '[data-store-title]')?.focus({ preventScroll: true });
  }, [page, active]);
  const attend = () => {
    const el = root.current;
    shopTop.current = { catalog: el?.querySelector('.catalog')?.scrollTop ?? 0, nav: el?.querySelector('.store146 nav')?.scrollTop ?? 0 };
    viaShop.current = true;
    setPage('attend');
  };
  return (
    <section ref={root} class="pane pane-store office-store nb" aria-label={page === 'attend' ? '출석' : 'STORE'} data-store-page={page}>
      <div class="store-body" key={page}>
        {page !== 'attend' ? <Shop s={s} run={run} tickets={page === 'tickets'} back={back} dev={dev} attend={attend} key={shopKind} />
          : <Attendance back={back} backLabel={viaShop.current ? 'STORE' : '닫기'} />}
      </div>
    </section>
  );
}
