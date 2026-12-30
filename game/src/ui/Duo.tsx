import { routed } from './backgrounds';
import roster from '../../data/roster-seeds.json';
import { memberImg, useMemberScreen, type ArtScreen } from './member-art';
import {pairKey,type GameState} from '../core/model';
import type {Job} from '../core/studio';
import {planDuo,recordedScene,type DuoEntry,type DuoScene} from '../core/duo';
import {RULES} from '../core/config';
import {SKILL_LABEL} from '../core/labels';
import {gradeOfScore} from '../core/grade';
import {Grade} from './pixel';
import {portraitUrl} from './Face';
import './duo.css';
import { openPair, pairDoorOpen } from './pair-door';
import { ROOM_ART, faceArt, standArt } from './new-art';

const names:Record<string,string>={...Object.fromEntries(roster.members.map(m=>[m.id,m.name.slice(1)])),T01:'승재',T02:'태건',T03:'도하',T20:'준희',나:'나'};
const speaker:Record<string,string>={승:'T01',태:'T02',도:'T03',준:'T20',나:'나'};
const img=(id:string,body=false)=>portraitUrl(body?standArt(id):faceArt(id));
const duoImg=(id:string,body:boolean,screen:ArtScreen|undefined)=>memberImg(img(id,body),body?'chest':'face',{screen});
const place=(d:DuoScene)=>d.context==='photo'||d.context==='field'?'tv':d.place.startsWith('녹음')?'record':
  d.place.startsWith('편집')||d.place.startsWith('사무')?'office':d.place.startsWith('숙소')?'dorm':d.place.includes('밤')?'night':'day';

function Lines({scene}:{scene:DuoScene}){
  const screen=useMemberScreen();
  return <div class="duo-lines" tabIndex={0} aria-label={scene.title}>
    {scene.lines.map(([k,line],i)=>{
      const id=speaker[k]??(names[k]?k:undefined);
      return id?<div key={i} class="duo-say">{id!=='나'&&<img {...duoImg(id,false,screen)} alt=""/>}
        <div><b>{names[id]}</b>{line}</div></div>:<p key={i}>{line}</p>;
    })}
  </div>;
}
function Pair({scene}:{scene:DuoScene}){
  const screen=useMemberScreen();
  const [a,b]=scene.pair;
  return <span class="duo-pair"><img alt="" {...duoImg(a,false,screen)}/>{names[a]} → {names[b]}<img alt="" {...duoImg(b,false,screen)}/></span>;
}
export function DuoHome({s,jobs,compact}:{s:GameState;jobs:Job[];compact?:boolean}){
  const screen=useMemberScreen();
  const scene=planDuo(s,jobs,RULES)?.scene;
  if(!scene)return null;
  if(compact)return <details class="duo" key={scene.id}>
    <summary><small>{scene.pair.map(id=>names[id]).join(' · ')}</small><strong>{scene.title}</strong></summary>
    <Lines scene={scene}/>
  </details>;
  const art=portraitUrl(routed(scene.id,s.minute) ?? ROOM_ART[place(scene)]!);
  return <details class="duo duo-home" key={scene.id}>
    <summary>
      <span class="duo-stage" style={{backgroundImage:'url('+art+')'}}>
        {scene.pair.map(id=><img key={id} alt={names[id]} {...duoImg(id,true,screen)}/>)}<span aria-hidden="true">•••</span>
      </span>
      <span class="duo-title"><small>{scene.place}</small><strong>{scene.title}</strong></span>
    </summary>
    <Lines scene={scene}/>
  </details>;
}
const grade=(n:number)=>gradeOfScore(n,RULES.notebook.skillGrade);
function Gains({entry}:{entry:DuoEntry}){
  return <>{entry.gains.map(({member,skill,before,regular,bonus})=>{
    const end=before+regular+bonus;
    return <div key={member+skill} class="duo-gain">
      <div>{names[member]} · {SKILL_LABEL[skill]} <strong>{before} → {end} {grade(before)!==grade(end)&&<> · <Grade g={grade(end)}/> ↑</>}</strong></div>
      <small>{regular!==0&&'일정 '+(regular>0?'+':'')+regular+'　'}<b>자발적 성장 +{bonus}</b></small>
    </div>;
  })}</>;
}
function RecordLine({entry}:{entry:DuoEntry}){
  const scene=recordedScene(entry);
  return <details class="duo duo-record">
    <summary>
      <span class="duo-title"><small>DAY {entry.day+1}　·　{scene.place}</small><strong>{scene.title}</strong></span>
    </summary>
    <Pair scene={scene}/><Gains entry={entry}/><Lines scene={scene}/>
  </details>;
}
export function DuoResult({s,event}:{s:GameState;event?:string}){
  const entries=s.duo?.filter(x=>event?x.event===event:x.day===s.day);
  return <>{entries?.map(entry=><Result key={entry.id} s={s} entry={entry}/>)}</>;
}
/** 상세의 「이 장면 다시 보기」: 수첩 기록과 같은 모양(두 사람 · 오른 실력 · 대사). 상태를 바꾸지 않음 */
export function DuoScript({entry}:{entry:DuoEntry}){
  const scene=recordedScene(entry);
  return <div class="duo duo-record">
    <span class="duo-title"><small>DAY {entry.day+1}　·　{scene.place}</small><strong>{scene.title}</strong></span>
    <Pair scene={scene}/><Gains entry={entry}/><Lines scene={scene}/>
  </div>;
}
function Result({s,entry}:{s:GameState;entry:DuoEntry}){
  const scene=recordedScene(entry);
  const [a,b]=scene.pair;
  return <div class="duo duo-result">
    <Pair scene={scene}/>
    {entry.discovered&&<div class="duo-found">새 관계 발견　·　{pairDoorOpen(s,a,b)?<button type="button" class="duo-door" data-pair-door={pairKey(a,b)}
      onClick={e=>{e.currentTarget.closest('dialog')?.close();openPair(pairKey(a,b))}}>{entry.discovered}　›</button>:entry.discovered}</div>}
    <Gains entry={entry}/>
    <details><summary>{scene.title}　·　대화 보기</summary><Lines scene={scene}/></details>
  </div>;
}
export function DuoBook({s,focus,pair}:{s:GameState;focus:string|null;pair?:string[]}){
  const items=s.duo?.filter(e=>(!focus||recordedScene(e).pair.includes(focus))&&(!pair||pair.every(id=>recordedScene(e).pair.includes(id as 'T01')))).reverse();
  if(!items?.length)return null;
  return <section class="duo-book">
    {items.filter(e=>e.discovered).map(e=>{
      const scene=recordedScene(e);
      const evidence=items.filter(x=>x.day<=e.day&&recordedScene(x).tag===e.discovered&&recordedScene(x).pair.join()===scene.pair.join());
      return <details class="duo duo-tag" key={e.id}>
        <summary><Pair scene={scene}/><span class="duo-found">{e.discovered}</span></summary>
        <small>DAY {e.day+1}에 발견한 관계</small>
        {evidence.map(x=><RecordLine key={x.id} entry={x}/>)}
      </details>;
    })}
    <details class="duo"><summary>함께한 순간　{items.length}</summary>
      {items.map(x=><RecordLine entry={x} key={x.id}/>)}
    </details>
  </section>;
}
