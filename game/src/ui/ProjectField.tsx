// DEC-220 ② 촬영 당일: 카메라 화면. 세 가지 말 가운데 고르면 데이터의 실제 문장이 나오고,
// 셔터(연기는 슬레이트, 글 · 곡은 저장)를 누르면 번쩍 → 사진 한 장 → 멤버의 답. 판정 · 효과는 core/project-field.ts 그대로.
import {useState} from 'preact/hooks';
import {act} from '../game';
import {chooseField,currentField} from '../core/personal-settlement';
import {fieldChoices,type FieldChoice} from '../core/project-field';
import {SCENES} from '../core/activity-scenes';
import {SKILL_LABEL} from '../core/labels';
import type {GameState} from '../core/model';
import {Stage,Txt,Btn,at,fs,u,jobCard,Shot} from './act/kit';

/** 상황 글을 두세 줄씩 나눔. 「말한 이　말」은 말한 이를 쪽마다 붙임. */
export function fieldPages(lines:readonly string[],max=48){
  const pages:{who?:string;text:string}[]=[];
  for(const line of lines){
    const cut=line.indexOf('　'), who=cut<0?undefined:line.slice(0,cut), body=cut<0?line:line.slice(cut+1);
    // 문장으로 자르고, 긴 문장은 띄어쓰기에서 한 번 더
    const bits=(body.match(/[^.?!…]+(?:[.?!…]+["”’」]*|$)/g)??[body]).flatMap(x=>x.trim().length<=max?[x.trim()]:x.trim().split(' '));
    let text='';
    for(const bit of bits){
      if(!bit)continue;
      if(text&&text.length+bit.length+1>max){pages.push({who,text});text=bit;}
      else text=text?text+' '+bit:bit;
    }
    if(text)pages.push({who,text});
  }
  return pages;
}

export function ProjectField({scene,run}:{scene:NonNullable<ReturnType<typeof currentField>>;run:(f:(s:GameState)=>unknown)=>void}){
  const {job,script,choice,lines,skill,canTake,canGrow}=scene;
  const [picked,setPicked]=useState<FieldChoice>();
  const [flash,setFlash]=useState(false);
  const [page,setPage]=useState(0);
  const F=SCENES.field, look=(F as unknown as Record<string,{short:string[];go:string}>)[job.id]??F.advert;
  const image=jobCard(job.id,job.member);
  const hints={
    take:canTake?'체력 사용 · 완성도에 집중':'체력이 부족해요',
    learn:canGrow?SKILL_LABEL[skill]+' 연습':'실력은 최고치예요. 완성도를 보완해요.',
    trust:'멤버에게 맡기기 · 신뢰도'
  };
  // 마지막 쪽은 멤버의 말. 거기까지 읽으면 고를 말과 셔터가 나온다.
  const pages=[...fieldPages(script.lines),{who:job.name,text:lines.ask??''}];
  const now=Math.min(page,pages.length-1), ready=now===pages.length-1;
  const panel=(more:boolean)=><span class="ax-page" style={{left:u(28),bottom:u(30),width:u(348),...fs(20)}}>
    {pages[now]!.who&&<b>{pages[now]!.who}</b>}{pages[now]!.text}{more&&<em aria-label="다음">{now+1} / {pages.length} ▼</em>}</span>;
  const shoot=()=>{if(!picked)return;setFlash(true);run(x=>chooseField(x,job.day,picked));};
  return <Stage kind="field act-px" label="개인 활동 현장" bg={image} {...(image.endsWith('/C07.webp')?{size:'120% auto',pos:'0% 4%'}:{size:'106% auto',pos:'0% 12%'})} shade="linear-gradient(90deg,#120c24f5,#120c24e0 30%,transparent 46%,transparent 66%,#120c24d0),linear-gradient(transparent 64%,#120c24c0)"
    over={<>{flash&&<i class="ax-flash" aria-hidden="true" onAnimationEnd={()=>setFlash(false)}/>}</>}>
    <i class="ax-grid" style={at(0,0,993,459)}/>
    <Txt x={32} y={14} size={16} soft>DAY {job.day+1}　/　{job.title}</Txt>
    <Txt x={32} y={42} w={345} size={30}>{script.title}</Txt>
    {!choice&&!ready&&<button type="button" class="ax-tap" style={at(0,0,993,459)} onClick={()=>setPage(now+1)}>{panel(true)}</button>}
    {!choice&&ready&&<>
      {panel(false)}
      {picked&&<p class="ax-bubble ax-scroll" style={{...at(28,122,348),maxHeight:'calc(var(--u) * 190)',...fs(18)}}>{script.choices[picked]}</p>}
      <div role="group" aria-label="현장 대응" class="ax-choices" style={at(0,0)}>
        {fieldChoices.map((id,i)=><Btn key={id} x={764} y={36+i*84} w={204} h={76} on={picked===id} disabled={id==='take'&&!canTake} onClick={()=>setPicked(id)}>
          {look.short[i]!.replace('{이름}',job.name)}<small>{hints[id]}</small></Btn>)}
      </div>
      <button type="button" class="ax-shutter" data-sfx="shutter" aria-label={look.go} disabled={!picked} style={at(820,300,94,94)} onClick={shoot}/>
      <span class={'ax-shutter-name'+(picked?'':' off')} aria-hidden="true" style={{...at(787,412,160),...fs(19)}}>{look.go}</span>
    </>}
    {choice&&<>
      <Shot cls="ax-photo" job={job.id} member={job.member} choice={choice} label={job.name} style={at(40,96,250,164)}/>
      <p class="ax-bubble on ax-scroll" role="status" style={{left:u(28),bottom:u(26),width:u(348),maxHeight:u(166),...fs(18)}}>
        <b>{job.name}</b>{lines[choice]}<small>{hints[choice]} · 활동 결과는 오늘 일과가 끝나면 LINK로 도착해요.</small></p>
      <Btn x={756} y={388} w={210} onClick={()=>run(x=>act.fieldDone(x,job.day))}>{F.next}</Btn>
    </>}
  </Stage>;
}
