import {useState} from 'preact/hooks';
import type {GameState} from '../core/model';
import {RULES} from '../core/config';
import {audience,share,totalMentions} from '../core/audience';
import './night-audience.css';

const num=(v:number)=>v.toLocaleString('ko-KR',{maximumFractionDigits:1});
const signed=(n:number)=>(n>0?'+':'')+num(n);
const colors:Record<string,string>={T01:'#83afff',T02:'#ff908d',T03:'#ffda65',T20:'#c5a6ff'};

export function NightAudience({s}:{s:GameState}){
 const {row,tags,top,incoming,topics,posts}=audience(s,RULES);
 const prev=s.audience?.days.find(x=>x.day===s.day-1);
 const history=[...(s.audience?.days??[]).filter(d=>d.day<s.day&&d.day>=s.day-6),row];
 const [money,setMoney]=useState(false);
 const metric=row.fans!=null?'fans':row.readable?'followers':'fandom';
 const label=metric==='fans'?'팀 팬 수':metric==='followers'?'팔로워':'팬덤 지수';
 const key=money?'balance':metric;
 const values=history.flatMap(d=>{const v=d[key];return v==null?[]:[{v,day:d.day}]});
 const lo=Math.min(...values.map(p=>p.v)),hi=Math.max(...values.map(p=>p.v));
 const pts=values.map(({v,day})=>({day,x:5+(6+day-s.day)*50,y:hi===lo?30:52-(v-lo)/(hi-lo)*44}));
 const before=prev?.[key],current=row[key]!,unit=money?'원':key==='fandom'?'점':'명';
 const changes=before==null?'첫 기록':signed(current-before)+unit;
 const mentions=totalMentions(row);
 const newcomers=incoming.official+incoming.member+incoming.fan;
 const latest=s.reports?.at(-1);
 const delta=(n:number,old?:number)=>old==null?'—':signed(n-old);
 return <section class="aud" aria-label="오늘의 외부 반응">
  {row.readable&&<div class="aud-follow"><span>{label}</span><b>{num(row[metric]!)}명</b>
    <span>{prev?.[metric]==null?'첫 기록':'전일 대비 '+signed(row[metric]!-prev[metric])+'명'}</span></div>}
  <div class="aud-totals">
    <div>대중 인기<b>{num(row.popularity)}</b>{delta(row.popularity,prev?.popularity)}</div>
    <div>팬덤 지수<b>{num(row.fandom)}</b>{delta(row.fandom,prev?.fandom)}</div>
    <div>팬 여론<b>{num(s.group.opinion)}</b>100점 기준</div>
  </div>
  {row.readable&&<>
   <div class="aud-head"><h3>멤버별 화제성</h3><small>언급 {mentions}건{prev?.readable?` · 전일비 ${signed(mentions-totalMentions(prev))}`:''}</small></div>
   {mentions>0?<><div class="aud-person"><small>멤버</small><small>언급 비중</small><small>오늘</small><small>전일비</small></div>
   {s.members.map(m=>{
     const n=share(row,m.id)!,old=share(prev,m.id);
     return <div class="aud-person" key={m.id}><strong>{m.name}</strong>
       <div class="aud-track"><i style={{width:n+'%',background:colors[m.id]??'currentColor'}}/></div>
       <b>{n}%</b><span>{old==null?'—':signed(n-old)+'%p'}</span></div>
   })}</>:<small>오늘 공개된 팬 글과 댓글, 게시판 제목에 멤버 이름이 아직 없어요.</small>}
   <div class="aud-head"><h3>PULSE 반응</h3><small>게시물 {posts}건 · 게시판 {topics}건</small></div>
   {topics>0&&<><div class="aud-track aud-stack">{tags.map((v,i)=><i key={i} style={{flex:v,background:['#77d8be','#999aa8','#ff888b'][i]}}/>)}</div>
     <div class="aud-axis">{tags.map((v,i)=><span key={i}>{['응원','기타','비판'][i]} {Math.round(v/topics*100)}% · {v}건</span>)}</div></>}
   {top&&<div class="aud-post"><b>오늘 반응 1위 · {top.author}</b><p>{top.text}</p><small>좋아요 {num(top.likes)}　댓글 {num(top.comments)}</small></div>}
   <details><summary>처음 글을 쓴 팬 계정　{newcomers}개</summary>
    <small>공식 글 인용 {incoming.official} · 멤버 글 인용 {incoming.member} · 그 외 {incoming.fan}</small>
    <small>기록을 시작한 뒤 첫 게시물을 기준으로 집계해요. 이름은 팬 글·공개 댓글·게시판 제목마다 한 명당 한 번 세요. 게시판 반응은 같은 제목을 한 건으로 묶고, 분석·밈·정보는 기타에 포함해요.</small>
   </details>
  </>}
  <div class="aud-history">
    <div class="aud-head"><h4>최근 7일 추이</h4><div role="group" aria-label="추이 항목">{[false,true].map(m=><button key={String(m)} type="button" aria-pressed={money===m} onClick={()=>setMoney(m)}>{m?'자금':label}</button>)}</div></div>
    <div class="aud-value"><b>{num(current)}{unit}</b><span>{before==null?'':money?'전일 대비 ':key==='fandom'?'전일 대비 ':'순증감 '}{changes}</span></div>
    <svg viewBox="0 0 310 62" role="img" aria-label={values.map(v=>'DAY '+(v.day+1)+' '+num(v.v)+unit).join(', ')}>
      {[8,30,52].map(y=><path key={y} stroke="currentColor" opacity=".14" d={'M5 '+y+'h300'}/>)}
      {pts.map(({day,x,y},i)=>{const p=pts[i-1];return <g key={day}>
        {p&&day===p.day+1&&<line x1={p.x} y1={p.y} x2={x} y2={y} stroke="currentColor" stroke-width="2"/>}
        <circle cx={x} cy={y} r={day===s.day?4:2.7} fill={day===s.day?'var(--orange)':'currentColor'}/>
      </g>})}
    </svg>
    <div class="aud-axis">{Array.from({length:7},(_,i)=><span key={i}>{i===6?'오늘':s.day+i<6?'':s.day+i-5}</span>)}</div>
    <details><summary>날짜별 {money?'잔액':label}</summary>
     {values.map(({day,v})=><div key={day} class="ws-row"><span>DAY {day+1}</span><b>{num(v)}{unit}</b></div>)}
     <small>오늘은 현재까지, 지난날은 밤 마감까지 집계해요. 잔액은 고정비 차감 전이에요.</small>
    </details>
  </div>
  {latest?.ceo.reply&&<details><summary>최근 대표 평가 · {latest.month}개월 차</summary><p>{latest.ceo.reply}</p></details>}
 </section>
}
