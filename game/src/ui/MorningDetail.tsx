// 아침 포토카드(DEC-338, 2026-12-25 사용자 승인 시안): 고른 카드 = 매니저가 가는 곳. 오전 한 곳 · 오후 한 곳을 고르고 「하루 시작」.
// 처음부터 한 장씩 골라져 있어 한 번이면 된다. 능력치 숫자는 월요일에만 있고 여기서는 관계(신뢰도 · 호감도 · 호흡)만 보인다.
// 규칙은 core/morning-card.ts · morning-detail.ts. 자리는 화면 크기를 재서 정한다(cardLayout).
import type {ComponentChildren} from 'preact';
import {useCallback,useLayoutEffect,useMemo,useRef,useState} from 'preact/hooks';
import HOME from '../../data/home-a.json';
import {R} from '../game';
import {pairKey,type GameState} from '../core/model';
import {draft} from '../core/studio';
import {lights} from '../core/day-flow';
import {FOCI,FOCUS_LABEL,type Focus} from '../core/week-blocks';
import {picksNow,setPair,setLesson,setPick,setSolo,setWay,visitRooms,type HalfDetail} from '../core/morning-detail';
import {CARD_TEXT,dayCards,type HalfCards,type PhotoCard} from '../core/morning-card';
import {REL_LABEL} from '../core/labels';
import {PAIR_TEXT,memoOf,pairMorning,setPairWay} from '../core/pair-practice';
import {promiseDay,SEEN} from '../core/seen';
import {morningPromise} from '../core/seen-night';
import {weekendInvite} from '../core/weekend';
import {dayJobs,timetable,type Half} from '../core/week-grid';
import {MemberScreen,standing,type Standing} from './member-art';
import {PX_FACES,TILES} from './pixel';
import {FaceCrop} from './DayParts';
import {portraitUrl,cssUrl} from './Face';
import {placeArt} from './DayArc';
import {bustsOf} from './day-arc-art';
import {clockOf} from './day-arc-view';
import {MenuButton} from './SunHome';
import {ReadyBadge} from './ReadyRing';
import {StaminaRing} from './stamina-ring';
import {SwapAll,SwapPage} from './MorningSwap';
import {ExitWatch,SignLine} from './ExitWatch';
import {newSigns,seeSign} from '../core/exit-watch';
import {MorningWeek} from './MorningWeek';
import {requestLinkRoom,useShellRequest} from './shell-nav';
import {INVITE_ROOM} from './InviteTalk';
import {useBack} from './navigation';
import {THEME_TEXT} from '../core/week-theme';
import {Sheet} from './kit';
import {Face,UI,given,say} from './week-lights';
import {startMorning} from './week-run';
import {useHomeChips} from './home-chips';
import {useBox} from './use-box';
import {DialNames,useDial} from './DayDial';
import {DIAL,clamp,eveArt,eveText,mix} from './day-dial-view';
import {arcOf,cardLayout,type Box,type Layout} from './morning-card-layout';
import './day-arc.css';
import './morning-detail.css';

type Run=(f:(x:GameState)=>void)=>void;
type Set=(f:(x:GameState)=>string)=>void;
const T=UI.morning,FRI=HOME.friday;
/** 연습 칸의 방: 오전은 연습실, 오후는 작은 연습실. 둘이 부르는 짝은 녹음실 */
const ROOM={eve:'scene/portrait/practice-small.webp',am:'scene/portrait/practice-room.webp',pm:'scene/portrait/practice-small.webp',sing:'scene/portrait/recording-booth.webp'} as const;
const roomOf=(h:HalfCards|undefined,c?:PhotoCard):string=>{
  const d=h?.detail,j=d?.job;
  if(!h||!j||h.place!=='practice'||h.kind==='none'||d.kind==='content')return placeArt(j?.task,j?.approach,840,h?.half).img;
  return cssUrl(d.kind==='duo'&&(c?.focus==='vocal'||c?.focus==='rap')?ROOM.sing:ROOM[h.half]);
};
const busts=(ids:readonly string[])=>(bustsOf([...ids])??[]).map(b=>standing(b,'home')).filter((x):x is Standing=>!!x);

