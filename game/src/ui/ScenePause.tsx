// 장면 중 뒤로 가기(브라우저 · Android): 페이지를 벗어나지 않고 「잠시 멈춤」 창을 연다.
// 「HOME으로」를 누르면 장면은 끝내지 않은 채 HOME 자리에 「장면 이어 보기」만 남는다(건너뛸 수 없고, 새로고침하면 장면이 다시 나옴).
import type {RefObject} from 'preact';
import {useEffect,useLayoutEffect,useState} from 'preact/hooks';
import {useBack} from './navigation';
import {Sheet} from './kit';
import {art,at,Btn,fs,Stage} from './act/kit';
import deskText from '../../data/desk.json';
import './scene-pause.css';
import './desk/desk.css';

const T=deskText.pause;
/** 책갈피(KA5x): 지금 장면의 그림 · 말하던 사람을 끼워 둠. */
function Bookmark({root,resume,home}:{root:HTMLElement|null;resume:()=>void;home?:()=>void}){
  // 보던 장면 그림: 장면 컷(통그림) → 배경. 말하던 사람은 지금 화면의 반신(새 멤버 그림은 배경으로 그려져 style을 그대로 옮김)
  const cut=root?.querySelector<HTMLImageElement>('.sl-stage[data-cut] .sl-insert > img')?.src;
  const bg=cut??root?.querySelector<HTMLImageElement>('.sl-bgimg')?.src;
  const bust=cut?null:root?.querySelector<HTMLImageElement>('.sl-bust');
  const drawn=bust?.style.backgroundImage?bust.style.cssText:undefined;
  const who=root?.querySelector('.sl-name > span')?.textContent?.trim();
  const c=who?who.charCodeAt(who.length-1)-0xac00:-1;
  const sub=who?T.with.replace('{name}',who).replace('와(과)',c>=0&&c%28?'과':'와'):T.plain;
  return <Stage kind="dk ax-dk-pause" label="잠시 멈춤" bg="art/story/eval1_done.webp" shade="linear-gradient(#120c24c0,#120c24ec)">
    <span class="dk-shot" style={{...at(70,56,500,330),rotate:'-3deg'}} aria-hidden="true">
      <i style={bg?{backgroundImage:'url("'+bg+'")',backgroundPosition:'50% 40%'}:art('scene/portrait/practice-room.webp','50% 40%')}/>
      {drawn?<b class="dk-who" style={drawn}/>:bust&&!bust.src.startsWith('data:')&&<img alt="" src={bust.src}/>}
    </span>
    <i class="dk-mark" style={{...at(478,36,40,150),rotate:'-3deg'}}/>
    <h2 class="dk-pause-h" style={{...at(628,96,340),...fs(40)}} dangerouslySetInnerHTML={{__html:T.title}}/>
    <p class="ax-t soft" style={{...at(630,204,340),...fs(17)}}>{sub}</p>
    <Btn x={628} y={262} w={310} h={58} onClick={resume}>{T.resume}</Btn>
    {home&&<Btn x={628} y={336} w={310} h={50} on={false} onClick={home}>{T.home}</Btn>}
  </Stage>;
}

let held=0;
/** HOME으로 물러나 둔 장면이 있으면 게임 시계를 멈춘다. */
export const sceneHeld=()=>held>0;
export const HOME_EVENT='debut:home';
/** HOME에 물러나 둔 장면을 바로 다시 엶(의상 「이야기 보기」, DEC-234). */
export const RESUME_EVENT='debut:resume';

/** depth = 뒤로 가기 차례(큰 쪽이 먼저). 창 안에 장면이 있으면 장면이 먼저라 창은 10.
 * inner = 장면 안에서 먼저 닫을 것(수첩 · 메뉴)이 있으면 닫고 true. close = 다시 읽기처럼 뒤로 = 닫기. */
export function useScenePause(root:RefObject<HTMLElement|null>,opts:{title?:string;inner?:()=>boolean;close?:()=>void;home?:boolean;depth?:number}={}){
  const [ask,setAsk]=useState(false);
  const [paused,pause]=useState(false);
  const [scope,setScope]=useState<'today'|'overlay'>('overlay');
  const [box,setBox]=useState<{top:number;left:number;width:number;height:number}>();
  useLayoutEffect(()=>{if(root.current?.closest('.pane-today'))setScope('today')},[]);
  useBack(scope,paused?undefined:()=>{if(opts.inner?.())return;if(opts.close)opts.close();else setAsk(true)},opts.depth??12);
  useEffect(()=>{if(!paused)return;held++;return ()=>{held--}},[paused]);
  useEffect(()=>{if(!paused||scope!=='today')return;const resume=()=>pause(false);addEventListener(RESUME_EVENT,resume);return ()=>removeEventListener(RESUME_EVENT,resume)},[paused,scope]);
  useLayoutEffect(()=>{
    if(!paused)return;
    // 윗줄과 아래 탭 사이(main 자리)에 맞춤
    const fit=()=>{const r=document.querySelector('main.tabbed')?.getBoundingClientRect(),nav=document.querySelector('.mtabs')?.getBoundingClientRect();
      if(r)setBox({top:r.top,left:r.left,width:r.width,height:(nav?.height?nav.top:r.bottom)-r.top})};
    fit();addEventListener('resize',fit);return ()=>removeEventListener('resize',fit);
  },[paused]);
  const goHome=()=>{setAsk(false);pause(true);dispatchEvent(new Event(HOME_EVENT))};
  const canHome=opts.home!==false&&typeof document!=='undefined'&&!!document.querySelector('.mtabs');
  const dialog=ask&&<Sheet class="scene-pause" label="잠시 멈춤" onDismiss={()=>setAsk(false)}>
    <Bookmark root={root.current} resume={()=>setAsk(false)} home={canHome?goHome:undefined}/>
  </Sheet>;
  const panel=paused&&<div class="scene-held" data-scene-held>
    <b>아직 끝나지 않은 장면이 있어요</b>
    {opts.title&&<small>{opts.title}</small>}
    <button onClick={()=>pause(false)}>장면 이어 보기</button>
  </div>;
  return {paused,dialog,panel,style:paused?box:undefined,ask:()=>setAsk(true)};
}
