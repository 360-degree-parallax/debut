import { useEffect, useRef } from 'preact/hooks';
import type { GameState } from '../core/model';
import { R } from '../game';
import { MemberFace, portraitUrl } from './Face';
import { Money } from './num';
import { memberCards, moneyView } from './notebook-view';
import { Attendance } from './Attendance';
import { Shop } from './Shop';
import type { MeOpen } from './me-nav';
import { attendBadge, useWallet } from './wallet-store';
import './office.css';

export function OfficeSummary({ s, goMember, goCompany }: {
  s: GameState; goMember: (id: string) => void; goCompany: () => void;
}) {
  const members = memberCards(s, R);
  const m = moneyView(s);
  return (
    <>
      <button class="office-cover" onClick={goCompany} aria-label="회사와 정산 내역 열기">
        <img src={portraitUrl('studio/office.webp')} alt="" />
        <span>DAY {s.day + 1}　·　{s.company.tier}</span>
        <strong>{s.manager.name && s.manager.name !== '매니저' ? s.manager.name + ' 매니저' : '매니저'}</strong>
      </button>
      <button class="office-funds" onClick={goCompany}>
        <span>회사 잔고<b><Money v={m.balance} /></b></span>
        <span>이달 손익<b class={m.monthNet === null ? '' : m.monthNet < 0 ? 'neg' : 'pos'}>
          {m.monthNet === null ? '아직 없음' : <Money v={m.monthNet} sign />}
        </b></span>
        <span>정산 흑자<b>{m.blackMembers}/{m.members}명</b></span>
      </button>
      <h2>{s.naming?.group ? s.group.name : '담당 멤버'} <small>{members.length}명</small></h2>
      {members.length ? <div class="office-members">{members.map(m => (
        <button key={m.id} onClick={() => goMember(m.id)} aria-label={m.name + ' 수첩 열기'}>
          <MemberFace id={m.id} size={54} />
          <b>{m.name}</b>
        </button>
      ))}</div> : <p class="muted small">담당 멤버가 정해지면 여기에 표시돼요.</p>}
    </>
  );
}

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