function Strip({s}:{s:GameState}){
  const meet=promiseDay(s); // LINK에서 잡은 약속(#368). 추천은 그대로 두고 표시만 한다
  const w=draft(s,R),fixed=(d:number)=>dayJobs(w,d).some(j=>j.company||j.card); // 회사 일정 · 잡힌 약속이 있는 날만 이름까지
  return <ol class="md-week" aria-label={T.week}>{lights(s,R,w).map((d,i)=><li key={d.label} class={'is-'+d.state+(fixed(i)&&d.state==='next'?' is-company':'')} data-promise-day={i===meet?'':undefined} aria-current={d.state==='today'?'date':undefined}><b>{d.label}</b> <span>{i===meet?SEEN.promise.mark:d.name}</span></li>)}</ol>;
}
export function MorningDetail({s,run,goRoom,note}:{s:GameState;run:Run;goRoom:(room:string)=>void;/** 어젯밤 답 · 바꾼 연습에서 온 한 줄. 약속이 있으면 약속이 먼저 */note?:string}){
  const [error,setError]=useState('');
  const [swap,setSwap]=useState<Half|null>(null),[all,setAll]=useState(false),[each,setEach]=useState<Half|null>(null);
  // 이탈 신호: 줄을 누르면 「요즘 ○○」, 거기서 챙기기로
  const [watch,setWatch]=useState(''),[care,setCare]=useState(false);
  const look=(id:string)=>{setError('');setWatch(id);run(x=>seeSign(x,id))};
  const once=useRef(0),{ref,box}=useBox<HTMLElement>(),names=useRef<(HTMLElement|null)[]>([]);
  // 시계 판(DEC-486): 한 번 돌리면 오후 · 저녁. 보기만 하고, 하루는 「하루 시작」으로만 간다
  const lay=useRef<{L:Layout;whole:boolean;at:number}|null>(null);
  const {ref:hold,el:turn,at,go}=useDial<HTMLElement>({now:0,max:1,paint:u=>{const v=lay.current;if(v&&turn.current)paintTurn(turn.current,names.current,v.L,v.whole,v.at,u)}});
  const both=useCallback((el:HTMLElement|null)=>{ref(el);hold(el)},[ref,hold]);
  // 전체 메뉴 「주간표」: 밤과 같은 주간표를 보기만 하고, 뒤로 가면 아침으로
  const [week,setWeek]=useState(false);
  useShellRequest(['weekly'],()=>{setSwap(null);setAll(false);setEach(null);setWatch('');setCare(false);setWeek(true)});
  useBack('today',week?()=>setWeek(false):undefined,2);
  const w=draft(s,R),promise=morningPromise(s,R),invite=weekendInvite(s,R); // 금요일: 주말 약속에 답한 뒤에 하루를 시작한다
  const vow=promise?.room===undefined?undefined:visitRooms(s,w,R)[promise.room]?.ids;
  const key=s.day+JSON.stringify([w.jobs,w.detail,vow]);
  const {list,picks}=useMemo(()=>{
    const first=dayCards(s,w,R),picks=picksNow(s,w,R,first,vow);
    return {list:dayCards(s,w,R,picks),picks};
  },[key]);
  const set:Set=f=>{let e='';run(x=>{e=f(x)});setError(e)};
  const start=()=>{
    if(once.current===s.day+1)return; // 같은 날 두 번 누름
    once.current=s.day+1;setError('');
    startMorning(run,picks,e=>{once.current=0;setError(e)});
  };
  const chips=useHomeChips(s,goRoom,run).slice(0,1);
  if(week)return <MorningWeek s={s} run={run} back={()=>setWeek(false)}/>;
  const leave=()=>{setCare(false);setWatch('')};
  if(watch&&care)return <SwapAll s={s} set={set} care={watch} back={()=>setCare(false)} done={leave}/>;
  if(watch)return <ExitWatch s={s} id={watch} pick={look} care={()=>setCare(true)} close={leave}/>;
  if(all)return <SwapAll s={s} set={set} back={()=>setAll(false)}/>;
  const detailOf=(half:Half)=>list.find(h=>h.half===half)?.detail;
  // 「바꾸기」는 새 한 장(DEC-379). 종목 창은 그 위에 열리고 닫으면 그 장으로 돌아온다
  if(swap)return <MemberScreen.Provider value="home">
    <SwapPage s={s} half={swap} set={set} all={()=>{setSwap(null);setAll(true)}} close={()=>setSwap(null)} detail={detailOf(swap)} focus={()=>setEach(swap)} way={id=>set(x=>setWay(x,R,swap,id))}>
      {each&&<FocusSheet s={s} d={detailOf(each)} half={each} set={set} close={()=>setEach(null)}/>}
    </SwapPage>
  </MemberScreen.Provider>;
  const table=timetable(w.jobs,R),clock=(half:Half)=>clockOf((()=>{const c=table.find(x=>x.half===half)?.job.company?.time.match(/^(\d{1,2}):(\d{2})/);return c?+c[1]!+ +c[2]!/60:(R.dayStartMinute+(half==='am'?0:R.hand.slotMinutes.am+(half==='eve'?R.hand.slotMinutes.pm:0)))/60})());
  // 약속한 방에 오전에도 오후에도 가지 않으면 알려 준다
  const away=!!vow&&!Object.values(picks).includes(vow.join('|')),line=away?SEEN.promise.miss:promise?.line??(invite?say(FRI.line,{이름:invite.name}):note);
  // 차례: 오류 · 약속 · 이탈 신호 · 어젯밤 한 줄
  const signs=error||away||promise?.line||invite?[]:newSigns(s);
  const L=box&&cardLayout(box.w,box.h);
  // 오전에 시작해 오후까지 이어지는 일 하나만 한 장으로. 넷이 함께하는 날도 오전 · 오후로 나눔(DEC-407)
  const am=list.find(h=>h.half==='am'),pm=list.find(h=>h.half==='pm'),eve=list.find(h=>h.half==='eve'),whole=!!am&&!!pm&&am.kind!=='pick'&&pm.kind!=='pick'&&am.name===pm.name&&!table.some(r=>r.half==='pm'),shown=whole?[am]:[...(am?[am]:[]),...(pm?[pm]:[])];
  // 저녁은 주간표에 넣은 일정이 있으면 그 카드, 없으면 약속이나 쉬는 저녁
  const slots=[...(whole?[{j:0,label:DIAL.slot.day}]:[{j:0,label:DIAL.slot.am},{j:1,label:DIAL.slot.pm}]),{j:2,label:DIAL.slot.eve}];
  lay.current=L?{L,whole,at}:null;
  return <MemberScreen.Provider value="home"><section ref={both} class="arc md" data-morning="cards" data-dial={at} style={L?{'--k':L.k}:undefined}>
    {L&&<>
      <Scene L={L} list={list} whole={whole}/>
      <Strip s={s}/>
      <div class="md-top"><ReadyBadge s={s}/>{chips.map(c=><button key={c.key} type="button" class="md-chip" data-chip={c.kind} onClick={c.open}><span>{c.short}</span></button>)}<MenuButton s={s}/></div>
      {signs.length?<SignLine s={s} signs={signs} open={()=>look(signs[0]!.id)}/>:(error||line)&&<p class="md-line" role={error?'alert':undefined} data-promise={!error&&promise?'':undefined} data-note={!error&&!promise&&!invite&&note?'':undefined} data-promise-miss={away&&!error?'':undefined}>{error||line}</p>}
      {shown.map(h=>{const d=(h.half==='pm'?1:0)-at;return <Seat key={h.half} j={h.half==='pm'?1:0} left={d===0||whole}>
        <HalfView s={s} h={h} at={whole?at?L.am:L.day:d===1?L.pm:L.am} L={L} time={clock(h.half)} pick={picks[h.half]} vow={vow} change={!!promise?.change}
          choose={id=>set(x=>setPick(x,R,h.half,id))} set={set} swap={()=>setSwap(h.half)}/></Seat>})}
      <Seat j={2}>{eve?<HalfView s={s} h={eve} at={L.pm} L={L} time={clock('eve')} pick={picks.eve} vow={vow} change={!!promise?.change}
        choose={id=>set(x=>setPick(x,R,'eve',id))} set={set} swap={()=>setSwap('eve')}/>:<EveHalf s={s} L={L}/>}</Seat>
      <DialNames names={slots} at={at} min={0} max={1} span={2} go={go} refs={names}/>
      <Stamina s={s} L={L} key={'stamina'+L.w+':'+s.day+':'+at}/>
      {invite?<button type="button" class="md-go is-invite" data-morning-invite onClick={()=>requestLinkRoom(INVITE_ROOM)}>{FRI.go}</button>
        :<button type="button" class="md-go" data-morning-start onClick={start}>{T.start}</button>}
    </>}
  </section></MemberScreen.Provider>;
}

