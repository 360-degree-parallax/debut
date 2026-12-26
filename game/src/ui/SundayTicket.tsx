import {useRef,useState,useEffect} from 'preact/hooks';
import {sunday,answerTicket} from '../core/day7';
import type {GameState} from '../core/model';

const original=new URL('./day7-ticket.png',import.meta.url).href;

// 정기권은 받은 날의 다음 주에 쓴다. 확대와 저장에도 같은 발행 주차를 쓴다.
export function SundayTicket({week}:{week:number}){
  const [ticket,setTicket]=useState(original);
  useEffect(()=>{
    const img=new Image();
    img.onload=()=>{
      const canvas=document.createElement('canvas');
      canvas.width=990;canvas.height=520;
      const g=canvas.getContext('2d');
      if(!g)return;
      g.drawImage(img,0,0);
      g.fillStyle='#fff8e8';g.fillRect(301,44,74,35);
      g.font='bold 29px monospace';g.fillStyle='#211d1e';
      g.fillText(String(week).padStart(2,'0'),306,71);
      setTicket(canvas.toDataURL());
    };
    img.src=original;
    return ()=>{img.onload=null;};
  },[week]);
  const ref=useRef<HTMLDialogElement>(null);
  return <>
    <button class="sunday-photo" onClick={()=>ref.current?.showModal()} aria-label="연습실 정기권 확대">
      <img src={ticket} width="990" height="520" alt={sunday.photo}/>
      <svg viewBox="0 0 20 20" width="19" height="19" aria-hidden="true"><path d="M3 8V3H8 M12 3H17V8 M17 12V17H12 M8 17H3V12" stroke="currentColor" fill="none" stroke-width="1.6"/></svg>
    </button>
    <dialog ref={ref} class="sunday-view" aria-label="준희의 연습실 정기권" onClick={e=>{
      if(e.target===ref.current)ref.current?.close();
    }}>
      <div><a href={ticket} download="DEBUT-JUNHEE-TICKET.png">사진 저장</a>
      <button aria-label="정기권 닫기" onClick={()=>ref.current?.close()}>×</button></div>
      <img src={ticket} width="990" height="520" alt="연습실 정기권 · 매니저님 전용 · 다음 주 월요일부터 금요일까지 · 1열 1번 접이식 의자 · 본인 외 양도 불가 · 발행 안준희"/>
    </dialog>
  </>;
}

export function TicketAnswers({run}:{run:(f:(x:GameState)=>unknown)=>void}){
  return <div class="sunday-answers" role="group" aria-label="준희에게 답장">
    {sunday.answers.map(a=><button key={a.id} class="chat-opt" onClick={()=>run(x=>answerTicket(x,a.id))}>{a.label}</button>)}
  </div>;
}
