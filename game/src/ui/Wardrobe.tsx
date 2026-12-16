import { useRef, useState } from 'preact/hooks';
import { memberName } from './Attendance';
import { portraitUrl } from './Face';
import { useStillArt } from './Illust';
import { shownCostumesOf } from './costume-guard';

// Horizontal background positions for the approved 2172 × 724 character sheet.
const members = [
  { id:'T01', tone:'#a1d6ff', x:95.95 }, { id:'T02', tone:'#ff737b', x:28.15 },
  { id:'T03', tone:'#ffd376', x:50 }, { id:'T20', tone:'#d8c4ff', x:72.86 },
];
const motions = [['기본','idle'],['연습','practice'],['포즈','signature']] as const;

// 출석 달력 등 다른 화면에 다녀와도 보던 멤버 · 동작 탭을 그대로(같은 플레이 세션 안)
const memory = { index: 0, motion: 0 };

export function Wardrobe() {
  const [index, setIndex] = useState(memory.index);
  const [motion, setMotion] = useState(memory.motion);
  const select = (i: number) => { memory.index = i; setIndex(i); };
  const pick = (i: number) => { memory.motion = i; setMotion(i); };
  const zoom = useRef<HTMLDialogElement>(null);
  const still = useStillArt();
  const {id,tone,x} = members[index]!;
  const name = memberName(id);
  const products = shownCostumesOf(id); // 원화 · 도트 대조 전 상품은 걸러짐. 지금은 팀 연습복만
  const suffix = still ? '' : '-'+motions[motion]![1];
  const art = () => <span class="look-art" role="img" aria-label={name+' 전신'}
    style={{backgroundImage:'url('+portraitUrl('roster/pixel/wardrobe/training.png')+')',backgroundPosition:x+'% center'}}/>;
  return <div class="look-room" style={{'--tone':tone}}>
    <div class="look-tabs">{members.map((m,i)=>
      <button key={m.id} aria-pressed={index===i} onClick={()=>select(i)}>{memberName(m.id)}</button>)}</div>
    <div class="look-card">
      <button class="look-zoom" aria-label={name+' 전신 확대'} onClick={()=>zoom.current?.showModal()}>
        <span aria-hidden="true">0{index+1}</span>{art()}<b>＋</b>
      </button>
      <div class="look-info">
        <small>OVERTIME　/　TRAINING</small><strong>{name}</strong>
        <div data-costume-count={products.length}>팀 연습복　<em>착용 중</em></div>
        <div class="look-motion"><img alt={name+' 게임 도트'} src={portraitUrl('roster/pixel/fullbody/'+id+suffix+'.webp')}/></div>
        {still ? <small>정지 화면</small> : <div class="look-tabs">{motions.map(([label,key],i)=>
          <button key={key} aria-pressed={motion===i} onClick={()=>pick(i)}>{label}</button>)}</div>}
      </div>
    </div>
    <dialog ref={zoom} class="look-large" aria-label={name+' 전신'} onClick={()=>zoom.current?.close()}>
      {art()}<button aria-label="확대 닫기">×</button>
    </dialog>
  </div>;
}