/** 오전 칸 아래 빈자리: 네 멤버의 지금 체력(270도 호 + SD 얼굴, 숫자는 원 아래). 표시만. 오전 글이 길면 간격 → 크기 순으로 줄인다 */
function Stamina({s,L}:{s:GameState;L:Layout}){
  const n=s.members.length,ref=useRef<HTMLUListElement>(null);
  // 오른쪽 끝 = 가운데 사선의 아래 끝 앞
  const end=L.mid-L.slant-8*L.k,[fit,setFit]=useState({d:41*L.k,gap:10*L.k});
  useLayoutEffect(()=>{
    const act=ref.current?.parentElement?.querySelector<HTMLElement>('[data-left] .md-act');
    const room=end-(act?act.offsetLeft+act.offsetWidth:L.am.x)-8*L.k,d=Math.min(41*L.k,(room-2*(n-1))/n),gap=Math.max(2,Math.min(10*L.k,(room-d*n)/Math.max(1,n-1)));
    if(Math.abs(d-fit.d)>.5||Math.abs(gap-fit.gap)>.5)setFit({d,gap});
  });
  const {d,gap}=fit,k=Math.max(1,L.k);
  return <ul ref={ref} class="md-stamina" style={{right:L.w-end+'px',gap:gap+'px'}}>{s.members.map(m=>{
    const v=Math.round(m.state.stamina),low=v<R.studio.lowStamina;
    return <li key={m.id} data-stamina={m.id} data-low={low?'':undefined} role="img" aria-label={say(CARD_TEXT.stamina,{이름:given(s,m.id),n:v})} style={{width:d+'px'}}><StaminaRing id={m.id} v={v} low={low} d={d} k={k}/></li>;
  })}</ul>;
}

