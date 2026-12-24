// DEC-238 HOME 「사진 변경」(확정 시안): 어두운 전체 화면. 왼쪽 고른 사진 크게, 오른쪽 두 줄 칸.
// 칸을 누르면 미리 보기만 바뀌고 「HOME에 걸기」를 눌러야 바뀐다. 걸기는 LINK 사진첩과 같은 setHomePhoto.
import {useState} from 'preact/hooks';
import TEXT from '../../data/photo-pick.json';
import type {GameState} from '../core/model';
import {Sheet} from './kit';
import {portraitUrl} from './Face';
import {useBack} from './navigation';
import {galleryItems,homePhoto,nextPictures,setHomePhoto,type GalleryDef} from './gallery-defs';
import './photo-pick.css';

const url=(p:string)=>`url("${portraitUrl(p)}")`;
const lockedName=(d:GalleryDef)=>d.id.startsWith('live:')?d.source:d.title;

export function PhotoPick({s,run,close}:{s:GameState;run:(f:(x:GameState)=>unknown)=>void;close:()=>void}){
  const hung=homePhoto(s);
  // 열 때 걸려 있던 사진이 첫 칸. 걸고 나서도 칸이 자리를 바꾸지 않음
  const [first]=useState(hung.id);
  const [picked,pick]=useState(hung.id);
  const got=galleryItems(s);
  const owned:GalleryDef[]=[got.find(x=>x.id===first)??homePhoto({...s,gallery:{}}),...got.filter(x=>x.id!==first)];
  const locked=nextPictures(s,TEXT.next); // 못 받은 것만. 아직 못 받은 기본 사진은 첫 칸에 걸린 채 여기에도 남음(시안 1주차)
  const shown=owned.find(x=>x.id===picked)??owned[0]!;
  const on=shown.id===hung.id;
  const caption=(TEXT.caption as Record<string,string>)[shown.id];
  useBack('today',close);
  return <Sheet class="ph-pick" label={TEXT.title} onDismiss={close}>
    <i class="pp-back" style={{backgroundImage:`linear-gradient(#120c24c0,#120c24d8),${url(shown.image)}`}}/>
    <div class="pp-safe">
      <button type="button" class="pp-close" onClick={close}><i aria-hidden="true">‹</i> {TEXT.title}</button>
      <figure class="pp-big" data-pp-preview={shown.id} style={{backgroundImage:url(shown.image)}} role="img" aria-label={shown.title}/>
      <p class="pp-name"><b>{on?TEXT.current:shown.title}</b>{caption&&<small>{caption}</small>}</p>
      <div class="pp-grid">
        {owned.map(d=><button type="button" key={d.id} class={'pp-cell'+(d.id===shown.id?' is-picked':'')} data-pp={d.id} aria-pressed={d.id===shown.id}
          aria-label={d.title} style={{backgroundImage:url(d.image)}} onClick={()=>pick(d.id)}>{d.id===hung.id&&<span class="pp-check" aria-label={TEXT.hung}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>}</button>)}
        {locked.map(d=><div key={d.id} class="pp-cell is-locked" data-pp-locked={d.id} aria-label={TEXT.locked+' '+lockedName(d)}>
          <i style={{backgroundImage:`linear-gradient(#120c2470,#120c24b0),${url(d.image)}`}}/>
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>
          <b>{lockedName(d)}</b>
        </div>)}
      </div>
      <button type="button" class={'pp-hang'+(on?' is-hung':'')} data-pp-hang disabled={on} onClick={()=>run(x=>setHomePhoto(x,shown.id))}>{on?TEXT.hung:TEXT.hang}</button>
    </div>
  </Sheet>;
}
