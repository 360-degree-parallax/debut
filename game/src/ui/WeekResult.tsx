// 평일 자동 진행 결과(09-handoff/weekly-ab.md §2-5) — HOME 결과 카드 한 장(2026-12-17 무트 확정 ①+③, 목업 week-3/4).
// 옛 팝업(주간 진행 결과 시트) · 업무마다 뜨던 결과 카드 · 「오늘의 정산 → 하루 마치기」를 이 카드 하나로 합친다.
// 연락 · 장면 · 사건은 시간을 잠깐 멈췄다가 답하면 버튼 없이 이어 가고(DayHand), 카드는 평일 끝(또는 더 갈 수 없을 때)에만 뜬다.
// 왼쪽: 이번 주 장면 한 장. 오른쪽: 기간 · 멈춘 이유 · 합계 3칸 · 멤버 변화(펼치면 날짜별 기록) · 버튼 하나.
// 값은 진행 직전 스냅숏(core/week-auto snap)과 지금 상태의 차이, 그리고 그 기간의 업무 결과 카드(s.results)만 쓴다.
import { crowdPoints } from '../core/crowd';
import {Grade} from './pixel';
import {gradeLabel} from './practice-result';
import {useState} from 'preact/hooks';
import type {GameState, ResultCard} from '../core/model';
import type {RunLog} from '../core/week-auto';
import {R} from '../game';
import {points} from '../core/points';
import {SKILL_LABEL} from '../core/labels';
import {won} from '../core/ledger';
import {GRADE_NAME} from '../core/judge';
import {workKinds} from '../core/work-receipt';
import {hasArt} from '../art';
import {MemberFace, portraitUrl} from './Face';
import {failed, kindOf} from './work-summary';
import {weekRange} from './week-run';
import './week-result.css';
import {ManagerUnlock} from './ManagerUnlock';
import {levelsOf,markLevels,riseSince,seenLevels} from './manager-unlock';
import {litLevels,riseStars,saveLit} from './manager-stars';
import {TEAM,fill} from './team-view';
import {WeekReaction,weekReactionReady} from './pulse/WeekReaction';
import EDITION from '../../data/edition-ui.json';
import { faceArt } from './new-art';

const STOP:Record<string,string>={
  weekend:'금요일까지 마쳤어요. 주말 일정을 확인해 주세요.',
  choice:'답이 필요한 일이 있어 잠깐 멈췄어요. 답하면 이어서 진행해요.',event:'진행 중 사건이 생겨 잠깐 멈췄어요. 답하면 이어서 진행해요.',
  mission:'이번 주 목표를 먼저 골라 주세요.',blocked:'일정을 그대로 진행할 수 없어 멈췄어요. 주간 일정을 확인해 주세요.',
  empty:'빈 날이 있어 멈췄어요.',limit:'잠깐 쉬었다가 이어서 진행해요.',
  unconfirmed:'평일 일정을 먼저 확정해 주세요.',tutorial:'첫 주 안내 중이에요.',
};
export function stopText(stop:string){return stop==='gate'?EDITION.stop:STOP[stop]??''}
/** 멈춘 이유별 버튼 한 개(카드를 닫고 홈에서 그 일을 함). 연락 · 사건으로 잠깐 멈춘 것은 카드 없이 스스로 이어 가므로 여기 없음 */
const NEXT:Record<string,string>={
  weekend:'주말 일정 정하기',mission:'이번 주 목표 고르기',blocked:'주간 일정 확인하기',empty:'주간 일정 확인하기',unconfirmed:'주간 일정 확인하기',
};

const DAYS='월화수목금토일';
const dayName=(d:number)=>DAYS[d%7]+'요일';
const RANK:Record<string,number>={great:3,success:2,fail:1,botch:0};
const rank=(c:ResultCard)=>RANK[c.roll?.grade??'']??1;
/** 결과 카드와 같은 장면 그림(WorkSummary WorkResult hero) */
function heroOf(c:ResultCard){
  const k=kindOf(c);
  return k==='field_shoot'?(failed(c)?'C07':'C03'):k==='pr_fan'?'C08':k==='ext_meeting'?'S06':k==='care_talk'?'H01':'H04';
}
const fmt1=(n:number)=>n.toLocaleString('ko-KR',{maximumFractionDigits:1});
const signed=(n:number)=>(n>0?'+':n<0?'−':'')+fmt1(Math.abs(n));

function Face({id}:{id:string}){
  const path=faceArt(id);
  return <span class="wk-face">{hasArt(path)?<img alt="" src={portraitUrl(path)}/>:<MemberFace id={id} size={24}/>}</span>;
}

