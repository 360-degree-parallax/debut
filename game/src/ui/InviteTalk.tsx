// DEC-238 금요일 주말 약속: LINK 대화방 모습. 왼쪽 그림과 이름 · 하는 일, 오른쪽 말 · 약속 카드 · 답 둘.
// 오르는 능력(reward)은 보이지 않는다. 답하면 그 자리에 내 답과 상대의 답이 남고, 목록의 다섯 번째 칸은 사라진다.
import {useEffect,useState} from 'preact/hooks';
import TEXT from '../../data/invite-talk.json';
import type {GameState} from '../core/model';
import {R} from '../game';
import {firstWeekend} from '../core/first-week08';
import {weekendInvite,answerWeekend,inviteConflict} from '../core/weekend';
import {portraitUrl} from './Face';
import {useBack} from './navigation';
import './invite-talk.css';

export const INVITE_ROOM='weekend-invite';
export const meetingArt=(image:number)=>'weekend/meeting-'+image+'.webp';

export function InviteTalk({s,run,back}:{s:GameState;run:(f:(x:GameState)=>unknown)=>void;back:()=>void}){
  // 답하면 weekendInvite가 비므로 열 때의 상대를 붙잡아 둠
  const [kept]=useState(()=>{
    const person=weekendInvite(s,R);
    return person?{person,conflict:inviteConflict(s,R),first:firstWeekend(s,s.day+1),day:s.day}:null;
  });
  const [yes,setYes]=useState<boolean|null>(null);
  useEffect(()=>{if(!kept)back()},[]);
  useBack('chat',back);
  if(!kept)return null;
  const {person,conflict,first,day}=kept;
  const answer=(ok:boolean)=>{
    let done=false;
    run(x=>{done=answerWeekend(x,R,day,ok,ok&&!!conflict)});
    if(done)setYes(ok);
  };
  const open=yes===null&&s.day===day;
  return <section class="phone pane pane-chat chat lkx ivt" data-lk-section="invite" aria-label={person.name}>
    <div class="ivt-stage">
      <i class="ivt-art" style={{backgroundImage:`url("${portraitUrl(meetingArt(person.image!))}")`}}/>
      <button type="button" class="ivt-back" onClick={back} aria-label="방 목록으로"><i>‹</i> LINK</button>
      <p class="ivt-name"><b>{person.name}</b><span>{person.role}</span></p>
      <span class="ivt-day">{TEXT.friday}</span>
      <p class="ivt-ask">{first?TEXT.askFirst:TEXT.ask}</p>
      <div class="ivt-card" style={{backgroundImage:`linear-gradient(transparent 38%,#1b1235f8 78%),url("${portraitUrl(TEXT.card[person.image!]!)}")`}}>
        <b>{person.hint}</b><small>{first?TEXT.whenFirst:TEXT.when}</small>
      </div>
      {conflict&&open&&<p class="ivt-conflict">{TEXT.conflict.replace('{일정}',conflict)}</p>}
      {open?<>
        <button type="button" class="ivt-later" data-invite="no" onClick={()=>answer(false)}>{TEXT.later}</button>
        <button type="button" class="ivt-yes" data-invite="yes" onClick={()=>answer(true)}>{conflict?TEXT.replace:TEXT.yes}</button>
      </>:yes!==null&&<div class="ivt-replies">
        <p class="ivt-mine">{yes?(conflict?TEXT.replace:TEXT.yes):TEXT.later}</p>
        {yes&&<p class="ivt-theirs">{person.line}</p>}
      </div>}
    </div>
  </section>;
}
