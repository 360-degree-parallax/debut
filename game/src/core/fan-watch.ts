// F0 공개 근거(09-handoff/weekly-ux/fandom-f1-f4.md): 합동 영상 원본 → 공개본 → 실제로 보인 댓글 → 관찰 기록.
// 화면 · 브라우저 API를 쓰지 않고, 난수를 부르지 않으며, 성장 · 돈 · 인기 · 팬덤 · 호흡 값을 바꾸지 않는다.
import DATA from '../../data/fan-watch.json';
import type {FanNote,FanSource,FanWatch,FeedPost,FilmVer,GameState} from './model';
import type {Rules} from './config';
import {namedLine,publicName} from './pulseStories';
import {render} from '../text/josa';
import {open} from './story-mark';
import {rush} from './rush';

export type Segment=typeof DATA.segments[number];
export const SEGMENTS:readonly Segment[]=DATA.segments;
export const segmentOf=(id:string)=>SEGMENTS.find(x=>x.id===id);
const DAY=1440;
const TEAM=['T01','T02','T03','T20'];
/** studio.recordStudio가 「넷이 함께 찍었다」고 남기는 영수증 문구(그 판정은 바꾸지 않음) */
const SHOOT=['네 명 합동 촬영 완료','넷이 끝까지 나온 영상'];

export const emptyWatch=():FanWatch=>({sources:[],obs:[],done:[],answers:[]});
/** 옛 저장에는 칸이 없다. 읽을 때는 빈 기록(과거를 소급해 만들지 않음) */
export const watchOf=(s:GameState):FanWatch=>s.fanWatch??emptyWatch();
/** 데뷔 뒤 첫 팀 네 명에게만 */
export const watchOn=(s:GameState,R:Rules)=>R.fanWatch.on&&s.company.debutDay!=null&&s.company.debutDay<=s.day&&
  TEAM.every(id=>s.members.some(m=>m.id===id));

/** 올릴 수 있는 원본: 이번 주 영수증 가운데 가장 나중의 합동 촬영. 같은 영수증의 두 버전은 한 원본 */
export function filmOriginal(s:GameState,R:Rules):{src:string;day:number;seg:string}|null{
  if(!watchOn(s,R))return null;
  const r=(s.studio?.receipts??[]).filter(x=>!x.urgentHalf&&x.day<=s.day&&SHOOT.includes(x.note)).at(-1);
  const seg=SEGMENTS.find(x=>x.pair.every(id=>s.members.some(m=>m.id===id)));
  return r&&seg?{src:r.id,day:r.day,seg:seg.id}:null;
}
export const FILM_VERS:readonly FilmVer[]=['full','close'];
export const filmVer=(key:string):FilmVer|undefined=>FILM_VERS.find(v=>key==='film:'+v);
export const filmLabel=(seg:string,ver:FilmVer)=>segmentOf(seg)?.versions[ver].label??'';

type Row={fan:string;text:string;target?:{kind:string;id:string};reason?:string;act?:string;kind?:string;from?:string;to?:string;
  reply?:{fan:string;text:string;names:string};again?:Omit<Row,'fan'|'again'|'reply'>};
/** 휴식 · 이탈 · 바쁨 계정은 댓글을 달지 않는다. 다른 계정이 그 말을 대신하지 않는다 */
function away(s:GameState,fan:string,day:number){
  const a=s.feed?.fans.find(x=>x.id===fan);
  return !!a&&(a.stage==='away'||a.stage==='quiet'||a.busyUntil!==null&&a.busyUntil>=day);
}
/** 공개되는 순간의 댓글 줄(글 · 뜻 · 보이는 시각). nick = 계정 이름 */
export function filmLines(s:GameState,p:Pick<FeedPost,'at'|'film'>,nick:(fan:string)=>string|undefined){
  const film=p.film!,seg=segmentOf(film.seg),day=Math.floor(p.at/DAY);
  const lines:string[]=[],notes:(FanNote|null)[]=[],replyAt:number[]=[];
  if(!seg)return {lines,notes,replyAt};
  const push=(fan:string,text:string,note:FanNote,after:number)=>{
    const name=nick(fan);
    if(!name)return;
    lines.push(name+'　'+text);notes.push(note);replyAt.push(p.at+after);
  };
  (seg.versions[film.ver].lines as Row[]).forEach((row,i)=>{
    if(away(s,row.fan,day))return;
    // 이 구간에서 준희를 이미 짚은 적이 있는 계정만 「이번에도」를 말한다
    const before=watchOf(s).obs.some(o=>o.account===row.fan&&o.seg===seg.id&&o.src!==film.src&&o.target.kind!=='unknown');
    const x=before&&row.again?{...row.again,fan:row.fan} as Row:row;
    push(row.fan,x.text,{fan:row.fan,target:x.target as FanNote['target'],reason:x.reason as FanNote['reason'],act:x.act,kind:x.kind as FanNote['kind'],...(x.from?{from:x.from,to:x.to}:{})},4+6*i);
    if(x.reply&&!away(s,x.reply.fan,day))push(x.reply.fan,x.reply.text,{fan:x.reply.fan,names:x.reply.names,of:row.fan},40);
  });
  return {lines,notes,replyAt};
}

