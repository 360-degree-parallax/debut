// PC3x 팬이 본 네 명: 이야기 비중만큼 넓은 기둥. 숫자 전체는 아래에서 올라오는 한 장(가로 탭)에.
import {crowdPoints} from '../../core/crowd';
import {useState} from 'preact/hooks';
import type {GameState} from '../../core/model';
import {R} from '../../game';
import {type AudienceDay,audience,share,totalMentions} from '../../core/audience';
import {pulseReadable,pulseView} from '../../core/feed';
import {fanArt} from '../../core/team-record';
import {tierNow} from '../../core/recognition-state';
import {recognitionText} from '../team-road-text';
import {isDebuted} from '../../core/notebook';
import {T,at,fill,num,signed,given,img,color,Back} from './common';

/** 인기 · 팬덤을 보이는 점수로(DEC-411) */
const shown=<D extends AudienceDay|undefined>(d:D):D=>d&&{...d,popularity:crowdPoints(d.popularity,'popularity',R),fandom:crowdPoints(d.fandom,'fandom',R)};

export function Fans({s,back,tab:first}:{s:GameState;back:()=>void;tab?:number}){
  const data=audience(s,R),row=shown(data.row);
  const prev=shown(s.audience?.days.find(x=>x.day===s.day-1));
  const [sheet,open]=useState<number|null>(first??null);
  const shares=s.members.map(m=>share(row,m.id)??0);
  const known=totalMentions(row)>0;
  const best=known?shares.indexOf(Math.max(...shares)):-1;
  // 비중만큼 넓게. 0%도 이름이 읽히는 너비는 남김
  const raw=shares.map(v=>known?Math.max(.12,v/100*.8+.2/s.members.length):1),sum=raw.reduce((a,b)=>a+b,0);
  const widths=raw.map(v=>993*v/sum);
  const followers=(row.readable?row.followers:row.fandom)??0,before=prev&&(row.readable?prev.followers:prev.fandom);
  const posts=pulseReadable(s,R)?pulseView(s,R,Infinity).filter(x=>x.kind==='fan'&&!x.scheduled&&x.text&&Math.floor(x.at/1440)===s.day).sort((a,b)=>b.likes+b.comments-a.likes-a.comments):[];
  const lit=best>=0?s.members[best]!:undefined;
  const about=lit?posts.filter(x=>x.text.includes(given(lit.name))):[];
  const say=(about.length?about:data.top?[data.top]:[]).slice(0,2);
  let x=0;
  return <div class="tr-page tr-fans" data-tr="fans">
    {s.members.map((m,i)=>{
      const w=widths[i]!,left=x;x+=w;
      const art=fanArt(m.id);
      return <div key={m.id} class={'tr-pillar'+(i===best?' is-lit':'')} data-pillar={m.id} style={{...at(left,0,w-3,459),'--c':color(m.id)}}>
        <i style={{background:img(art.art,art.pos)}}/>
        {i===best&&<span class="tr-heart" aria-hidden="true">♡</span>}
        <span class="tr-pillar-foot"><b>{given(m.name)}</b><em>{known?<>{num(shares[i]!)}<small>%</small></>:''}</em></span>
      </div>;
    })}
    {lit&&say.length>0&&<div class="tr-fansay" style={at(Math.min(993-340,Math.max(10,widths.slice(0,best).reduce((a,b)=>a+b,0)+20)),262,330)}>
      {say.map((p,i)=><p key={i} class="tr-say"><small>{p.author}</small>{p.text}</p>)}
    </div>}
    <i class="tr-fans-top"/>
    <Back back={back} title={T.fans.title}/>
    <div class="tr-goal" style={at(520,24,449)}>
      <p>{row.readable?T.fans.followers:T.fans.fandom} <b class="is-pink">{num(followers)}</b>{before!=null&&followers!==before&&<b> {signed(followers-before)}</b>}</p>
      <small>{fill(row.readable?T.fans.today:T.fans.opinion,{A:num(s.group.opinion),n:totalMentions(row)})}</small>
    </div>
    <button type="button" class="tr-btn is-thin" data-fans-open style={{left:'calc(var(--x)*300)',top:'calc(var(--y)*20)'}} onClick={()=>open(0)}>{T.fans.open}</button>
    {sheet!=null&&<FanSheet s={s} tab={sheet} pick={open} close={()=>open(null)}/>}
  </div>;
}

