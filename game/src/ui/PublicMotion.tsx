import { useEffect, useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { cutById } from '../core/pulsePhotos';
import { bodyMotionPath, bodyStillPath } from './bodyPath';
import { portraitUrl } from './Face';
import { useStillArt } from './Illust';
import './asset-motion.css';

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

export function DebutReveal({ids}:{ids:string[]}){
  const still=useStillArt();
  if(still || !ids.length)return null;
  return <div class="debut-reveal" aria-hidden="true" style={{backgroundImage:'url('+portraitUrl('scene/portrait/monthly-stage.webp')+')'}}>
    {ids.map((id,i)=><img key={id} src={portraitUrl(bodyStillPath(id))}
      style={{animationDelay:(i*.13)+'s',width:94/ids.length+'%'}} alt=""/>)}
  </div>;
}

type Clip={kind:'stage';ids:string[]}|{kind:'burst';frames:string[]};
export function publicClip(s:GameState,id:string):Clip|undefined {
  const now=s.day*1440+s.minute;
  const b=s.feed?.buzz.find(x=>x.id===id);
  if(!b?.signal || b.at>now || now-b.at>=2880)return;
  const sig=s.feed?.signals.find(x=>x.id===b.signal);
  if(!sig || sig.day*1440+sig.minute!==b.at)return;
  if(sig.kind==='stage' && sig.src?.kind==='task' && sig.members.length && sig.members.every(m=>roster.test(m)))
    return {kind:'stage',ids:sig.members};
  if(!['draft_ok','draft_fix','draft_risky'].includes(sig.kind))return;
  const post=s.feed?.posts.find(p=>p.sigId===sig.id && p.kind==='member' && p.author===sig.members[0]
    && p.at===b.at && !p.rx?.pending && p.cutId);
  const cut=cutById(post?.cutId);
  if(cut && cut.member===post?.author && !cut.paid && cut.frames && cut.frames.length>1)
    return {kind:'burst',frames:cut.frames};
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
  return <button type="button" class={'buzz-clip '+clip.kind} key={take} disabled={still}
    onClick={()=>setTake(n=>n+1)} aria-label={(clip.kind==='stage'?'현장 직캠':'공개 연속 사진')+(still?'':' 다시 재생')}
    style={clip.kind==='stage'?{backgroundImage:'url('+portraitUrl('scene/portrait/monthly-stage.webp')+')'}:undefined}>
    {clip.kind==='stage' ? clip.ids.map(id=><img key={id} alt="" onError={()=>fail(true)}
      src={portraitUrl(play && ['T01','T02','T03','T20'].includes(id)?bodyMotionPath(id,'practice'):bodyStillPath(id))}
      style={{width:90/clip.ids.length+'%'}}/>) :
      clip.frames.map((frame,i)=><img key={frame} src={portraitUrl(frame)} alt="" onError={()=>fail(true)}
        style={{animation:play && i?'buzzFrame .65s steps(1) '+i*.65+'s':undefined,opacity:i?0:1}}/>)}
    {play && <i style={{animationDuration:length+'ms'}}/>}
    {!still && !play && <span aria-hidden="true">↻</span>}
  </button>;
}