/**
 * 보이는 시각이 지난 댓글을 한 번씩 관찰로 남긴다(feedRelease가 부름). 작성 계정과 뜻이 붙은 줄만.
 * 같은 원본 · 계정 · 대상 · 이유는 한 건. 이름을 알려 주는 답글은 물은 계정의 「대상 미확인」 한 건을 정정한다.
 */
export function syncWatch(s:GameState,R:Rules,until=s.day*DAY+s.minute){
  if(!R.fanWatch.on)return;
  for(const p of s.feed?.posts??[]){
    const film=p.film;
    if(!film?.notes||p.rx?.pending||p.at>until)continue;
    const fw=(s.fanWatch??=emptyWatch());
    let src=fw.sources.find(x=>x.id===film.src);
    if(!src)fw.sources.push(src={id:film.src,day:film.day,seg:film.seg,posts:[]} satisfies FanSource);
    if(!src.posts.some(x=>x.id===p.id))src.posts.push({id:p.id,ver:film.ver,at:p.at});
    film.notes.forEach((n,i)=>{
      const at=p.replyAt?.[i]??p.at,key=p.id+':'+i;
      if(!n||at>until||fw.done.includes(key))return;
      fw.done.push(key);
      if(n.names){
        const o=fw.obs.find(x=>x.src===film.src&&x.account===n.of&&x.target.kind==='unknown');
        if(o)correct(fw,o.id,{kind:'member',id:n.names},at);
        return;
      }
      if(!n.target||!n.reason)return;
      const text=(p.lines[i]??'').split('　').slice(1).join('　');
      record(fw,{id:key,src:film.src,seg:film.seg,ver:film.ver,post:p.id,line:i,account:n.fan,target:{...n.target},reason:n.reason,
        ...(n.sub?{sub:n.sub}:{}),act:n.act??'',kind:n.kind??'positive',...(n.from?{from:n.from,to:n.to}:{}),text,at});
    });
    fw.done.splice(0,Math.max(0,fw.done.length-R.fanWatch.keep*2));
  }
  const fw=s.fanWatch;
  if(fw){
    fw.obs.splice(0,Math.max(0,fw.obs.length-R.fanWatch.keep));
    fw.sources.splice(0,Math.max(0,fw.sources.length-R.fanWatch.keep));
  }
}
const sameKey=(a:FanWatch['obs'][number],b:FanWatch['obs'][number])=>a.src===b.src&&a.account===b.account&&
  a.target.kind===b.target.kind&&a.target.id===b.target.id&&a.reason===b.reason;
/** 관찰 한 건 넣기. 같은 원본 · 계정 · 대상 · 이유가 있으면 넣지 않는다(재인용 · 자르기 · 다시 올리기) */
export function record(fw:FanWatch,o:FanWatch['obs'][number]){
  if(fw.obs.some(x=>x.id===o.id||sameKey(x,o)))return false;
  fw.obs.push(o);return true;
}
/** 대상 정정: 있던 한 건을 고친다. 고친 뒤 같은 건이 이미 있으면 하나만 남긴다 */
export function correct(fw:FanWatch,id:string,target:FanWatch['obs'][number]['target'],at:number){
  const o=fw.obs.find(x=>x.id===id);
  if(!o)return;
  o.target=target;o.fixedAt=at;
  if(fw.obs.some(x=>x!==o&&sameKey(x,o)))fw.obs.splice(fw.obs.indexOf(o),1);
}
/**
 * 원본이 실제로 삭제 · 비공개가 됨(피드에서 밀려난 것과 다름). 그 원본의 관찰과 제안은 빠진다.
 * 이미 마친 연습의 성장 · 정산은 그대로. 지금 게임에는 공식 글을 지우거나 감추는 조작이 없어 부르는 화면이 없다.
 */
