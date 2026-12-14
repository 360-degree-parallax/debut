import { useEffect, useRef } from 'preact/hooks';
import { Attendance } from './Attendance';
import { Shop } from './Shop';
import type { MeOpen } from './me-nav';
import { attendBadge, useWallet } from './wallet-store';
import './office.css';

/** 기존 화면을 유지하고 상점 안에서만 출석으로 이동한다. */
export function Storefront({ page, setPage, dev }: {
  page: MeOpen; setPage: (p: MeOpen | null) => void; dev: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pending = attendBadge(useWallet());
  const back = () => setPage(page === 'shop' ? null : 'shop');
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={dialog} class="office-store nb" aria-label="SHOP" onCancel={e => { e.preventDefault(); back(); }}>
      {page === 'shop' ? <>
        <div class="office-brand">SHOP
          <button onClick={() => setPage('attend')}>{pending ? '오늘 출석하기' : '출석 기록'}　›</button>
        </div>
        <Shop back={back} dev={dev} />
      </> : <Attendance back={back} backLabel="SHOP으로" />}
    </dialog>
  );
}
