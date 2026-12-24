import { memberImg } from '../member-art';
import { LivePhoto } from './LivePhoto';
import { useEffect, useRef, useState } from 'preact/hooks';
import { visibleCuts, type Cut, type Purchase } from '../../core/pulsePhotos';
import type { AlbumPhoto } from './album-posts';
import { Snapshot } from './PostMedia';
import { portraitUrl } from '../Face';
import './album.css';
import { bustArt } from '../new-art';

export function Album({
  cuts,
  store,
  demo = false,
  close,
  history = [],
  initial,
  photos = [],
  openPost,
}: {
  cuts: Cut[];
  history?: string[];
  initial?: Cut;
  photos?: AlbumPhoto[];
  openPost?: (id: string) => void;
  store?: Purchase;
  demo?: boolean;
  close?: () => void;
}) {
  const [selected, select] = useState<Cut | undefined>(initial);
  const [owned, setOwned] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);
  const [saved, setSaved] = useState<string[]>([]);
  const saveKey = demo ? 'pulse.sample.free.' : 'pulse.free.';
  const [position, view] = useState<number>();
  const [restored, report] = useState(false);
  const [busy, checking] = useState(false);
  async function restore(manual = false) {
    checking(true);
    report(false);
    try {

      setSaved(cuts.filter((c) => !c.paid && localStorage.getItem(saveKey + c.id) === '1').map((c) => c.id));
      if (store) setOwned(await store.list());
      setFailed(false);
      report(manual);
    } catch {
      setFailed(true);
    } finally {
      checking(false);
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
        {close && <button class="pback" aria-label="사진첩 닫기" onClick={close}>‹</button>}
        <b>사진첩</b>
        {!!cuts.length && <button class="prestore" disabled={busy} onClick={() => restore(true)}>소장 복원</button>}
      </header>
      <nav aria-label="사진 분류">
        <button aria-pressed={showAll} onClick={() => setAll(true)}>전체 {all.length + photos.length}</button>
        <button aria-pressed={!showAll} onClick={() => setAll(false)}>소장 {collected.length}</button>
      </nav>
      <div class="pbody" key={String(showAll)}>
        {demo && <aside>도트 샘플 · 실제 결제 없이 이 기기에만 저장돼요.</aside>}
        {failed && <p role="alert">소장 정보를 읽지 못했어요. 저장 권한을 확인하고 복원해 주세요.</p>}
        {restored && <p role="status">소장한 사진 {collected.length}장을 확인했어요.</p>}
        {showAll && photos.length > 0 && <>
          <h3>게시 사진</h3>
          <div class="pgrid">
            {photos.map((photo,i) => <button key={photo.key} class="pcover" onClick={() => view(i)}>
              <PhotoImage photo={photo}/>
              <b>{photo.label}</b><small>DAY {photo.day}</small>
            </button>)}
          </div>
        </>}
        {items.length > 0 && <>
          {showAll && <h3>소장용 사진</h3>}
          <div class="pgrid">
            {items.map(c => <button key={c.id} class="pcover" onClick={() => select(c)}>
              <span class="pframe"><img src={portraitUrl(c.preview)} alt=""/>
                <span class="ptag">{collected.includes(c) ? '✓ 소장 중' : c.paid ? '잠금 · 미리보기' : '무료'}</span>
              </span>
              <b>{c.title}</b><small>{c.name}</small>
            </button>)}
          </div>
        </>}
        {!busy && !failed && !items.length && (!showAll || !photos.length) && <div class="pblank">
          <svg width="52" height="52" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <rect x="5" y="9" width="38" height="30" rx="5"/><circle cx="16" cy="19" r="4"/>
            <path d="M6 34 17 26 24 31 33 22 43 32"/>
          </svg>
          <b>{showAll ? '아직 올라온 사진이 없어요.' : '아직 소장한 사진이 없어요.'}</b>
          <p>{showAll ? '공식 계정과 멤버가 올린 사진이 여기에 모여요.' : '소장용 사진을 앨범에 담으면 여기서 다시 볼 수 있어요.'}</p>
          {!showAll && <button onClick={() => setAll(true)}>전체 사진 보기</button>}
        </div>}
      </div>
      {position !== undefined && photos[position] && <PostViewer photos={photos} index={position}
        move={view} close={() => view(undefined)} openPost={openPost}/>}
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
            if (initial && close) { close(); return; }
            select(undefined);
            void restore();
          }}
        />
      )}
    </section>
  );
}

function PhotoImage({photo}:{photo:AlbumPhoto}) {
  return <span class="pframe">
    {photo.image ? <img loading="lazy" src={portraitUrl(photo.image)} alt={photo.label} style={{objectFit:"contain"}}/> : photo.portrait
      ? <img class="pbust" {...memberImg(portraitUrl(bustArt(photo.portrait,'photo')), 'arms')} alt={photo.label}/>
      : <Snapshot ids={photo.ids} label={photo.label}/>}
  </span>;
}

export function PostViewer({photos,index,move,close,openPost}:{
  photos:AlbumPhoto[]; index:number; move:(i:number)=>void; close:()=>void; openPost?:(id:string)=>void;
}) {
  const dlg = useRef<HTMLDialogElement>(null);
  const photo = photos[index]!;
  useEffect(() => { dlg.current?.showModal(); }, []);
  return <dialog class="psheet" ref={dlg} aria-label="게시 사진" onCancel={close}>
    <header><b>DAY {photo.day} · {photo.author}</b><button onClick={close}>닫기</button></header>
    <PhotoImage photo={photo}/>
    {photos.length > 1 && <div class="pstep">
      <button disabled={!index} onClick={()=>move(index-1)}>‹ 이전</button>
      <span aria-live="polite">{index+1} / {photos.length}</span>
      <button disabled={index===photos.length-1} onClick={()=>move(index+1)}>다음 ›</button>
    </div>}
    <h2>{photo.label}</h2>
    <p>{photo.caption}</p>
    {openPost && <button class="paction" onClick={()=>{close(); openPost(photo.post);}}>원문 보기</button>}
  </dialog>;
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
        <b>{c.name}　/　{c.frames?.length ?? 1}장</b>
        <button onClick={close}>닫기</button>
      </header>
      <h2>{c.title}</h2>
      <p>{c.caption}</p>
      <figure>
        {c.frames?.length && !c.paid ? <LivePhoto key={c.id+retry} cut={c} loaded={()=>setReady(true)} failed={()=>set("failed")}/> : <img
          key={src + retry}
          src={src}
          alt={state === 'open' ? c.alt : '미리보기'}
          onLoad={() => setReady(true)}
          onError={() => { setReady(false); set('failed'); }}
        />}
      </figure>
      <p aria-live="polite">
        {state === 'wait'
          ? '소장 정보 확인 중…'
          : state === 'open'
            ? c.paid ? '원본을 소장하고 있어요.' : '무료 사진 · 이 브라우저에 저장돼요.'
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
            class="paction" disabled={!ready}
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