/** 하늘 · 눈금 띠 · 해 · 세 칸의 방. 자리는 paintTurn이 정한다 */
function Scene({L,list,whole}:{L:Layout;list:HalfCards[];whole:boolean}){
  const room=(half:Half)=>roomOf(list.find(x=>x.half===half));
  const rooms:[number,string,string][]=[[0,'am',room('am')],...(whole?[]:[[1,'pm',room('pm')] as [number,string,string]]),[2,'eve',list.some(x=>x.half==='eve')?room('eve'):cssUrl(eveArt())]];
  return <div class="md-scene" aria-hidden="true">
    <i class="md-dusk"/>
    {rooms.map(([j,key,art])=><i key={key} class={'md-dome is-'+key} data-dome={j}><b style={{backgroundImage:art}}/></i>)}
    <svg viewBox={`0 0 ${L.w} ${L.h}`}><path class="md-rim"/><path class="md-inner"/><path class="md-tick"/><path class="md-tick big"/><path class="md-road"/><path class="md-seam"/><path class="md-seam"/></svg>
    <i class="md-sun"/>
  </div>;
}
/** 돌아가는 칸 하나. left = 지금 왼쪽에 앉은 칸 */
const Seat=({j,left,children}:{j:number;left?:boolean;children:ComponentChildren})=><div class="md-seat" data-seat={j} data-left={left?'':undefined}>{children}</div>;
/** u(0 = 오전 · 오후, 1 = 오후 · 저녁)에 맞춰 방 · 눈금 · 이름 · 카드 줄을 옮긴다 */
function paintTurn(el:HTMLElement,names:(HTMLElement|null)[],L:Layout,whole:boolean,at:number,u:number){
  const a=arcOf(L.w,L.h),{w,h}=L,S=Math.max(L.mid,w-L.mid)+2*L.slant,t=RIM_MD*L.k,x0=L.am.x,gap=L.pm.x-L.am.x;
  const pos=(d:number)=>d<0?x0+d*S:d<=1?x0+d*gap:L.pm.x+(d-1)*S,seam=(j:number)=>L.mid+(j-u)*S; // j칸과 다음 칸 사이의 선
  for(const e of el.querySelectorAll<HTMLElement>('[data-seat]')){
    const j=+e.dataset.seat!,long=whole&&j===0,d=j-u,d0=j-at,off=long?false:d<=-.98||d>=1.98;
    e.style.display=off?'none':'';
    e.style.transform=Math.abs(u-at)<.001?'':`translateX(${(pos(d)-(d0<0?x0:d0>1?L.pm.x:pos(d0))).toFixed(1)}px)`;
  }
  for(const e of el.querySelectorAll<HTMLElement>('[data-dome]')){
    const j=+e.dataset.dome!,from=j?Math.max(0,Math.min(w,seam(j-1))):0,to=Math.max(0,Math.min(w,seam(whole&&j===0?1:j))),hide=to-from<1;
    e.style.visibility=hide?'hidden':'';
    if(hide)continue;
    const left=Math.max(0,from-L.slant);
    e.style.left=left+'px';e.style.width=to-left+'px';e.style.clipPath=a.clip(from,to,left,L.slant);
  }
  const line=(c:string,d:string)=>el.querySelector(c)?.setAttribute('d',d),edge=(y0:number)=>Array.from({length:31},(_,i)=>`${(w*i/30).toFixed(1)} ${(a.y(w*i/30)+y0).toFixed(1)}`);
  line('.md-road',a.road);line('.md-inner','M'+edge(t).join('L'));line('.md-rim','M'+edge(0).join('L')+'L'+edge(t).reverse().join('L')+'Z');
  const seams=el.querySelectorAll('.md-seam');
  for(const [i,j] of [whole?1:0,1].entries()){const x=seam(j);seams[i]?.setAttribute('d',x>0&&x<w&&!(whole&&i)?`M${x} ${a.y(x)}L${x-L.slant} ${h}`:'')}
  // 이름: 앞에 있는 두 칸은 제 칸 위에, 다음 칸과 지난 칸은 양 끝에
  const js=whole?[0,2]:[0,1,2],side=46*L.k,mid1=L.mid/2,mid2=(L.mid+w)/2;
  const nameX=(d:number)=>d<=-1?side+(d+1)*S:d<0?mix(mid1,side,-d):d<=1?mix(mid1,mid2,d):mix(mid2,w-side,Math.min(1,d-1));
  const xs=js.map(j=>whole&&j===0?mix(w/2,mid1,u):nameX(j-u));
  js.forEach((_,i)=>{const e=names[i];if(!e)return;const x=xs[i]!,s=Math.atan((a.y(x+1)-a.y(x-1))/2);
    e.style.left=x+'px';e.style.top=a.y(x)+t/2+'px';e.style.visibility=x<side*.4||x>w-side*.4?'hidden':'';(e.firstElementChild as HTMLElement).style.transform=`rotate(${s}rad)`});
  // 저녁은 오후로 넘겼을 때만 보인다. 넘기기 전에는 「›」만 남긴다
  const eve=names[js.indexOf(2)]?.querySelector('b');if(eve)eve.style.opacity=String(clamp(u*2-.6));
  let big='',small='';
  const n=S/12;
  for(let i=Math.floor((u*S-L.mid)/n)-1;;i++){
    const x=L.mid+i*n-u*S;
    if(x>w)break;
    if(x<0||xs.some(v=>Math.abs(v-x)<30*L.k))continue;
    const b=i%12===0,y=a.y(x),d=`M${x.toFixed(1)} ${(y+3*L.k).toFixed(1)}L${x.toFixed(1)} ${(y+t*(b?.86:.42)).toFixed(1)}`;
    if(b)big+=d;else small+=d;
  }
  line('.md-tick',small);line('.md-tick.big',big);
  const sun=el.querySelector<HTMLElement>('.md-sun'),sx=w*(.2+.42*u);
  if(sun){sun.style.left=sx+'px';sun.style.top=a.y(sx)+'px'}
  const dusk=el.querySelector<HTMLElement>('.md-dusk');if(dusk)dusk.style.opacity=String(.75*u);
}
const RIM_MD=22;
/** 일정이 없는 저녁: 약속이 있으면 그 사람, 없으면 쉬는 저녁 */
function EveHalf({s,L}:{s:GameState;L:Layout}){
  const v=eveText(s,R),c:PhotoCard={id:'',who:v.id?[v.id]:s.members.map(m=>m.id),room:[],name:v.id?v.sub:v.name,task:'',gain:false,from:0,to:0};
  return <div class="md-half is-eve" data-half="eve" data-kind={v.id?'meet':'open'}>
    <Card s={s} c={c} b={L.cards(L.pm,1,0,false,0)[0]!} L={L} on kind="rest" art={cssUrl(eveArt())} vowed={false} choose={()=>{}}/>
    <p class="md-act" style={{left:L.pm.x+'px'}}><time>{DIAL.slot.eve} {DIAL.time}</time><b>{v.id?v.name:v.sub}</b></p>
  </div>;
}