export function WeekResult({s,log,close}:{s:GameState;log:RunLog;close:()=>void}){
  const [open,setOpen]=useState(false);
  // 매니저 능력이 올랐으면(DEC-201): 열리는 답이 있으면 확인 뒤 한 장, 없으면 결과 줄 한 줄만
  const [rise]=useState(()=>riseSince(seenLevels(s),levelsOf(s)));
  const [unlock,showUnlock]=useState(false);
  // 지금까지 켠 별도 오늘 날짜로 다시 적음(새 게임에 옛 기록이 남지 않게)
  const done=()=>{markLevels(s);saveLit(s,litLevels(s));close();};
  // DEC-199: 한 주를 마친 카드에서만, 읽을 반응이 있을 때 팬 반응 한 장을 먼저 보여 준다
  const [reaction,showReaction]=useState(false);
  const goOn=()=>riseStars(s,rise).length?showUnlock(true):done();
  const {cards,first,last}=weekRange(s,log);
  const works=cards.filter(c=>kindOf(c));
  const best=works.reduce<ResultCard|undefined>((b,c)=>!b||rank(c)>rank(b)?c:b,undefined);
  const rows=s.members.flatMap(m=>{
    const b=log.before.members[m.id];
    if(!b)return [];
    // 반 단계 등급이 바뀐 능력은 빠지지 않게 앞에
    const all=(Object.keys(SKILL_LABEL) as (keyof typeof SKILL_LABEL)[])
      .map(k=>{const now=points(m.skills[k],R),was=points(b.skills[k]??m.skills[k],R),from=gradeLabel(was),to=gradeLabel(now);
        return {label:SKILL_LABEL[k] as string,d:now-was,...(from!==to?{step:[from,to] as const}:{})} as {label:string;d:number;step?:readonly [string,string]}})
      .filter(x=>x.d).sort((a,b)=>Number(!!b.step)-Number(!!a.step)||Math.abs(b.d)-Math.abs(a.d));
    const items=all.slice(0,Math.max(2,all.filter(x=>x.step).length));
    const stamina=Math.round(m.state.stamina-b.stamina);
    if(items.length<2&&stamina)items.push({label:'체력',d:stamina});
    return [{m,items}];
  });
  const money=s.company.balance-log.before.balance;
  const fanFrom=crowdPoints(log.before.fandom,'fandom',R), fanTo=crowdPoints(s.group.fandom,'fandom',R);
  const label=NEXT[log.stop]??'확인';
  return <section class="ws result-wide wk-result" aria-label="이번 주 평일 결과">
    <div class="ws-head"><h2>이번 주 평일 결과</h2>
      <small>DAY {first+1}{last>first?'–'+(last+1):''} · {DAYS[first%7]}{last>first?'–'+DAYS[last%7]:''}</small></div>
    <div class="ws-scene" style={{backgroundImage:'url('+portraitUrl('activity-cards/'+(best?heroOf(best):'H04')+'.webp')+')'}}>
      {best&&<span class="wk-tag">이번 주 장면 · {dayName(best.day)} {workKinds[kindOf(best)!]}</span>}
    </div>
    <div class="result-copy">
      <p class="wk-stop">{stopText(log.stop)}</p>
      <dl class="wk-total">
        <div><dt>자금</dt><dd>{won(money,true)}</dd></div>
        <div><dt>팬덤</dt><dd>{signed(fanTo-fanFrom)}<small>{fmt1(fanFrom)} → {fmt1(fanTo)}</small></dd></div>
        <div><dt>업무</dt><dd>{cards.length}건</dd></div>
      </dl>
      {rise.raised.length>0&&!rise.answers.length&&<p class="wk-stop wk-manager">{fill(TEAM.office.levelLine,{name:rise.raised.map(x=>x.name+' '+fill(TEAM.office.level,{n:x.level})).join(' · ')})}</p>}
      <div class="wk-members">
        <button class="wk-more" aria-expanded={open} onClick={()=>setOpen(!open)}>
          <span>멤버 변화</span><b>{open?'접기':'자세히'}<i aria-hidden="true">{open?'⌃':'⌄'}</i></b></button>
        <ul>{rows.map(({m,items})=><li key={m.id}><Face id={m.id}/><strong>{m.name}</strong>
          <span>{items.length?items.map(x=><em key={x.label} class={x.d<0?'wk-down':''}>{x.label} {x.step&&<><Grade g={x.step[0]}/> → <Grade g={x.step[1]}/> </>}<b>{signed(x.d)}</b></em>):<em>변화 없음</em>}</span></li>)}</ul>
        {open&&<><p class="wk-log-head">날짜별 기록 {cards.length}건</p>
          <ol class="wk-log">{cards.map(c=><li key={c.id}>
            <small>{DAYS[c.day%7]} {c.minute<13*60?'오전':'오후'}</small><span>{c.title}{c.id.includes(':free_time.')&&<details style={{whiteSpace:'pre-line',lineHeight:1.5}}><summary>각자 한 일</summary>{c.text}</details>}{c.roll?.review&&<details style={{whiteSpace:'normal',lineHeight:1.5}}>
              <summary style={{cursor:'pointer'}}>판정과 후속 조치</summary>
              {c.roll.review.map((line,i)=><div key={i}>{line}</div>)}
            </details>}</span>
            <b class={c.roll&&!failed(c)?'wk-good':''}>{c.roll?GRADE_NAME[c.roll.grade]:'완료'}</b></li>)}</ol></>}
      </div>
    </div>
    {reaction&&!unlock&&<WeekReaction s={s} next={()=>{showReaction(false);goOn();}}/>}
    {unlock&&<ManagerUnlock s={s} rise={rise} done={done}/>}
    <div class="ws-actions"><button class="ws-go" onClick={()=>log.stop==='weekend'&&weekReactionReady(s)?showReaction(true):goOn()}>{label}<i aria-hidden="true">›</i></button></div>
  </section>;
}