function FanSheet({s,tab,pick,close}:{s:GameState;tab:number;pick:(n:number)=>void;close:()=>void}){
  const {row:today,tags,top,incoming,topics,posts}=audience(s,R),row=shown(today);
  const prev=shown(s.audience?.days.find(x=>x.day===s.day-1));
  const history=[...(s.audience?.days??[]).filter(d=>d.day<s.day&&d.day>=s.day-6).map(d=>shown(d)),row];
  const [money,setMoney]=useState(false);
  const metric=row.readable?'followers' as const:'fandom' as const,label=row.readable?T.fans.followers:T.fans.fandom;
  const key=money?'balance' as const:metric,unit=money?'원':key==='fandom'?'점':'명';
  const values=history.flatMap(d=>{const v=d[key];return v==null?[]:[{v,day:d.day}]});
  const hi=Math.max(1,...values.map(p=>p.v)),lo=Math.min(0,...values.map(p=>p.v));
  const newcomers=incoming.official+incoming.member+incoming.fan,mentions=totalMentions(row);
  const delta=(n:number,old?:number)=>old==null?'—':signed(n-old);
  const rank=tierNow(s,R);
  return <div class="tr-sheet is-bottom" data-tr-sheet="fans" role="dialog" aria-label={T.fans.title}>
    <div class="tr-sheet-head"><div class="tr-tabs" role="tablist">{T.fans.tabs.map((name,i)=><button type="button" key={name} role="tab" aria-selected={tab===i} onClick={()=>pick(i)}>{name}</button>)}</div>
      <button type="button" onClick={close}>{T.fans.close}</button></div>
    <div class="tr-scroll aud" key={tab}>
      {tab===0&&<>
        <div class="tr-tiles">
          <div><small>대중 인기</small><b>{num(row.popularity)}</b><span>{delta(row.popularity,prev?.popularity)}</span></div>
          <div><small>팬덤 지수</small><b>{num(row.fandom)}</b><span>{delta(row.fandom,prev?.fandom)}</span></div>
          <div><small>팬 여론</small><b>{num(s.group.opinion)}</b><span>100점 기준</span></div>
          {row.fans!=null&&<div><small>현재 팀 팬 수</small><b>{num(row.fans)}</b><span>명</span></div>}
        </div>
        <p>{s.group.name}　·　{s.members.length}명　·　{isDebuted(s)?'활동 중':'데뷔 준비 중'}　·　인지 {rank+1} / {R.recognition.gates.length}단계</p>
        {s.naming?.fandomName&&<p>팬덤 이름　{s.naming.fandomName}</p>}
        <p class="tr-muted">{recognitionText(s)}</p>
      </>}
      {tab===1&&(row.readable&&mentions>0?<>
        <p class="tr-muted">언급 {mentions}건{prev?.readable?` · 전일비 ${signed(mentions-totalMentions(prev))}`:''}</p>
        {s.members.map(m=>{const n=share(row,m.id)!,old=share(prev,m.id);
          return <div class="tr-person" key={m.id}><strong>{m.name}</strong><i class="tr-bar"><i style={{width:n+'%',background:color(m.id)}}/></i><b>{n}%</b><span>{old==null?'—':signed(n-old)+'%p'}</span></div>})}
      </>:<p class="tr-muted">오늘 공개된 팬 글과 댓글, 게시판 제목에 멤버 이름이 아직 없어요.</p>)}
      {tab===2&&(row.readable?<>
        <p class="tr-muted">게시물 {posts}건 · 게시판 {topics}건</p>
        {topics>0&&<><div class="tr-stack-bar">{tags.map((v,i)=><i key={i} style={{flex:v,background:['#BAFFFC','#8d84a6','#FFB3B3'][i]}}/>)}</div>
          <p>{tags.map((v,i)=>`${['응원','기타','비판'][i]} ${Math.round(v/topics*100)}% · ${v}건`).join('　')}</p></>}
        {top&&<div class="tr-say is-fan"><b>오늘 반응 1위 · {top.author}</b><p>{top.text}</p><small>좋아요 {num(top.likes)}　댓글 {num(top.comments)}</small></div>}
        <p>처음 글을 쓴 팬 계정 {newcomers}개 (공식 글 인용 {incoming.official} · 멤버 글 인용 {incoming.member} · 그 외 {incoming.fan})</p>
        <p class="tr-muted">기록을 시작한 뒤 첫 게시물을 기준으로 집계해요. 이름은 팬 글·공개 댓글·게시판 제목마다 한 명당 한 번 세요. 게시판 반응은 같은 제목을 한 건으로 묶고, 분석·밈·정보는 기타에 포함해요.</p>
      </>:<p class="tr-muted">아직 팬 글을 볼 수 없어요.</p>)}
      {tab===3&&<>
        <div class="tr-tabs" role="group" aria-label="추이 항목">{[false,true].map(m=><button type="button" key={String(m)} aria-pressed={money===m} onClick={()=>setMoney(m)}>{m?'자금':label}</button>)}</div>
        <div class="tr-trend">{values.map(({v,day})=><div key={day}><span>{num(v)}{unit}</span><i style={{height:Math.max(4,(v-lo)/(hi-lo||1)*90)+'px'}}/><small>{day===s.day?'오늘':'DAY '+(day+1)}</small></div>)}</div>
        <p class="tr-muted">오늘은 현재까지, 지난날은 밤 마감까지 집계해요. 잔액은 고정비 차감 전이에요.</p>
      </>}
    </div>
  </div>;
}
