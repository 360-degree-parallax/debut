import { useLayoutEffect, useRef } from 'preact/hooks';
import { Attendance } from './Attendance';
import { Shop } from './Shop';
import type { MeOpen } from './me-nav';
import './office.css';

/** Keep the originating service mounted. The store and calendar share one dialog. */
export function Storefront({ page, setPage, dev }: {
  page: MeOpen; setPage: (p: MeOpen | null) => void; dev: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const shopTop = useRef<number | undefined>(undefined);
  const back = () => setPage(page === 'shop' ? null : 'shop');
  useLayoutEffect(() => {
    const el = dialog.current!;
    const opener = document.activeElement;
    el.showModal();
    return () => {
      el.close();
      if (opener instanceof HTMLElement && opener.isConnected && opener !== document.body)
        opener.focus({ preventScroll:true });
    };
  }, []);
  useLayoutEffect(() => {
    const el = dialog.current!;
    const returning = page === 'shop' && shopTop.current !== undefined;
    const scroller = el.querySelector<HTMLElement>('.sh-shop');
    if (returning && scroller) scroller.scrollTop = shopTop.current!;
    el.querySelector<HTMLElement>(returning ? '.scene' : '[data-store-title]')?.focus({ preventScroll:true });
  }, [page]);
  const attend = () => {
    shopTop.current = dialog.current?.querySelector('.sh-shop')?.scrollTop ?? 0;
    setPage('attend');
  };
  return (
    <dialog ref={dialog} class="office-store nb" aria-label={page==='shop'?'SHOP':'출석'}
      onCancel={e => { e.preventDefault(); back(); }}>
      <div class="store-body" key={page}>
        {page === 'shop' ? <Shop back={back} dev={dev} attend={attend} />
          : <Attendance back={back} backLabel="SHOP" />}
      </div>
    </dialog>
  );
}
