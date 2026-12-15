import {useRef,useState} from 'preact/hooks';
import {portraitUrl} from '../Face';

export const personalPhotos:Record<string,string[]> = {
  D13:['창틀에 기댄 도하','고개를 숙이고 휴대폰을 보는 도하','창밖을 보며 웃는 옆모습','고개를 돌려 어깨 너머를 보는 순간','카메라를 바라보는 도하','입을 가리고 눈을 감은 채 웃는 도하'],
  J14:['세면대 앞에서 찍은 준희','앞머리를 손으로 짚어 보는 준희','고개를 기울이고 활짝 웃는 준희','거울에 옆얼굴도 함께 찍힌 셀카'],
  S13:['현관 거울 앞의 승재와 문을 잡은 손','옆으로 서서 슬리퍼를 든 승재'],
  S16:['작업실에서 렌즈를 바라보는 승재'],
  S19:['안경을 벗은 승재의 콧등에 남은 자국'],
  T23:['렌즈를 닦기 전 뿌옇게 찍힌 태건','렌즈를 닦은 뒤 양말 무늬까지 선명해진 사진'],
  T18:['크기순으로 늘어놓은 반찬통 뚜껑'],
  T20:['면 굵기가 다른 국수 두 그릇'],
};

export function PersonalPulse({id,fallback}:{id:string;fallback:string}){
  const [index,set]=useState(0);
  const [failed,fail]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null);
  const start=useRef<[number,number]|undefined>(undefined);
  const frames=personalPhotos[id]!;
  const count=frames.length;
  const move=(delta:number)=>set(i=>Math.max(0,Math.min(count-1,i+delta)));
  const src=portraitUrl('art/pulse/personal/'+id+'-'+(index+1)+'.webp');
  const image=()=>failed?<div class="pu-attachment">{fallback}</div>:
    <img src={src} alt={frames[index]} loading="lazy" draggable={false} onError={()=>fail(true)}/>;
  const controls=()=>count>1&&<div class="pu-steps">
    <button type="button" aria-label="이전 사진" disabled={!index} onClick={()=>move(-1)}>‹</button>
    <span aria-live="polite">{index+1} / {count}</span>
    <button type="button" aria-label="다음 사진" disabled={index===count-1} onClick={()=>move(1)}>›</button>
  </div>;
  return <div class="pu-personal" onKeyDown={e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}
  }} onTouchStart={e=>{
    const t=e.touches[0];start.current=t&&e.touches.length===1?[t.clientX,t.clientY]:undefined;
  }} onTouchEnd={e=>{
    const t=e.changedTouches[0],p=start.current;start.current=undefined;
    if(!t||!p)return;
    const dx=t.clientX-p[0];
    if(Math.abs(dx)>Math.max(36,Math.abs(t.clientY-p[1])*1.4))move(dx<0?1:-1);
  }}>
    <button class="pu-frame" type="button" disabled={failed} aria-label={frames[index]+' 크게 보기'} onClick={()=>dialog.current?.showModal()}>{image()}</button>
    {!failed&&controls()}
    <dialog ref={dialog} aria-label="사진 크게 보기" onClick={e=>{if(e.target===dialog.current)dialog.current?.close()}}>
      <button class="pu-closephoto" type="button" onClick={()=>dialog.current?.close()}>닫기</button>
      {image()}{controls()}
    </dialog>
  </div>;
}