function HalfView({s,h,at,L,time,pick,vow,change,choose,set,swap}:{s:GameState;h:HalfCards;at:Box;L:Layout;time:string;pick?:string;vow?:readonly string[];change:boolean;choose:(id:string)=>void;set:Set;swap:()=>void}){
  const own=pairMorning(s,R),P=PAIR_TEXT.ui,fixed=h.detail.kind==='company';
  // 쉬는 칸도 그날의 사람을 한 장으로 보여 준다. 매니저는 가지 않는다
  const rest:PhotoCard|undefined=h.cards.length||!h.detail.job?undefined:{id:'',who:s.members.map(m=>m.id),room:[],name:h.name,task:h.detail.job.task,gain:false,from:0,to:0};
  const cards=rest?[rest]:h.cards,on=h.kind==='pick'?Math.max(0,cards.findIndex(c=>c.id===pick)):0,now=cards[on];
  const ways=h.half==='am'&&own&&now&&own.key===pairKey(now.who[0]!,now.who[1]!)&&h.detail.kind==='duo';
  const boxes=L.cards(at,cards.length,on,h.kind==='pick',ways?1:0),me=boxes[on];
  const vowed=!!vow&&now?.id===vow.join('|')&&h.kind==='pick';
  const bubble=me&&(vowed&&change?undefined:now?.say?.text),left=!!me&&cards.length>1&&on===cards.length-1&&!ways;
  const note=L.bubble(at,boxes,on,left);
  return <div class={'md-half is-'+h.half} data-half={h.half} data-kind={h.detail.kind}>
    <div role={h.kind==='pick'?'radiogroup':undefined} aria-label={`${({ ...T.half,eve:'저녁' })[h.half]} ${h.name}`}>
      {cards.map((c,i)=><Card key={c.id} s={s} c={c} b={boxes[i]!} L={L} on={i===on} kind={rest?'rest':h.kind} art={roomOf(h,c)} vowed={!!vow&&c.id===vow.join('|')} choose={()=>{if(i!==on)choose(c.id)}}/>)}
    </div>
    {bubble&&<p class={'md-bub '+(left?'er':'el')} data-say={now!.say!.who} style={note}>{bubble}</p>}
    {vowed&&change&&<button type="button" class="md-bub md-change" data-promise-change style={note} onClick={()=>set(x=>setPair(x,R,now!.who as [string,string],'vocal'))}>{SEEN.promise.change}</button>}
    {ways&&<div class="md-way" role="radiogroup" aria-label={P.label} style={L.extra(at,boxes)}>{(['own','check'] as const).map(k=>
      <button key={k} type="button" role="radio" aria-checked={own!.how===k} data-pair-way={k} aria-label={k==='own'?P.own:P.check+' · '+own!.memo} onClick={()=>{if(own!.how!==k)set(x=>setPairWay(x,R,k))}}>{k==='own'?P.own:own!.how==='check'?own!.memo:P.check}</button>)}</div>}
    {fixed||!h.name?<p class="md-act" style={{left:at.x+'px'}}><time>{({ ...T.half,eve:'저녁' })[h.half]} {time}</time><b>{h.name||T.none}</b></p>
      :<button type="button" class="md-act" data-swap-open={h.half} aria-haspopup="dialog" aria-label={`${({ ...T.half,eve:'저녁' })[h.half]} ${h.name} ${THEME_TEXT.swap}`} style={{left:at.x+'px'}} onClick={swap}><time>{({ ...T.half,eve:'저녁' })[h.half]} {time}</time><b>{h.name}<i aria-hidden="true"/></b></button>}
  </div>;
}

