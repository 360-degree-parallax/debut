import type {GameState} from './model';
import type {Rules} from './config';
import {absNow} from './chat';
import {tutScene,tutView,tutCond,tutSeen,tutChoose,tutDone,tutFlags,part,beatsLeft,type TutLine,type TutView} from './tutscene';
import {read} from './weekly-scripts';
import {weekly,weeklyCopy} from './weekly-prologue';
import final from '../../data/first-team-final.json';
import script from '../../data/weekly-scripts.json';
import {friday} from './day5';
import days from '../../data/event-days.json';

import {link,mail} from './story-inbox';
import {note,open,when} from './story-mark';
const question='intro:w09.question';
// 툴에서 따로 날을 옮길 수 있는 톡 · 소식. 나머지는 장면에 따라붙는다
const LOOSE=['STORY/photo','STORY/debut-photo','STORY/clip','STORY/station','EARLY/saved-intro'];
// 이벤트 툴에서 장면의 날을 옮기면 따라오는 메일 · 톡도 그날에 간다
const HOME={'w08.link':49,w09:56,'w09.link':56,w10:63,'w10.link':63};
const dayOf=(id:keyof typeof HOME)=>(days.scenes as Record<string,{day?:number}|undefined>)[id]?.day??HOME[id];
export function taegunOptions(s:GameState,R:Rules){
  if(s.day<dayOf('w09')||s.day>=dayOf('w09')+7||!s.chat?.threads.some(t=>t.id===question)||tutFlags(s)['c:w09.reply'])return [];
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
  if(!t||s.opening?.flow!=='fixed4'||!weekly(s)||s.mode!=='active'||(s.day<32||s.day>Math.max(75,dayOf('w09'),dayOf('w09.link'),dayOf('w10'),dayOf('w10.link')))&&!LOOSE.some(ev=>when(s,ev,false)))return;
  const due=(ev:string,orig:boolean)=>when(s,ev,orig)&&open(s,ev);
  const night=s.phase==='night';
  const view=(id:string)=>tutView(s,R,tutScene(id)!);
  const once=(key:string,send:()=>void)=>{
    const flags=t.flags??={};
    if(flags['sent:'+key])return;
    send();
    flags['sent:'+key]='1';
  };
  const letter=(v:TutView)=>part(v.lines,0,-1,v.size?.lines); // 마지막 줄은 다음 주 메일에 적힌다
  const record=(rows:Pick<TutLine,'who'|'text'>[])=>rows.map(l=>{
    const name=l.who==='manager'?'나':l.who==='ceo'?'대표':s.members.find(m=>m.id===l.who)?.name;
    return name?name+'　'+l.text:l.text;
  });
  if(due('STORY/station',s.day===74||s.day===75)&&t.flags?.['main:w11'])once('station',()=>link(s,'station','group',read(final.station.slice(11,24))));
  if(due('EARLY/saved-intro',s.day===33)&&s.firstWeek08?.decision==='keep'&&s.members.some(m=>m.id==='T01')&&s.members.some(m=>m.id==='T20'))once('saved-intro',()=>{
    const video=s.firstWeek08?.draft==='team';
    link(s,'saved-intro','T01',[
      {who:'T01',text:'매니저님 어제 거 저한테 한번만 다시 보내 주세요'},
      {who:'manager',text:video?'영상? 네가 보내 준 거잖아':'사진 네 장 다?'},
      {who:'T01',text:'아뇨 그 밑에 쓰신 거요'},
      {who:'manager',text:'인사말을 뭐 하게?'},
      {who:'T01',text:'준희가 어제 그거 읽어 달래서 제가 옆에서 읽어 줬는데'},
      {who:'T01',text:'얘가 그걸 녹음했어요'},
      {who:'manager',text:'왜ㅋㅋㅋ'},
      {who:'T01',text:'몰라요 지금도 듣고 있어요'},
      {who:'T01',text:s.firstWeek08?.review==='name'?'남도하입니다 하는 데까지는 괜찮은데':'안녕하세요 하는 데까지는 괜찮은데'},
      {who:'T01',text:'제가 중간에 한번 더듬어서'},
      {who:'manager',text:'다시 읽어 주게?'},
      {who:'T01',text:'네 제가 녹음해서 보내 주려고요'}
    ]);
  });
  if(due('STORY/photo',s.day===32)&&!tutSeen(s,'d5.office')&&!s.firstWeek08?.decision)once('photo',()=>{
    link(s,'photo','group',weeklyCopy(tutScene('d5.office')!).lines.slice(9,26));
    link(s,'photo.time','T02',friday.morning);
  });
  const posted=()=>s.feed?.posts.some(p=>p.material==='intro08'&&p.kind==='official'&&p.at<=absNow(s)&&Math.floor(p.at/1440)===32);
  // 옮긴 소식은 올리기로 한 기록을 본다(옮긴 날에는 글이 피드에서 밀려났을 수 있다)
  if(night&&due('STORY/debut-photo',s.day===32)&&(when(s,'STORY/debut-photo',false)?s.firstWeek08?.decision==='posted':posted()))once('debut-photo',()=>{
    const material=s.firstWeek08?.draft==='team'?'단체 연습 영상':'프로필 사진';
    mail(s,'debut-photo',s.group.name+' 첫 '+material+' 공개',
      ['일신기획이 공식 계정에서 '+s.group.name+' 멤버 '+s.members.map(m=>m.name).join('·')+'의 '+material+'을 공개했다.'],true);
  });
  if(due('STORY/clip',s.day===40)&&!tutSeen(s,'d6.visit'))once('clip',()=>link(s,'clip','T01',weeklyCopy(tutScene('d6.visit')!).lines.slice(11,22).filter(l=>tutCond(s,R,l.when))));
  if(s.day===32){
    if(!night)return;
    const published=posted();
    for(const id of ['d5.posted','d5.held','d5.react-good','d5.fan','d5.internal']){
      if(tutSeen(s,id)||!tutCond(s,R,tutScene(id)!.when)||!open(s,'TUT/'+id))continue;
      if(id==='d5.fan'&&(!published||tutSeen(s,'d5.internal')))continue;
      const rows=view(id).lines;
      if(id==='d5.held'){
        link(s,id,'group',part(rows,0,6));
        link(s,id+'.time','T02',part(rows,6));
      }else link(s,id,id==='d5.posted'?'T01':id==='d5.react-good'?'group':'T03',rows);
      tutDone(s,R,id);
    }
  }
  if(s.day===48&&!tutSeen(s,'d7.report')&&open(s,'TUT/d7.report')){
    mail(s,'report','주간 보고 · 다음 주 담당자 확인',record(view('d7.report').lines));
    tutDone(s,R,'d7.report');
  }
  const {w08,w09,w10}=script;
  // DEC-395: 8주 월요일의 월급과 연습 이야기는 장면에서 다 읽는다
  if(s.day===dayOf('w09')&&s.members.some(m=>m.id==='T02')&&!tutSeen(s,'w09')&&open(s,'TUT/w09'))once('question',()=>{
    const v=view('w09');
    mail(s,'interview','면접 일정 회신 요청 · 화·수·목 중 택일',[w08.link.at(-1)!,...w09.lines.slice(0,4)]);
    mail(s,'drive','외근 기록 · 상자 세 개 인계',w09.lines.slice(4,34));
    if(tutFlags(s)['c:w09.reply'])tutDone(s,R,'w09');
    else link(s,'w09.question','T02',[{who:'T02',text:'매니저님 혹시 아까 저랑 상자 나르던 친구 기억나세요?'},...v.lines.slice(34)]);
  });
  if(s.day===dayOf('w10')&&(t.script||s.firstWeek08?.edition)&&!tutSeen(s,'w10')&&['T01','T02','T03','T20'].every(id=>s.members.some(m=>m.id===id)))once('estimate',()=>{
    mail(s,'estimate','견적 검토 요청 · 개인 촬영 4인분',w10.lines.slice(44,54));
    mail(s,'shop','촬영 준비 · 헤어 및 의상 확인',w10.lines.slice(0,44));
  });
  if(!night)return;
  const key=(['w08','w09','w10'] as const).find(k=>s.day===dayOf(`${k}.link`)&&!tutSeen(s,k+'.link'));
  if(!key||!open(s,'TUT/'+key+'.link')||!(tutSeen(s,key)||key==='w09'&&tutFlags(s)['sent:question']))return;
  if(key==='w08'&&beatsLeft(s))return; // 연습 구경까지 읽은 뒤에 승재 톡이 온다
  if(key==='w08')mail(s,'invite','면접 요청', ['안녕하세요. 보내 주신 이력서를 보고 연락드립니다. 화·수·목 오전 10시 중 면접 가능한 날을 알려 주세요. 어려우시면 편하신 시간대를 함께 적어 주시면 됩니다.']);
  if(key==='w09')mail(s,'shoes','견적 수정 요청 · 구두는 세 켤레만 부탁드립니다',w09.after);
  if(key==='w10'){
    mail(s,'monitor','현장 메모 · 모니터 확인 및 촬영 순서',w10.lines.slice(66,115));
    mail(s,'select','원본 687장 전달 · 보정할 다섯 장의 파일 번호를 알려 주세요',w10.after.slice(0,15).concat(w10.after.slice(36)));
  }
  link(s,key+'.link',key==='w08'?'T01':'T02',key==='w08'?letter(view('w08.link')):read(script[key].link));
  (t.flags??={})['s:'+key+'.link']='1';
  note(s,R,'TUT/'+key+'.link');
}
