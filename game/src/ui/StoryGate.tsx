import {useEffect,useState} from 'preact/hooks';
import {krPrice,resolveStory,type StoryStore} from '../core/edition';
import type {GameState} from '../core/model';
import {SlotDesk} from './SlotDesk';
import './story-gate.css';

declare global {interface Window {debutStoryStore?: StoryStore}}
export function StoryGate({s,unlock,load}:{s:GameState;unlock:()=>void;load:(g:GameState,manual?:boolean)=>void}){
  const store=window.debutStoryStore;
  const [price,setPrice]=useState('');
  const [pending,setPending]=useState(!!store);
  const [message,setMessage]=useState('');
  const [retry,setRetry]=useState(false);
  const check=async(action:'status'|'purchase'|'restore')=>{
    if(!store)return;
    setPending(true);
    try{
      const offer=await resolveStory(store,action);
      if(offer.owned===true){unlock();return}
      setRetry(false);
      setPrice(offer.price??'');
      setMessage(action==='status'?'':action==='restore'?'복원할 본편 구매 기록을 찾지 못했어요.':'구매가 완료되지 않았어요.');
    }catch{
      setRetry(true);setMessage('구매 내역을 확인하지 못했어요. 연결을 확인하고 다시 시도해 주세요.');
    }finally{setPending(false)}
  };
  useEffect(()=>{void check('status')},[]);
  return <div role="main" class="story-gate">
    <article>
      <div class="story-part"><small>WEEK 04　/　첫 월말 정산 완료</small>
        <h1>다음 이야기</h1>
        <h2>태건아 너 벌써 팬 생겼다</h2>
        <p>{s.group.name}의 첫 인사를 공개할지 결정하고, 멤버들과 함께 첫 반응을 확인해 보세요.</p>
        <SlotDesk s={s} load={load}/>
      </div>
      <div class="story-part"><h2>본편 이어하기</h2>
        <p>무료 체험은 첫 월말 정산까지예요. 한 번 구매하면 지금 기록으로 마지막 주까지 이어갈 수 있어요.</p>
        {!store&&<p>정가 {krPrice.regular.toLocaleString('ko-KR')}원 · 출시 할인가 {krPrice.launch.toLocaleString('ko-KR')}원</p>}
        <button class="primary" disabled={pending||!store||(!retry&&!price)}
          onClick={()=>check(retry?'status':'purchase')}>{pending?'구매 내역 확인 중':retry?'다시 확인':price?'본편 구매 · '+price:'구매 준비 중'}</button>
        {store&&<button disabled={pending} onClick={()=>check('restore')}>구매 복원</button>}
        <p role="status">{message}</p>
      </div>
    </article>
  </div>;
}