const ICON={chemi:'M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.2C20 15 12 20 12 20z',rapport:'M12 3.5 19 6v5.5c0 4.3-2.9 7.4-7 9-4.1-1.6-7-4.7-7-9V6z',
  sync:'M9.5 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM14.5 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z'};
const relName=(c:PhotoCard)=>c.rel==='sync'?CARD_TEXT.sync:REL_LABEL[c.rel!];
/** 다녀오면 오르는 것 하나: 이름 · 지금 값 · 오르면 화살표 */
function Rel({c,on}:{c:PhotoCard;on:boolean}){
  if(!c.rel)return null;
  const sync=c.rel==='sync';
  return <span class={'md-rel is-'+c.rel} data-rel={c.rel} data-gain={c.gain?'':undefined}>
    {(!sync||on)&&<svg viewBox="0 0 24 24" fill={sync?'none':'currentColor'}><path d={ICON[c.rel]}/></svg>}
    <em>{relName(c)}</em>
    {sync?<span class="md-dots">{Array.from({length:R.duoPractice.max},(_,i)=><i key={i} class={i<c.from?'f':on&&i<c.to?'n':''}/>)}</span>
      :on&&<span class="md-bar"><i style={{width:c.from+'%'}}/>{c.gain&&<u style={{left:Math.min(c.to,95)+'%'}}/>}</span>}
    {c.gain&&(on||!sync)&&<svg class="ar" viewBox="0 0 10 12" fill="none"><path d="M5 10.5V2M1.5 5.3 5 1.7l3.5 3.6"/></svg>}
  </span>;
}
/** 카드 속 사람. 그림은 자르거나 덧칠하지 않고 자리만 정한다 */
function Faces({list,b,on}:{list:Standing[];b:Box;on:boolean}){
  return <>{list.map((p,i)=>{
    const f=faceAt(list.length,i,b,on),k=f.face/(p.g.chin-p.g.top);
    const short=on&&f.head+(p.g.h-p.g.top)*k<b.h||!p.fresh; // 그림 아래 끝이 카드 안에서 끝나면 옅게
    return <img key={p.id} class={short?'short':undefined} data-man={p.id} alt="" draggable={false} src={portraitUrl(p.src)} style={{height:p.g.h*k+'px',left:f.x-p.g.cx*k+'px',top:f.head-p.g.top*k+'px',zIndex:i}}/>;
  })}</>;
}
const faceAt=(n:number,i:number,b:Box,on:boolean)=>{
  const base=n===2?b.face*1.02:b.face,top=on?-b.pop:b.h*.09;
  if(n===1)return {x:b.w*.5,head:top,face:base};
  if(n===2)return {x:b.w*(i?.73:.3),head:top+(i?base*.14:0),face:base*(i?.78:.76)};
  // 셋 · 넷: 가로로 고르게, 가운데 사람이 조금 뒤
  return {x:b.w*(i+.5)/n*.94+b.w*.03,head:top+(i%2?base*.2:0),face:base*(n===3?.7:.62)};
};
function Card({s,c,b,L,on,kind,art,vowed,choose}:{s:GameState;c:PhotoCard;b:Box;L:Layout;on:boolean;kind:HalfCards['kind']|'rest';art:string;vowed:boolean;choose:()=>void}){
  const men=busts(c.who),names=c.who.length===s.members.length&&c.who.length>2?CARD_TEXT.four:c.who.map(id=>given(s,id)).join(' · '),pick=kind==='pick';
  const memo=on&&c.focus&&c.rel==='sync'&&c.who.map(id=>memoOf(s,id,c.focus!,draft(s,R))).find(Boolean); // 지난주에 짚어 준 곳
  const body=<>
    <span class="md-photo"><i class="md-bg" style={{backgroundImage:art}}/><Faces list={men} b={b} on={on}/><i class="md-veil"/></span>
    {on&&b.pop>0&&<span class="md-pop"><Faces list={men} b={b} on/></span>}
    <span class="md-label">
      {on&&kind!=='rest'&&<span class="md-mg"><svg viewBox="0 0 16 18" fill="none"><path d="M2 5h12v12H2zM6 5V1.5h4V5"/><path d="M5.5 13.5c.3-1.5 1.2-2.2 2.5-2.2s2.2.7 2.5 2.2M8 9.6v-.1"/></svg>{CARD_TEXT.manager}</span>}
      {vowed&&!on&&<small class="is-vow">{SEEN.promise.mark}</small>}
      {memo&&<small class="is-memo" data-memo>{memo}</small>}<small>{names}</small><b>{c.name}</b><Rel c={c} on={on}/></span></>;
  const style={left:b.x+'px',top:b.y+'px',width:b.w+'px',height:b.h+'px',zIndex:on?6:5},cls=`md-card${on?' is-on':''} k-${kind}`;
  if(!pick)return <div class={cls} style={style} data-card={c.id} data-fixed="">{body}</div>;
  const spoken=[names,c.name,c.rel&&relName(c)+(c.gain?' ↑':''),vowed&&SEEN.promise.mark].filter(Boolean).join(' · ');
  return <button type="button" class={cls} style={style} role="radio" aria-checked={on} aria-label={spoken} data-card={c.id} data-promise-room={vowed?'':undefined} onClick={choose}>{body}</button>;
}

