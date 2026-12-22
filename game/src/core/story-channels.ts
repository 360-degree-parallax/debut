import type {GameState} from './model';
import type {Rules} from './config';
import {absNow,ensureChat} from './chat';
import {tutScene,tutView,tutCond,tutSeen,tutChoose,tutDone,tutFlags,type TutLine} from './tutscene';
import {read} from './weekly-scripts';
import {weekly,weeklyCopy} from './weekly-prologue';
import final from '../../data/first-team-final.json';
import script from '../../data/weekly-scripts.json';
import {friday} from './day5';

function link(s:GameState,key:string,room:string,rows:TutLine[]){
  if(!rows.length)return;
  const chat=ensureChat(s),id='intro:'+key,at=absNow(s);
  if(chat.threads.some(t=>t.id===id))return;
  const group=room==='group';
  chat.threads.push({id,tpl:id,room,at,kind:group?'group':'member',members:group?s.members.map(m=>m.id):[room],
    lines:rows.map(l=>({at,from:l.who||'system',text:l.text,...(!l.who?{kind:'note' as const}:{})})),
    status:'done',turn:-1,chosen:[],vars:{},read:false});
}
const summaries:Record<string,string>={
  report:'대표가 보고서를 뒤집어 다음 주에 누가 무슨 일을 할지 적어 보라고 했다.',
  salary:'연습실 대관료가 두 달 치 들어왔다. 내 통장에도 첫 월급이 찍혔다.',
  practice:'준희가 맨 앞자리를 비워 뒀다. 연습이 끝나고 어디가 좋았냐고 묻는데, 나는 승재의 손동작만 생각났다.',
  interview:'화요일, 수요일, 목요일 오전 열 시 중에 고르란다. 수요일 오전에 반차를 쓸까.',
  drive:'태건이와 짐을 옮기러 갔다가 예전 연습생 친구를 만났다. 다음 달부터 회사에 다닌다고 했다.',
  shoes:'프로필은 네 명 모두 촬영. 도하는 자기 구두가 있어서 대여는 세 켤레만 신청했다.',
  estimate:'대표가 개인 사진 네 장에 줄을 그었다. 단체 사진을 한 명씩 잘라 쓰자고 했다.',
  shop:'도하가 앞머리를 어떻게 할지 물었다. 수영장 나오는 7화 얘기를 했더니 도하가 웃었다.',
  monitor:'도하가 웃는 사진을 고르고 있는데 승재가 자기도 한 장 골라 달라고 했다. 벌써 별표를 쳐 뒀는데.',
  select:'스튜디오에서 파일명으로 회신해 달라고 했다. 마지막으로 단체 사진을 다시 봤다. 구두도 네 켤레 다 나왔다.',
};
function mail(s:GameState,key:string,title:string,rows:string[],news=false){
  const id='story:'+key;
  if(s.inbox.some(m=>m.id===id))return;
  s.inbox.push({id,day:s.day,minute:s.minute,channel:news?'news':'mail',from:'system',to:'manager',read:false,
    text:[title,...(summaries[key]?[summaries[key]]:[]),...rows].join('\n')});
}
const question='intro:w09.question';
export function taegunOptions(s:GameState,R:Rules){
  if(s.day<56||s.day>=63||!s.chat?.threads.some(t=>t.id===question)||tutFlags(s)['c:w09.reply'])return [];
  return tutView(s,R,tutScene('w09')!).choice?.options??[];
}
export function answerTaegun(s:GameState,R:Rules,id:string){
  const opt=taegunOptions(s,R).find(o=>o.id===id);
  if(!opt||!tutChoose(s,'w09',id,R))return false;
  link(s,'w09.answer','T02',[{who:'manager',text:opt.label},...opt.lines]);
  tutDone(s,R,'w09');
  return true;
}

