import {labels,manuscript,titles} from './contact-w13';
import type {Episode,Part} from './contact-book';
import type {GameState} from './model';
import type {ChatThread} from './chat-model';
import {busyForExtras,hasDailyContact} from './daily-rhythm';
import {movedAt} from './story-mark';

export const debutRooms:Record<string,string>={
  hallway:'group', junior:'group', pinkBag:'pulseDesk',
  secondLeft:'group', sixCards:'T03', resolution:'T01'
};
const rows=new Map<number,string>();
for(const line of manuscript.split('\n')){
  const i=line.indexOf(':');
  rows.set(Number(line.slice(0,i)),line.slice(i+1));
}
const join=(...s:string[])=>s.filter(Boolean).join('\n');
function read(start:number,end=start){
  const out:string[]=[];
  for(let i=start;i<=end;i++)if(rows.has(i))out.push(rows.get(i)!);
  return out.join('\n');
}
const lines=(value:string):Part=>({lines:value});
const scene=(label:string,vn:string):Part=>({label,vn});
const move=(label:string,to:string):Part=>({label,to});
const pick=(end:number,...starts:number[]):Part=>({answers:starts.map((n,i)=>({
  label:labels[n]!,vn:read(n+1,(starts[i+1]??end)-1)
}))});
type Vars=Record<string,string>;
const folder=()=>read(901,905);
const clip='승 🔗 무대 풀캠 · 00:48';
function rewind(v:Vars){
  const past=v.history??'';
  const internal=past==='i0'?read(886,888):past==='i1'?read(891,893):past==='i2'?read(896,898):'';
  if(v.resumed)return v.full?clip:folder();
  if(internal)return join(internal,v.full?clip:folder());
  if(v.full){
    const lead=past==='p0'?read(780,789):past==='p1'?read(792,798):past==='p2'?read(801,824):read(827,831);
    return join(lead,read(834,855),clip);
  }
  if(!past.startsWith('p'))return folder();
  const intro=past==='p0'?read(780,782):past==='p1'?read(862,866):read(801,819);
  return join(intro,read(869,874),v.local?folder():read(877,879));
}

export function debutEpisode(id:string,v:Vars):Episode{
  const build=(n:number,...parts:Part[]):Episode=>({title:titles[n]!,room:debutRooms[id]!,parts});
  switch(id){
    case 'hallway':return build(0,
      lines('_ 첫 무대 · 전날 밤'),
      scene('전날 밤',read(27,v.showcase?40:42)),
      scene(v.showcase?'쇼케이스':'방송국',join(v.showcase?read(61,68):read(46,56),read(71,91))),
      scene('전화 · 안준희',read(94,101)),pick(164,104,123,146),
      scene('무대 올라가기 전',read(166,174)),lines(read(177,182)),
      scene('복도',join(read(185,200),v.met?'_ 돌아오는 길에 내일 데뷔한다는 다섯 명이 인사를 왔다. 안준희가 은색 펜을 빌려 갔다.':'')),
      move('그날 밤 · 남도하','T03'),lines(read(211,217)));
    case 'junior':return build(1,lines(read(227,249)),move('표승재의 메시지','T01'),
      lines(read(252,259)),pick(305,262,275,289),move('저녁 · 단체방','group'),lines(read(307,318)));
    case 'pinkBag':
      if(v.prerec)return build(2,lines(read(331,339)),pick(383,342,358,371));
      if(v.replay)return build(2,lines(read(387,391)),pick(411,392,399,406));
      return build(2,lines(read(413,416)));
    case 'secondLeft':
      if(!v.full)return build(3,lines(read(616,630)),pick(659,631,638,648));
      return build(3,lines('_ PULSE · 01시 46분'),scene('무대 영상 댓글',read(426,451)),
        lines(read(454,479)),scene('차 안',read(482,495)),pick(600,498,532,567),
        move('저녁 · 안준희','T20'),lines(read(602,611)));
    case 'sixCards':return build(4,lines(read(669,699)),pick(757,702,721,736));
    case 'resolution':
      if(v.hold)return build(5,lines(rewind(v)));
      return build(5,lines(rewind(v)),scene('00:48 · 재생',read(910,921)),pick(977,924,939,957));
    default:throw new Error('Unknown contact '+id);
  }
}

