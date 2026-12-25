import { memberImg } from './member-art';
import { useEffect, useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import type { Clip } from '../core/buzzNotes';
export { publicClip } from '../core/buzzNotes';
import { portraitUrl } from './Face';
import { useStillArt } from './Illust';
import './asset-motion.css';
import { bustArt, standArt } from './new-art';

export function flashArticle(id:string) {
  return /^feed:news:(rival_debut|first_video|concept_reveal|teaser_open|mv_open|showcase_done):d\d+$/.test(id);
}

export function PressFlash({id}:{id:string}) {
  const still=useStillArt();
  return !still && flashArticle(id) ? <i class="press-glint" aria-hidden="true"/> : null;
}

export const seasonOf=(month:number)=>month>=3 && month<=5?'spring':month>=6 && month<=8?'summer':month>=9 && month<=11?'autumn':'winter';

export function Season({month}:{month:number}){
  const still=useStillArt();
  if(still)return null;
  const season=seasonOf(month);
  const shape={
    spring:'M0 2h2V0h4v2h2v2H6v2H2V4H0Z',
    summer:'M2 0h2v2h2v2H4v2H2V4H0V2h2Z',
    autumn:'M0 0h6v2h4v4H8v2H4V6H2V4H0Z',
    winter:'M0 0h4v4H0Z',
  }[season];
  return <svg class={'season-fx '+season} viewBox="0 0 360 144" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    {Array.from({length:season==='winter'?32:16},(_,i)=>
      <g key={i} transform={'translate('+(i*97%400-25)+' 0)'}>
        <path d={shape} style={{animationDuration:4+(i%5)*.75+'s',animationDelay:-(i*1.39)+'s'}}/>
      </g>)}
  </svg>;
}

const roster=/^T(0[1-9]|1[0-9]|2[0-4])$/;
export function debutIds(s:GameState){
  const day=s.company.debutDay;
  const ids=s.members.map(m=>m.id);
  return day!=null && day<=s.day && s.team?.roleOpen && !s.team.set && ids.every(id=>roster.test(id)) ? ids : [];
}

/** 무대에 나란히 선 한 사람. 칸이 좁고 길어 얼굴을 칸 가운데에 맞춤 */
const onStage=(id:string,style:Record<string,string>)=>{
  const m=memberImg(portraitUrl(standArt(id,'public-motion')),'arms',{aspect:.5});
  return {src:m.src,style:{...m.style,...style}};
};

export function DebutReveal({ids}:{ids:string[]}){
  const still=useStillArt();
  if(still || !ids.length)return null;
  return <div class="debut-reveal" aria-hidden="true" style={{backgroundImage:'url('+portraitUrl('scene/portrait/monthly-stage.webp')+')'}}>
    {ids.map((id,i)=><img key={id} alt="" {...onStage(id,{animationDelay:(i*.13)+'s',width:94/ids.length+'%'})}/>)}
  </div>;
}

export function BuzzClip({clip}:{clip:Clip}){
  const still=useStillArt();
  const [take,setTake]=useState(1);
  const [failed,fail]=useState(false);
  const length=clip.kind==='stage'?3200:clip.frames.length*650;
  useEffect(()=>{
    if(!take || still)return;
    const finish=()=>setTake(0);
    const timer=setTimeout(finish,length);
    document.addEventListener('visibilitychange',finish);
    return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',finish);};
  },[take,length,still]);
  if(failed)return null;
  const play=!!take && !still;
  if(clip.kind==='stage'&&clip.shot){
    const film=clip.shot==='film',duo=clip.shot==='duo';
    return <button type="button" key={take} disabled={still} class={'buzz-clip ep-shot ep-'+clip.shot+(play?' playing':'')}
      style={{backgroundImage:'url('+portraitUrl('scene/portrait/'+(film?'practice-room':'monthly-stage')+'.webp')+')'}}
      aria-label={(film?'태건 개인 영상':duo?'준희와 태건의 엔딩':'준희 엔딩')+(still?'':' 다시 재생')} onClick={()=>setTake(n=>n+1)}>
      {clip.ids.map(id=><img key={id} alt="" {...memberImg(portraitUrl(bustArt(id,'public-motion')), 'arms')}/>)}
      <svg viewBox="0 0 180 80" class="ep-v" aria-hidden="true" shape-rendering="crispEdges">
        <path fill="#232135" d="M43 42H70V46H180V80H64V70H42Z"/>
        <path fill="#fff2eb" d="M40 42H69V72H40Z"/>
        <path stroke="#502a46" stroke-width="2" fill="#ffc3ab" d="M49 48H38V33H34V9H30V5H24V9H22V32H18V26H14V18H10V12H4V17H1V22H5V29H9V36H13V43H8V55H14V61H22V66H49Z"/>
        <path fill="#df8f8c" d="M10 43H25V49H16V53H27V57H15V54H10ZM33 36H38V48H48V54H36V44H26V40H33Z"/>
      </svg>
      {play&&<i style={{animationDuration:length+'ms'}}/>}
    </button>
  }
  return <button type="button" class={'buzz-clip '+clip.kind} key={take} disabled={still}
    onClick={()=>setTake(n=>n+1)} aria-label={(clip.kind==='stage'?'현장 직캠':'공개 연속 사진')+(still?'':' 다시 재생')}
    style={clip.kind==='stage'?{backgroundImage:'url('+portraitUrl('scene/portrait/monthly-stage.webp')+')'}:undefined}>
    {clip.kind==='stage' ? clip.ids.map(id=><img key={id} alt="" onError={()=>fail(true)}
      {...onStage(id,{width:90/clip.ids.length+'%'})}/>) :
      clip.frames.map((frame,i)=><img key={frame} src={portraitUrl(frame)} alt="" onError={()=>fail(true)}
        style={{animation:play && i?'buzzFrame .65s steps(1) '+i*.65+'s':undefined,opacity:i?0:1}}/>)}
    {play && <i style={{animationDuration:length+'ms'}}/>}
    {!still && !play && <span aria-hidden="true">↻</span>}
  </button>;
}
