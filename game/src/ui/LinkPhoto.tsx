import { useEffect, useRef, useState } from 'preact/hooks';
import { portraitUrl } from './Face';
import { useStillArt } from './Illust';
import { drawLink, photos, type Photo } from './link-frames';
import './link-photo.css';
type Attachment = Photo | {src:string;alt:string};

/** wide = 가로 3:2 큰 사진(DEC-377 실력 사진). */
export function LinkPhoto({id,who,meta,wide}:{id:Attachment;who:string;meta?:string;wide?:boolean}) {
  const [open,setOpen]=useState(false);
  const [failed,setFailed]=useState(false);
  const src=portraitUrl(typeof id==='string'?'art/link-live/'+id+'.webp':id.src);
  const alt=typeof id==='string'?photos[id][0]:id.alt;
  if(failed)return <span class="chat-photo" aria-label="사진"><i aria-hidden="true"/>{meta}</span>;
  return <>
    <button class={wide?'link-thumb wide':'link-thumb'} type="button" aria-label={alt+' 열기'} onClick={()=>setOpen(true)}>
      <img width={wide?768:320} height={wide?512:320} loading="lazy" src={src} alt={alt} onError={()=>setFailed(true)}/>
    </button>
    {open && <Viewer id={id} src={src} who={who} close={()=>setOpen(false)}/>}
  </>;
}

function Viewer({id,src,who,close}:{id:Attachment;src:string;who:string;close:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const hold=useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const cancel=()=>clearTimeout(hold.current);
  const reduced=useStillArt();
  const still=reduced || typeof id!=='string';
  const [run,replay]=useState(0);
  const [alt,length]=typeof id==='string'?photos[id]:[id.alt,0] as const;
  useEffect(()=>{
    const d=dialog.current!;
    d.showModal();
    return ()=>{cancel();d.close();};
  },[]);
  useEffect(()=>{
    const ctx=canvas.current?.getContext('2d');
    if(!ctx || still || typeof id!=='string')return;
    const img=new Image();
    let timer:ReturnType<typeof setTimeout>;
    const stop=()=>{
      cancel();clearTimeout(timer);img.onload=null;
      ctx.clearRect(0,0,320,320);
    };
    img.onload=()=>{
      if(document.hidden)return;
      const start=performance.now();
      const tick=()=>{
        const t=performance.now()-start;
        if(t>=length){stop();return;}
        drawLink(ctx,img,id,t);
        timer=setTimeout(tick,50);
      };
      tick();
    };
    img.src=src;
    document.addEventListener('visibilitychange',stop);
    return ()=>{stop();document.removeEventListener('visibilitychange',stop);};
  },[id,src,run,still]);
  return <dialog class="link-view" aria-label={alt} ref={dialog} onClose={close}
    onClick={e=>{if(e.target===dialog.current)close();}}>
    <header><span>{who}</span><button type="button" aria-label="사진 닫기" onClick={close}>×</button></header>
    <button type="button" class="link-view-shot" disabled={still} aria-label={still?alt:alt+' 다시 재생'}
      onContextMenu={e=>e.preventDefault()}
      onPointerDown={e=>{
        if(!e.isPrimary || e.button!==0 || still)return;
        cancel();hold.current=setTimeout(()=>replay(v=>v+1),360);
      }} onPointerUp={cancel} onPointerLeave={cancel} onPointerCancel={cancel}
      onClick={e=>{if(!e.detail && !still)replay(v=>v+1);}}>
      <img alt={alt} src={src} draggable={false}/>
      {!still && <canvas key={run} ref={canvas} width="320" height="320" aria-hidden="true"/>}
    </button>
    <small>{!still && '길게 눌러 다시 재생'}</small>
  </dialog>;
}