// Called at calendar boundaries and before saving a manual action. Reading a view never writes.
export function deliverStory(s:GameState,R:Rules){
  const t=s.opening?.t4;
  if(!t||s.opening?.flow!=='fixed4'||!weekly(s)||s.mode!=='active'||s.day<32||s.day>75)return;
  const night=s.phase==='night';
  const view=(id:string)=>tutView(s,R,tutScene(id)!);
  const once=(key:string,send:()=>void)=>{
    const flags=t.flags??={};
    if(flags['sent:'+key])return;
    send();
    flags['sent:'+key]='1';
  };
  const record=(rows:TutLine[])=>rows.map(l=>{
    const name=l.who==='manager'?'나':l.who==='ceo'?'대표':s.members.find(m=>m.id===l.who)?.name;
    return name?name+'　'+l.text:l.text;
  });
  if((s.day===74||s.day===75)&&t.flags?.['main:w11'])once('station',()=>link(s,'station','group',read(final.station.slice(11,24))));
  if(s.day===32){
    if(!tutSeen(s,'d5.office')&&!s.firstWeek08?.decision)once('photo',()=>{
      link(s,'photo','group',weeklyCopy(tutScene('d5.office')!).lines.slice(9,26));
      link(s,'photo.time','T02',friday.morning);
    });
    if(!night)return;
    const published=s.feed?.posts.some(p=>p.material==='intro08'&&p.kind==='official'&&p.at<=absNow(s)&&Math.floor(p.at/1440)===32);
    if(published)once('debut-photo',()=>mail(s,'debut-photo',s.group.name+' 첫 단체 사진 공개',
      ['일신기획이 공식 계정에 '+s.members.map(m=>m.name).join('·')+'의 연습실 사진을 공개했다.'],true));
    for(const id of ['d5.posted','d5.held','d5.react-good','d5.fan','d5.internal']){
      if(tutSeen(s,id)||!tutCond(s,R,tutScene(id)!.when))continue;
      if(id==='d5.fan'&&(!published||tutSeen(s,'d5.internal')))continue;
      const rows=view(id).lines;
      if(id==='d5.held'){
        link(s,id,'group',rows.slice(0,6));
        link(s,id+'.time','T02',rows.slice(6));
      }else link(s,id,id==='d5.posted'?'T01':id==='d5.react-good'?'group':'T03',rows);
      tutDone(s,R,id);
    }
  }
  if(s.day===40&&!tutSeen(s,'d6.visit'))once('clip',()=>link(s,'clip','T01',weeklyCopy(tutScene('d6.visit')!).lines.slice(11,22).filter(l=>tutCond(s,R,l.when))));
  if(s.day===48&&!tutSeen(s,'d7.report')){
    mail(s,'report','주간 보고 · 연습실 대관과 다음 주 일정',record(view('d7.report').lines));
    tutDone(s,R,'d7.report');
  }
  const {w08,w09,w10}=script;
  if(s.day===49&&(t.script||s.firstWeek08?.edition)&&!tutSeen(s,'w08'))once('salary',()=>{
    mail(s,'salary','대관료 정산 · 급여 입금',w08.lines.slice(1,3).concat(w08.lines.slice(4,13)).concat(w08.lines.slice(22,28),w08.lines.slice(30,33)));
  });
  if(s.day===56&&s.members.some(m=>m.id==='T02')&&!tutSeen(s,'w09'))once('question',()=>{
    const v=view('w09');
    mail(s,'interview','면접 일정 · 가능한 날짜 세 개',[w08.link.at(-1)!,...w09.lines.slice(0,4)]);
    mail(s,'drive','외근 기록 · 태건이와 옮긴 상자',w09.lines.slice(4,34));
    if(tutFlags(s)['c:w09.reply'])tutDone(s,R,'w09');
    else link(s,'w09.question','T02',[{who:'T02',text:'매니저님, 아까 저랑 같이 상자 옮긴 애 있잖아요.'},...v.lines.slice(34)]);
  });
  if(s.day===63&&(t.script||s.firstWeek08?.edition)&&!tutSeen(s,'w10')&&['T01','T02','T03','T20'].every(id=>s.members.some(m=>m.id===id)))once('estimate',()=>{
    mail(s,'estimate','프로필 촬영 · 개인 사진 견적',w10.lines.slice(44,54));
    mail(s,'shop','촬영 준비 · 숍에서',w10.lines.slice(0,44));
  });
  if(!night)return;
  const key=s.day===49?'w08':s.day===56?'w09':s.day===63?'w10':undefined;
  if(!key||tutSeen(s,key+'.link')||!(tutSeen(s,key)||key==='w09'&&tutFlags(s)['sent:question']))return;
  if(key==='w08'){
    mail(s,'practice','연습 참관 · 준희 자리',w08.after.slice(2,25).concat(w08.after.slice(38)));
    mail(s,'invite','면접 요청', ['안녕하세요. 지원하신 포지션의 면접 일정을 조율하고자 합니다. 가능하신 날짜를 회신해 주세요.']);
  }
  if(key==='w09')mail(s,'shoes','스튜디오 견적 수정 · 구두 세 켤레',w09.after);
  if(key==='w10'){
    mail(s,'monitor','촬영 기록 · 모니터 앞에서',w10.lines.slice(66,115));
    mail(s,'select','원본 687장 · 보정할 사진 다섯 장',w10.after.slice(0,15).concat(w10.after.slice(36)));
  }
  link(s,key+'.link',key==='w08'?'T01':'T02',read(key==='w08'?w08.link.slice(0,-1):script[key].link));
  (t.flags??={})['s:'+key+'.link']='1';
}
