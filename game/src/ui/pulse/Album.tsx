import { useEffect, useRef, useState } from 'preact/hooks';
import { visibleCuts, address, type Cut, type Purchase } from '../../core/pulsePhotos';
import './album.css';

export function Album({
  cuts,
  store,
  demo = false,
  close,
  history = [],
  initial,
}: {
  cuts: Cut[];
  history?: string[];
  initial?: Cut;
  store?: Purchase;
  demo?: boolean;
  close?: () => void;
}) {
  const [selected, select] = useState<Cut | undefined>(initial);
  const [owned, setOwned] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);
  const [saved, setSaved] = useState<string[]>([]);
  const saveKey = demo ? 'pulse.sample.free.' : 'pulse.free.';
  async function restore() {
    try {
      setOwned([]);
      setSaved(cuts.filter((c) => !c.paid && localStorage.getItem(saveKey + c.id) === '1').map((c) => c.id));
      if (store) setOwned(await store.list());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }
  useEffect(() => {
    void restore();
  }, [store]);
  const collected = cuts.filter((c) => (c.paid ? owned.includes(c.product!) : saved.includes(c.id)));
  const [showAll, setAll] = useState(true);
  const all = demo ? cuts : visibleCuts(cuts, history, owned, saved);
  const items = showAll ? all : collected;
  return (
    <section class="pshelf" lang="ko">
      <header>
        <b>PULSE　/　사진첩</b>
        {close && <button onClick={close}>닫기</button>}
      </header>
      {demo && (
        <aside>
          체험 모드 · 도트 샘플
          <br />
          실제 결제 없이 이 기기에만 저장돼요.
        </aside>
      )}
      <nav>
        <button aria-pressed={showAll} onClick={() => setAll(true)}>
          전체 {all.length}
        </button>
        <button aria-pressed={!showAll} onClick={() => setAll(false)}>
          소장 {collected.length}
        </button>
        <button onClick={restore}>소장 복원</button>
      </nav>
      {failed && <p role="alert">소장 정보를 읽지 못했어요. 저장 권한을 확인하고 복원해 주세요.</p>}
      {!items.length && <p>{showAll ? '멤버가 올린 사진이 여기에 모여요.' : '아직 소장한 사진이 없어요.'}</p>}
      {items.map((c) => (
        <article key={c.id}>
          <header>
            <b>{c.name}</b>
            <small>{collected.includes(c) ? '소장 중' : c.paid ? '잠금 · 미리보기' : '무료 공개'}</small>
          </header>
          <p>{c.caption}</p>
          <button class="pcover" onClick={() => select(c)}>
            <img src={c.preview} alt="" />
            <span>
              {c.title}
              <small>{address(c)}</small>
            </span>
          </button>
        </article>
      ))}
      {selected && (
        <Viewer
          key={selected.id}
          cut={selected}
          store={store}
          demo={demo}
          saved={saved.includes(selected.id)}
          save={() => {
            localStorage.setItem(saveKey + selected.id, '1');
            void restore();
          }}
          close={() => {
            select(undefined);
            void restore();
          }}
        />
      )}
    </section>
  );
}

export function Viewer({
  cut: c,
  store,
  demo,
  close,
  saved,
  save,
}: {
  cut: Cut;
  store?: Purchase;
  demo?: boolean;
  close: () => void;
  saved: boolean;
  save: () => void;
}) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [src, setSrc] = useState(c.preview);
  const [ready, setReady] = useState(false);
  const [retry, bump] = useState(0);
  const [price, quote] = useState('');
  const [state, set] = useState<
    'wait' | 'locked' | 'confirm' | 'open' | 'failed' | 'pending' | 'unavailable'
  >('wait');
  const [error, msg] = useState('');
  const lock = useRef(false);
  const load = async () => {
    set('wait');
    msg('');
    try {
      if (!c.paid && c.original) {
        setSrc(c.original);
        set('open');
        return;
      }
      if (!store || !c.product) {
        set('unavailable');
        return;
      }
      if ((await store.list()).includes(c.product)) {
        setSrc(await store.original(c.product));
        set('open');
        return;
      }
      setSrc(c.preview);
      const label = await store.quote(c.product);
      if (!label) {
        set('unavailable');
        return;
      }
      quote(label);
      set('locked');
    } catch {
      set('failed');
    }
  };
  useEffect(() => {
    dlg.current?.showModal();
    void load();
  }, []);
  const buy = async () => {
    if (!store || !c.product || lock.current || state !== 'confirm') return;
    lock.current = true;
    set('wait');
    try {
      const result = await store.buy(c.product);
      if (result === 'cancelled') {
        await load();
        msg('결제를 취소했어요.');
        return;
      }
      if (result === 'pending' || !(await store.list()).includes(c.product)) {
        set('pending');
        return;
      }
      await load();
    } catch {
      set('failed');
    } finally {
      lock.current = false;
    }
  };
  return (
    <dialog ref={dlg} class="psheet" aria-label={c.title} onCancel={close}>
      <header>
        <b>{c.name}　/　1장</b>
        <button onClick={close}>닫기</button>
      </header>
      <h2>{c.title}</h2>
      <figure>
        <img
          key={src + retry}
          src={src}
          alt={state === 'open' ? c.alt : '미리보기'}
          onLoad={() => setReady(true)}
          onError={() => { setReady(false); set('failed'); }}
        />
      </figure>
      <p aria-live="polite">
        {state === 'wait'
          ? '소장 정보 확인 중…'
          : state === 'open'
            ? c.alt
            : state === 'pending'
              ? '구매 확인 중이에요. 다시 결제하지 않아도 돼요.'
              : state === 'failed'
                ? '사진 또는 소장 정보를 불러오지 못했어요.'
                : state === 'unavailable'
                  ? '지금은 구매할 수 없어요.'
                  : price}
      </p>
      {error && <p role="alert">{error}</p>}
      {state === 'locked' && (
        <button class="paction" disabled={!ready} onClick={() => set('confirm')}>
          {demo ? '해금 체험' : '원본 소장'}
        </button>
      )}
      {state === 'confirm' && (
        <>
          <button class="paction" onClick={buy}>
            {demo ? '무료로 체험하기' : price + ' 결제하기'}
          </button>
          <button onClick={() => set('locked')}>취소</button>
        </>
      )}
      {state === 'open' &&
        (c.paid || saved ? (
          <b>✓ 소장 중</b>
        ) : (
          <button
            class="paction"
            onClick={() => {
              try {
                save();
              } catch {
                msg('저장할 수 없어요. 브라우저 저장 권한을 확인해 주세요.');
              }
            }}
          >
            앨범에 담기
          </button>
        ))}
      {(state === 'failed' || state === 'pending') && (
        <button
          onClick={() => {
            bump((n) => n + 1);
            void load();
          }}
        >
          다시 확인
        </button>
      )}
    </dialog>
  );
}