export function withdraw(s:GameState,src:string,why:'private'|'deleted'){
  const x=s.fanWatch?.sources.find(x=>x.id===src);
  if(x)x.gone=why;
}

// ── F1 팬층: 무엇이 몇 곳에서 누구에게 ────────────────────
export type Obs=FanWatch['obs'][number];
export const dayOf=(at:number)=>Math.floor(at/DAY);
/** 정정된 건은 대상이 특정된 시각이 근거의 시각 */
export const seenAt=(o:Obs)=>o.fixedAt??o.at;
/** 오늘과 지난 windowDays-1일, 원본이 살아 있는 관찰만. 기간 밖 기록은 지우지 않고 세지 않는다 */
export function fresh(fw:FanWatch,R:Rules,day:number):Obs[]{
  const gone=new Set(fw.sources.filter(x=>x.gone).map(x=>x.id));
  return fw.obs.filter(o=>!gone.has(o.src)&&dayOf(o.at)<=day&&dayOf(o.at)>day-R.fanWatch.windowDays);
}
/** 원본 수 · 계정 수(익명 제외) · 유효 건수 */
export function tally(obs:readonly Obs[]){
  return {sources:new Set(obs.map(o=>o.src)).size,accounts:new Set(obs.flatMap(o=>o.account??[])).size,count:obs.length};
}
export type Level='none'|'first'|'again'|'two'|'repeat';
/**
 * 같은 대상 · 같은 이유의 관찰 묶음이 어디까지 왔나.
 * first 첫 발견 · again 한 계정이 원본 두 곳에서 · two 두 계정 · repeat 여러 공개물에서 반복
 */
export function levelOf(obs:readonly Obs[],R:Rules):Level{
  const t=tally(obs),F=R.fanWatch;
  if(t.sources>=F.repeatSources&&t.accounts>=F.repeatAccounts&&t.count>=F.repeatEvidence)return 'repeat';
  if(t.accounts>=2)return 'two';
  if(t.accounts===1&&t.sources>=2)return 'again';
  return t.count?'first':'none';
}
/** 대상 · 이유별 묶음. 「대상 미확인」은 대상 묶음에 넣지 않는다 */
export function groups(obs:readonly Obs[]):Obs[][]{
  const out=new Map<string,Obs[]>();
  for(const o of obs){
    if(o.target.kind==='unknown')continue;
    const key=o.target.kind+':'+o.target.id+':'+o.reason;
    out.set(key,[...(out.get(key)??[]),o]);
  }
  return [...out.values()];
}
export const targetIds=(t:Obs['target'])=>t.kind==='pair'?t.id.split('|'):t.kind==='member'?[t.id]:[];
/**
 * 다른 멤버로 이어짐: 같은 계정이 앞서 A를 찾았고, 그 뒤 다른 공개물에서 B를 특정해 짚었다.
 * A에 대한 관심은 빼지 않는다. 계정이 다르면 잇지 않는다.
 */
export function moves(obs:readonly Obs[]){
  const out:{account:string;from:string;to:string;obs:Obs}[]=[];
  for(const o of obs){
    if(!o.account||o.target.kind!=='member')continue;
    const before=obs.filter(x=>x.account===o.account&&x.src!==o.src&&x.at<o.at&&x.target.kind==='member');
    if(before.some(x=>x.target.id===o.target.id))continue;
    const from=before.at(-1);
    if(from&&!out.some(x=>x.account===o.account&&x.to===o.target.id))out.push({account:o.account,from:from.target.id,to:o.target.id,obs:o});
  }
  return out;
}

// ── F2 · F3 수첩 「반응 살피기」: 근거가 있는 것만 최대 두 줄 ─────
const L=DATA.ui.lines;
export const say=(t:string,v:Record<string,string|number>)=>render(t,Object.fromEntries(Object.entries(v).map(([k,x])=>[k,String(x)])))??'';
/** 성을 뗀 이름(준희) */
export const given=(s:GameState,id:string)=>{const n=s.members.find(m=>m.id===id)?.name??'';return n.length===3?n.slice(1):n};
/** 근거가 본 버전에 따라 달라지는 구간 이름 */
export function whatOf(obs:readonly Obs[]){
  const seg=segmentOf(obs[0]!.seg)!,vers=new Set(obs.map(o=>o.ver));
  return vers.size>1?seg.what.both:seg.what[obs[0]!.ver];
}
/** 「더 보여 주기」의 근거가 될 수 있는 것: 비판 · 정정은 원문에는 남고 추천에는 안 씀 */
export const supports=(o:Obs)=>o.kind!=='critic'&&o.kind!=='correction';
/** 그 구간에서 앞에 세울 멤버를 짚었나(짝 관찰 포함) */
export const aboutFront=(o:Obs)=>targetIds(o.target).includes(segmentOf(o.seg)?.front??'');
/** 원본 하나의 같은 구간을 두 계정이 짚음 = 한 번 해 볼 수 있음 */
export function experiments(obs:readonly Obs[],R:Rules):Obs[][]{
  const by=new Map<string,Obs[]>();
  for(const o of obs)if(supports(o)&&aboutFront(o))by.set(o.src+'|'+o.seg,[...(by.get(o.src+'|'+o.seg)??[]),o]);
  return [...by.values()].filter(x=>tally(x).accounts>=R.fanWatch.experimentAccounts);
}
export const repeats=(obs:readonly Obs[],R:Rules)=>groups(obs.filter(supports)).filter(x=>levelOf(x,R)==='repeat');

