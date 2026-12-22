// 장면 중 뒤로 가기(브라우저 · Android): 페이지를 벗어나지 않고 「잠시 멈춤」 창을 연다.
// 「HOME으로」를 누르면 장면은 끝내지 않은 채 HOME 자리에 「장면 이어 보기」만 남는다(건너뛸 수 없고, 새로고침하면 장면이 다시 나옴).
import type {RefObject} from 'preact';
import {useEffect,useLayoutEffect,useState} from 'preact/hooks';
import {useBack} from './navigation';
import {Sheet} from './kit';
import './scene-pause.css';

let held=0;
/** HOME으로 물러나 둔 장면이 있으면 게임 시계를 멈춘다. */
export const sceneHeld=()=>held>0;
export const HOME_EVENT='debut:home';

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
    <h2>잠시 멈춤</h2>
    <button class="go" onClick={()=>setAsk(false)}>이어 보기</button>
    {canHome&&<button onClick={goHome}>HOME으로</button>}
  </Sheet>;
  const panel=paused&&<div class="scene-held" data-scene-held>
    <b>아직 끝나지 않은 장면이 있어요</b>
    {opts.title&&<small>{opts.title}</small>}
    <button onClick={()=>pause(false)}>장면 이어 보기</button>
  </div>;
  return {paused,dialog,panel,style:paused?box:undefined};
}
