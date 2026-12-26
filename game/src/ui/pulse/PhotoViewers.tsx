// 게시 사진 · 소장 컷 크게 보기. DEC-370 ① PULSE 사진첩 화면은 없애고 LINK 사진첩 「팀」 칸에서 씀(경력 · 거리 벽도 씀).
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Cut, Purchase } from '../../core/pulsePhotos';
import { memberImg } from '../member-art';
import { bustArt } from '../new-art';
import { portraitUrl } from '../Face';
import type { AlbumPhoto } from './album-posts';
import { LivePhoto } from './LivePhoto';
import { Snapshot } from './PostMedia';
import './album.css';

export function PhotoImage({photo}:{photo:AlbumPhoto}) {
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

export function CutViewer({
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
