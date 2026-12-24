import { useLayoutEffect, useRef } from 'preact/hooks';
import { Shop } from './Shop';
import type { MeOpen } from './me-nav';
import type { GameState } from '../core/model';
import { useBack } from './navigation';
import './office.css';

/**
 * STORE 서비스 판(하단 탭 마지막, UX 인계 02-shell). 원래 서비스는 그대로 마운트해 두므로 입력 · 스크롤 · 게임 시각이 유지된다.
 * 뒤로 가기는 한 번에 한 겹: 확인창(<dialog>) → 상점 → 원래 서비스.
 */
export function Storefront({ page, close, dev, active, s, run }: {
  page: MeOpen; close: () => void; dev: boolean; active: boolean;
  s: GameState; run: (f: (x: GameState) => unknown) => void;
}) {
  const root = useRef<HTMLElement>(null);
  useBack('store', active ? close : undefined);
  useLayoutEffect(() => {
    if (!active) return;
    root.current!.querySelector<HTMLElement>('[data-store-title]')?.focus({ preventScroll: true });
  }, [page, active]);
  return (
    <section ref={root} class="pane pane-store office-store nb" aria-label="STORE" data-store-page={page}>
      <div class="store-body" key={page}>
        <Shop s={s} run={run} tickets={page === 'tickets'} back={close} dev={dev} key={page} />
      </div>
    </section>
  );
}