export interface FanLine{id:string;text:string;srcs:string[]}
const srcsOf=(x:readonly Obs[])=>[...new Set(x.map(o=>o.src))];
export function watchLines(s:GameState,R:Rules):FanLine[]{
  if(!watchOn(s,R))return [];
  const obs=fresh(watchOf(s),R,s.day),out:FanLine[]=[],used=new Set<string>();
  const nick=(id:string)=>publicName(s,id)?.nick??'';
  const push=(subject:string,x:readonly Obs[],text:string)=>{
    if(used.has(subject)||out.length>=R.fanWatch.lines)return;
    used.add(subject);out.push({id:subject,text,srcs:srcsOf(x)});
  };
  const latest=(a:readonly Obs[],b:readonly Obs[])=>Math.max(...b.map(seenAt))-Math.max(...a.map(seenAt));
  for(const x of repeats(obs,R).sort(latest))push(x[0]!.seg,x,say(L.repeat,{n:tally(x).sources,대상:whatOf(x)}));
  for(const x of experiments(obs,R).sort(latest))push(x[0]!.seg,x,say(tally(x).accounts>2?L.many:L.two,{n:(watchOf(s).sources.find(y=>y.id===x[0]!.src)?.day??0)+1,대상:whatOf(x)}));
  for(const m of moves(obs))push(m.obs.seg,[m.obs],say(L.moved,{닉:nick(m.account),이름A:given(s,m.from),이름B:given(s,m.to)}));
  for(const x of groups(obs).filter(x=>levelOf(x,R)==='again').sort(latest))push(x[0]!.seg,x,say(L.again,{닉:nick(x[0]!.account!),n:tally(x).sources,대상:whatOf(x)}));
  for(const o of [...obs].sort((a,b)=>seenAt(b)-seenAt(a))){
    const ids=targetIds(o.target);
    const text=o.target.kind==='unknown'?segmentOf(o.seg)?.unknown??'':
      o.target.kind==='pair'?say(L.pair,{이름A:given(s,ids[0]!),이름B:given(s,ids[1]!)}):
      o.target.kind==='member'?say(o.kind==='question'?L.asked:L.seen,{이름:given(s,ids[0]!)}):'';
    // 한 대상은 한 줄. 이름 미상 질문은 따로
    if(text)push(o.target.kind==='unknown'?o.seg+':?':o.seg,[o],text);
  }
  return out;
}

export interface FanOriginal{id:string;day:number;label:string;ver:FilmVer;lines:string[];lost:boolean}
/** 근거 원문. 공개본마다 지금 보이는 댓글. 피드에서 밀려난 글은 남겨 둔 관찰 글만 */
export function originals(s:GameState,srcs:readonly string[]):FanOriginal[]{
  const fw=watchOf(s),now=s.day*DAY+s.minute;
  return fw.sources.filter(x=>!x.gone&&srcs.includes(x.id)).sort((a,b)=>a.day-b.day).flatMap(x=>x.posts.map(p=>{
    const post=s.feed?.posts.find(y=>y.id===p.id);
    const lines=post?post.lines.filter((_,i)=>(post.replyAt?.[i]??post.at)<=now).map(l=>namedLine(s,l,post.at))
      :fw.obs.filter(o=>o.post===p.id).map(o=>(publicName(s,o.account??'')?.nick??'')+'　'+o.text);
    return {id:p.id,day:x.day,ver:p.ver,label:filmLabel(x.seg,p.ver),lines,lost:!post};
  }));
}
/** 「이전과 달라진 점」: 원본이 둘 이상이면 어느 거리였는지 */
export function compareLine(list:readonly FanOriginal[]){
  const a=list.at(-2),b=list.at(-1);
  if(!a||!b||a.day===b.day)return '';
  return say(a.ver===b.ver?DATA.ui.same:DATA.ui.compare,{전:DATA.ui.ver[a.ver],후:DATA.ui.ver[b.ver]});
}

