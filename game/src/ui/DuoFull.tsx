// DEC-210 VR1 호흡이 가득 찬 날: 그날 결과에서 한 번. 두 불빛이 가운데서 만나고 숫자가 커진 뒤 새로 열린 것. 누르면 건너뜀.
// 숫자는 그날 실제로 오른 실력과, 1.5배가 아니었을 때의 값.
import {useState} from 'preact/hooks';
import {R} from '../game';
import type {GameState} from '../core/model';
import {points} from '../core/points';
import {SKILL_LABEL} from '../core/labels';
import {art,colorOf} from './WeekBlocks';
import {Face,UI,given,say} from './week-lights';
import {signed} from './week-delta';
import DUO from '../../data/duo-practice.json';
import './week-duo.css';
import {openPair,pairDoorOpen} from './pair-door';

export const duoFullMark=(day:number)=>'duo-full:'+day;
/** 오늘 호흡이 가득 찬 짝 가운데 아직 안 본 것 */
export function duoFullToday(s:GameState):string[][]{
  if(s.dayFlow?.day!==s.day||s.dayFlow.shown.includes(duoFullMark(s.day)))return [];
  return Object.entries(s.duoSync??{}).filter(([,e])=>e.full===s.day).map(([k])=>k.split('|'));
}
export function DuoFull({s,pair,label,done}:{s:GameState;pair:string[];label:string;done:()=>void}){
  const [still,setStill]=useState(false);
  const key=pair.join('|'),[a,b]=pair as [string,string];
  const DAY=label;
  const pictures=DUO.art as Record<string,string>,card=pictures[key]??'T07',big=(DUO.fullArt as Record<string,string>)[key]??card;
  const rows=pair.map(id=>{
    const before=s.dayFlow!.before.members[id]?.skills,m=s.members.find(x=>x.id===id);
    const top=before&&m?(['vocal','dance','rap','allure'] as const).map(k=>({k,by:points(m.skills[k],R)-points(before[k]??m.skills[k],R)})).sort((x,y)=>y.by-x.by)[0]:undefined;
    return {id,label:top?SKILL_LABEL[top.k]:'',by:top?.by??0};
  });
  const video=!s.duoSync?.[key]?.video;
  return <div class={'duo-full'+(still?' is-still':'')} role="dialog" aria-modal="true" aria-label={say(UI.full.title,{A:given(s,a),B:given(s,b)})} onClick={()=>setStill(true)}>
    <div class="duo-full-art" style={{'--art':art('activity-cards/'+big+'.webp')}} aria-hidden="true"/>
    <div class="duo-full-title"><p>{say(UI.full.head,{날:DAY})}</p><h1>{say(UI.full.title,{A:given(s,a),B:given(s,b)})}</h1>
      <div class="duo-full-line" style={{'--a':colorOf(a),'--b':colorOf(b)}} aria-hidden="true"><i/><i/><em/></div></div>
    <div class="duo-full-side">
      <ul>{rows.map(r=><li key={r.id}><Face id={r.id} size="clamp(30px,11cqh,44px)"/><p><b>{given(s,r.id)}</b><small>{r.label}</small></p>
        <s>{signed(Math.round(r.by/R.duoPractice.burstMult))}</s><strong>{signed(r.by)}</strong></li>)}</ul>
      {video&&<div class="duo-full-new" style={{'--art':art('activity-cards/'+card+'.webp')}}><p><small>{UI.full.new}</small>{UI.full.duet}</p></div>}
      <button class="duo-full-ok" onClick={e=>{e.stopPropagation();done()}}>{UI.full.ok}</button>
      {/* DEC-369: 짝의 관계가 깊어지는 순간 끝에만. 장면을 끝낸 뒤 옮겨 감 */}
      {pairDoorOpen(s,a,b)&&<button type="button" class="duo-full-see px-btn" data-pair-door={key} onClick={e=>{e.stopPropagation();done();openPair(key)}}>{UI.full.see}</button>}
    </div>
  </div>;
}