function Chips({label,now,pick}:{label:string;now?:Focus;pick:(f:Focus)=>void}){
  return <div class="md-chips" role="radiogroup" aria-label={label}>{FOCI.map(f=><button key={f} type="button" role="radio" aria-checked={now===f} data-focus={f} onClick={()=>{if(now!==f)pick(f)}}>{FOCUS_LABEL[f]}</button>)}</div>;
}
/** 「바꾸기」 안의 종목: 각자 연습은 네 사람, 둘이 연습은 두 짝 */
function FocusSheet({s,d,half,set,close}:{s:GameState;d?:HalfDetail;half:Half;set:Set;close:()=>void}){
  if(!d)return null;
  const rows=d.kind==='duo'?dayCards(s,draft(s,R),R).find(h=>h.half===half)?.cards.map(c=>({ids:c.who,focus:c.focus}))??[]:(d.kind==='lesson'?s.members.filter(m=>m.id===d.lead):s.members).map(m=>({ids:[m.id],focus:d.foci[m.id]}));
  return <Sheet class="sun-sheet md-sheet" label={`${({ ...T.half,eve:'저녁' })[half]} ${T.focus}`} onDismiss={close}>
    <header><b>{({ ...T.half,eve:'저녁' })[half]} {T.focus}</b>{d.kind==='solo'&&<button type="button" onClick={()=>set(x=>setSolo(x,R,half,null))}>{T.reset}</button>}<button type="button" data-close onClick={close}>{T.close}</button></header>
    <div class="md-four">{rows.map(r=><section key={r.ids.join()} data-focus-of={r.ids.join('|')} aria-label={r.ids.map(id=>given(s,id)).join(' · ')}>
      <p>{r.ids.map(id=><Face key={id} id={id}/>)}<b>{r.ids.map(id=>given(s,id)).join(' · ')}</b></p>
      <Chips label={`${r.ids.map(id=>given(s,id)).join(' · ')} ${T.focus}`} now={r.focus} pick={f=>set(x=>d.kind==='duo'?setPair(x,R,r.ids as [string,string],f):d.kind==='lesson'?setLesson(x,R,half,f):setSolo(x,R,half,d.lead??null,{...d.foci,[r.ids[0]!]:f}))}/>
    </section>)}</div>
  </Sheet>;
}