/** F3 노출 반복 방지: 마지막 두 번의 편성 제안이 같은 짝이면 세 번째에는 다른 유효 후보를 먼저. 대안이 없으면 수첩에만 */
export function pairWorn(fw:FanWatch,pair:string){
  const last=fw.answers.slice(-2);
  return last.length===2&&last.every(a=>a.pair===pair);
}

// ── F4 팬이 공개 자료로 하는 일: 기존 주 1회 야간 자리 안에서만 ──
export type FanActivity='part'|'grow'|'pair'|'stage';
export interface FanCandidate{type:FanActivity;account:string;srcs:string[];/** 후보가 생긴 날 */created:number;priority:number;post:string}
/** 네 가지 활동의 자격. 계정이 직접 짚은 것만 그 계정의 자료가 된다(팬 글은 관찰이 아님) */
export function activities(s:GameState,R:Rules,day:number):FanCandidate[]{
  if(!watchOn(s,R))return [];
  const fw=watchOf(s),obs=fresh(fw,R,day).filter(supports),out:FanCandidate[]=[];
  for(const account of new Set(obs.flatMap(o=>o.account??[])))for(const seg of SEGMENTS){
    const mine=obs.filter(o=>o.account===account&&o.seg===seg.id&&aboutFront(o)).sort((a,b)=>a.at-b.at);
    const add=(type:FanActivity,x:Obs[],priority:number)=>{
      const last=x.at(-1)!,created=dayOf(seenAt(last));
      if(day-created<R.fanWatch.candidateDays)out.push({type,account,srcs:srcsOf(x),created,priority,post:last.post});
    };
    const firstOfEach=(x:Obs[])=>x.filter((o,i)=>x.findIndex(y=>y.src===o.src)===i);
    const pair=firstOfEach(mine.filter(o=>o.target.kind==='pair'));
    if(pair.length>=2)add('pair',pair.slice(0,2),1);
    const member=firstOfEach(mine.filter(o=>o.target.kind==='member'));
    for(const ver of FILM_VERS){
      const same=member.filter(o=>o.ver===ver),days=new Set(same.map(o=>fw.sources.find(x=>x.id===o.src)?.day));
      if(same.length>=2&&days.size>=2){add('grow',same.slice(0,2),1);break}
    }
    // 무대 분석: 비교할 수 있는 두 공연의 같은 구간. 지금 구간 자료는 연습 영상뿐이라 생기지 않음
    const stage=firstOfEach(mine.filter(o=>(seg.versions[o.ver].media as string)==='stage'));
    if(stage.length>=2)add('stage',stage.slice(0,2),1);
    if(mine.length){
      // 물어본 것에 뒤의 공개물이 답이 되면 가장 먼저
      const asked=mine.find(o=>o.kind==='question'&&fw.sources.some(x=>x.seg===seg.id&&!x.gone&&x.id!==o.src&&x.posts[0]!.at>o.at));
      add('part',[mine[0]!],asked?0:2);
    }
  }
  return out.sort((a,b)=>a.priority-b.priority||a.created-b.created||(a.account+a.type).localeCompare(b.account+b.type));
}
const ACTIVITY=DATA.activities as Record<FanActivity,Record<string,string|undefined>>;
/** 오늘 밤 자리에 올릴 한 건(없으면 없음). used = 이미 쓴 계정 · 종류 · 원본 집합 */
export function watchActivity(s:GameState,R:Rules,at:number,used:(key:string)=>boolean){
  const day=dayOf(at);
  const wait=(c:FanCandidate)=>rush('WATCH/'+c.type+'/'+c.account);
  for(const c of activities(s,R,day).sort((a,b)=>wait(a)-wait(b))){
    const text=ACTIVITY[c.type][c.account],key='watch:'+c.account+':'+c.type+':'+[...c.srcs].sort().join('+');
    const who=publicName(s,c.account);
    if(!text||!who||!open(s,'WATCH/'+c.type+'/'+c.account)||used(key)||away(s,c.account,day)||s.feed?.posts.some(p=>p.author===c.account&&dayOf(p.at)===day))continue;
    return {key,text,author:c.account,byline:{name:who.nick,handle:who.handle},lines:[] as string[],replyAt:undefined,quote:c.post,priority:2};
  }
}