const used=(s:GameState,id:string)=>s.chat?.life?.used.includes('side:'+id);
const at=(s:GameState)=>s.day*1440+s.minute;
function published(s:GameState,re:RegExp){
  return !!s.feed?.posts.some(p=>p.at>=(s.company.debutDay??s.day)*1440&&p.at<=at(s)&&!p.rx?.pending&&
    (p.kind==='official'||p.id==='debut-fullcam')&&re.test([p.text,p.attachment,p.photo,p.material].join(' ')));
}
const full=(s:GameState)=>published(s,/풀캠|단체 직캠|전체 무대 영상/);
const recorded=/^(act_showcase_rehearsal|song_rehearsal|train_team4|practice_group|field_shoot)$/;
const local=(s:GameState)=>used(s,'practiceFile')||s.results.some(r=>r.day>=(s.company.debutDay??s.day)&&
  recorded.test(r.work?.task??''))||!!s.studio?.receipts.some(r=>r.day>=(s.company.debutDay??s.day)&&recorded.test(r.task));
const history=(s:GameState)=>['p0','p1','p2','i0','i1','i2'].find(x=>used(s,'secondLeft:'+x))??'';
const first=(s:GameState)=>s.company.debutDay!=null&&s.firstWeek08?.free&&
  ['T01','T02','T03','T20'].every(id=>s.members.some(m=>m.id===id));
const flag=(s:GameState,id:string)=>{
  if(!used(s,id))s.chat!.life!.used.push('side:'+id);
};
const aired=(s:GameState,key:'prerec'|'live')=>{
  const t=s.afterBroadcast?.aired[key];
  return t!=null&&t>=(s.company.debutDay??s.day)*1440&&t<=at(s);
};
export function debutVars(s:GameState):Vars{
  const past=history(s),pub=full(s),file=local(s);
  return {
    showcase:s.activity?.stages[0]?.show===null?'1':'',
    met:s.day===s.company.debutDay?'1':'',
    prerec:aired(s,'prerec')||used(s,'sawPrerec')?'1':'',
    replay:published(s,/인사.*(라이브|다시보기)|(라이브|다시보기).*인사/)?'1':'',
    full:pub?'1':'',local:file?'1':'',history:past,
    hold:past.startsWith('p')&&!pub&&!file?'1':'',resumed:used(s,'waitingFile')?'1':''
  };
}
const active=(s:GameState,key:string)=>s.chat?.threads.some(t=>t.life==='side:'+key&&t.status==='wait');
// 연락마다의 날이 아닌 조건. 툴에서 옮기면 데뷔 뒤 며칠째인지 대신 이것만 본다.
const ready:Record<string,(s:GameState)=>unknown>={
  hallway:s=>!active(s,'passed')&&s.activity?.stages.some(x=>x.day>=s.company.debutDay!&&x.day<=s.day),
  junior:s=>!active(s,'passed')&&used(s,'metFive')&&!active(s,'hallway'),
  pinkBag:s=>aired(s,'prerec')||used(s,'sawPrerec')||published(s,/인사 영상|인사 라이브|인사 다시보기/),
  secondLeft:s=>full(s)||local(s),
  sixCards:s=>used(s,'delivered')&&!active(s,'secondLeft'),
  resolution:s=>!active(s,'secondLeft')&&(full(s)||local(s)||history(s).startsWith('p')&&!used(s,'waitingFile')),
};
/** 데뷔한 팀이고 오늘 따로 온 연락이 없나 */
function quiet(s:GameState){
  if(!first(s)||busyForExtras(s))return false;
  const afterResult=s.day===s.company.debutDay&&used(s,'passed:done')&&s.chat?.threads.some(t=>t.life==='side:passed'&&Math.floor(t.at/1440)===s.day);
  return !hasDailyContact(s)||!!afterResult;
}
/** 날 · 그날의 바쁨을 뺀 조건 */
export const debutOk=(s:GameState,id:string)=>!!first(s)&&!!ready[id]!(s);
export const debutReady=(s:GameState,id:string)=>quiet(s)&&!!ready[id]!(s);
export function dueDebut(s:GameState){
  if(!first(s))return;
  const d=s.day-s.company.debutDay!;
  if(d<0||d>=28||!quiet(s))return;
  const due=(id:string)=>!used(s,id)&&!movedAt('CONTACT/'+id)&&ready[id]!(s);
  if(d<7){
    if(active(s,'passed'))return;
    if(due('hallway'))return 'hallway';
    if(d===1&&due('junior'))return 'junior';
  }else if(d<14){
    if(due('pinkBag'))return 'pinkBag';
  }else if(d<21){
    if(due('secondLeft'))return 'secondLeft';
    if(d>=17&&due('sixCards'))return 'sixCards';
  }else if(due('resolution'))return 'resolution';
}
export function debutStart(s:GameState,t:ChatThread,id:string){
  t.vars=debutVars(s);
  if(id==='pinkBag'&&s.feed){
    const text=debutEpisode(id,t.vars).parts[0]!.lines!.split('\n').map(l=>l.slice(2));
    const replies=text.slice(1);
    s.feed.posts.push({id:'debut-pink',at:at(s),kind:'fan',author:'firstBus',byline:{name:'첫차전문',handle:'@첫차전문'},
      text:text[0]!.split('　').at(-1)!,lines:replies,photo:null,likes:0,comments:replies.length,signal:null});
  }
}
export function debutFinish(s:GameState,t:ChatThread,id:string){
  if(id==='resolution'&&t.vars.hold){
    flag(s,'waitingFile');
    const life=s.chat!.life!;
    life.used=life.used.filter(x=>x!=='side:resolution');
    return;
  }
  flag(s,id+':done');
  if(id==='hallway'&&t.vars.met&&s.day===s.company.debutDay)flag(s,'metFive');
  if(id==='secondLeft')flag(s,'secondLeft:'+(t.vars.full?'p':'i')+t.vars.answer);
}
export const cardReply=()=>read(761,767);

