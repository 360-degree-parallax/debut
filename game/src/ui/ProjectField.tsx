// DEC-220 ② 촬영 당일: 카메라 화면. 세 가지 말 가운데 고르면 데이터의 실제 문장이 나오고,
// 셔터(연기는 슬레이트, 글 · 곡은 저장)를 누르면 번쩍 → 사진 한 장 → 멤버의 답. 판정 · 효과는 core/project-field.ts 그대로.
import {useState} from 'preact/hooks';
import {act} from '../game';
import {chooseField,currentField} from '../core/personal-settlement';
import {fieldChoices,type FieldChoice} from '../core/project-field';
import {SCENES} from '../core/activity-scenes';
import {SKILL_LABEL} from '../core/labels';
import type {GameState} from '../core/model';
import {Pfp} from './Pfp';
import {Stage,Txt,Btn,at,fs,art,memberCard} from './act/kit';

export function ProjectField({scene,run}:{scene:NonNullable<ReturnType<typeof currentField>>;run:(f:(s:GameState)=>unknown)=>void}){
  const {job,script,choice,lines,skill,canTake,canGrow}=scene;
  const [picked,setPicked]=useState<FieldChoice>();
  const [flash,setFlash]=useState(false);
  const F=SCENES.field, look=(F as unknown as Record<string,{short:string[];go:string}>)[job.id]??F.advert;
  const image=memberCard(job.member);
  const shown=choice??picked;
  const hints={
    take:canTake?'체력 소모 · 완성도 집중':'체력이 부족해요',
    learn:canGrow?SKILL_LABEL[skill]+' 연습':'완성도 보완 · 실력 상한 도달',
    trust:'멤버에게 결정 맡기기 · 신뢰도'
  };
  const shoot=()=>{if(!picked)return;setFlash(true);run(x=>chooseField(x,job.day,picked));};
  return <Stage kind="field" label="개인 활동 현장" bg={image} shade="linear-gradient(90deg,#120c24e6,#120c2499 34%,transparent 48%,transparent 62%,#120c24d8),linear-gradient(transparent 60%,#120c24e0)"
    over={<>{flash&&<i class="ax-flash" aria-hidden="true" onAnimationEnd={()=>setFlash(false)}/>}</>}>
    <i class="ax-grid" style={at(0,0,993,459)}/>
    <Txt x={32} y={14} size={16} soft>DAY {job.day+1}　/　{job.title}</Txt>
    <Txt x={32} y={42} w={360} size={30}>{script.title}</Txt>
    {!choice&&<div class="ax-scroll ax-t soft" tabIndex={0} style={{...at(32,128,340,190),...fs(15)}}>
      {script.lines.map((line,i)=>{const cut=line.indexOf('　');return <p key={i}>{cut<0?line:<><b>{line.slice(0,cut)}</b>{line.slice(cut)}</>}</p>;})}
    </div>}
    {choice&&<div class="ax-photo" role="img" aria-label={job.name} style={{...at(60,126,250,180),...art(image,'50% 20%')}}/>}
    <div style={{...at(32,shown?334:352,56,56)}}><Pfp who={job.member} size={48}/></div>
    <p class={'ax-bubble ax-scroll'+(choice?' on':'')} role="status" style={{...at(96,shown?328:338,shown&&!choice?290:420),maxHeight:'calc(var(--u) * 118)',...fs(16)}}>
      <b>{job.name}</b>{lines[choice??'ask']}</p>
    {!choice&&<div role="group" aria-label="현장 대응" class="ax-choices" style={at(0,0)}>
      {fieldChoices.map((id,i)=><Btn key={id} x={770} y={40+i*84} w={196} h={76} on={picked===id} disabled={id==='take'&&!canTake} onClick={()=>setPicked(id)}>
        {look.short[i]!.replace('{이름}',job.name)}<small>{hints[id]}</small></Btn>)}
    </div>}
    {shown&&<p class="ax-bubble ax-scroll" style={{...at(choice?330:404,choice?150:204,choice?420:340),maxHeight:'calc(var(--u) * '+(choice?164:122)+')',...fs(16)}}>
      {choice?'내 선택　':''}{script.choices[shown]}{choice&&<small>{hints[choice]} · 활동 결과는 오늘 일과가 끝나면 LINK로 도착해요.</small>}</p>}
    {!choice&&<button type="button" class="ax-shutter" disabled={!picked} style={{...at(818,318,96,96),...fs(17)}} onClick={shoot}>{look.go}</button>}
    {choice&&<Btn x={756} y={388} w={210} onClick={()=>run(x=>act.fieldDone(x,job.day))}>{F.next}</Btn>}
  </Stage>;
}