// Only first-cycle story receipts. No sales, inventory, attendance or fan changes.
export function syncDebut(s:GameState){
  if(!first(s)||!s.chat?.life)return;
  const d=s.day-s.company.debutDay!;
  if(d<0||d>=28)return;
  const a=s.activity;
  const once=(id:string,channel:'mail'|'news',text:string)=>{
    if(used(s,id))return;
    flag(s,id);
    s.inbox.push({id:'story:debut-'+id,day:s.day,minute:s.minute,channel,from:'system',to:'manager',read:false,text});
  };
  if(local(s))flag(s,'practiceFile');
  if(aired(s,'prerec')||a?.today?.kind==='prerec'&&a.today.day<=s.day)flag(s,'sawPrerec');
  if(used(s,'hallway:done')&&published(s,/대기실 기념사진|첫 무대 기념사진/)){
    once('corridorPhoto','news',read(203,205).replace(/^_ /gm,'').replace('{그룹}',()=>s.group.name));
  }
  // The broadcaster's own full-group upload follows an aired music show.
  // Never republish an expired post, a pending company release or an internal tape.
  if(s.feed&&d>=14&&d<21&&a?.shows&&(aired(s,'prerec')||aired(s,'live'))&&!used(s,'stationClip')){
    flag(s,'stationClip');
    if(!s.feed.posts.some(p=>/풀캠|전체 무대 영상|단체 직캠/.test([p.photo,p.text,p.attachment].join(' ')))){
      s.feed.posts.push({id:'debut-fullcam',at:at(s),kind:'fan',author:'stageChannel',
        byline:{name:'무대 다시보기',handle:'@stage_replay'},photo:null,text:'[무대 풀캠] '+s.group.name+' · 전체 무대 영상',
        likes:0,comments:0,lines:[],signal:null});
    }
  }
  if(d>=15&&d<21&&a?.fansigns&&s.albumShelf?.some(x=>x.cycle===1&&x.kind!=='member'&&x.day<=s.day)){
    once('delivered','mail','남도하 · 아빠가 시키신 앨범 열 장 오늘 왔대요. 저희 이거 안에 사진 한 장씩 랜덤으로 들어가는 거 맞죠?');
  }
}
