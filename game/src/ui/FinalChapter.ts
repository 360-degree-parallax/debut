import { note } from '../core/story-mark';
import {link,mail} from '../core/story-inbox';
import {meeting} from '../core/weekend';
import script from '../../data/first-team-final.json';
import {monthClosed} from '../core/edition';
import {RULES} from '../core/config';
import EDITION from '../../data/edition-ui.json';
import type {GameState} from '../core/model';
import {firstTeam} from './StoryArt';
import {read} from '../core/weekly-scripts';

type Question='train'|'seat'|'time';
export function finalChapter(s:GameState){
  const o=s.opening;
  if(!s.firstWeek08?.free||o?.flow!=='fixed4'||!o.t4)return;
  const flags=o.t4.flags??{};
  function chapter(key:string,title:string,rows:string[],question?:Question,cut=false){
    const step=Number(flags['page:'+key])||0;
    const lines=read(rows).map((l,i)=>({...l,text:l.text.replaceAll('{그룹}',s.group.name),
      name:l.name??(l.who==='manager'?s.manager.name:l.who==='ceo'?'대표':s.members.find(m=>m.id===l.who)?.name),
      storyCut:cut&&i>=2?'w12':undefined}));
    return {key,title,lines,step,options:question?script[question]:undefined};
  }
  // 무료 마지막 날(DEC-359): 둘째 월말 평가와 정산을 닫으면 다음 이야기 예고
  if(s.day===RULES.release.freeThroughDay&&monthClosed(s,s.day)&&!flags['main:free'])
    return chapter('preview','다음 이야기 · '+EDITION.lastDay.title.replace('\n',' '),EDITION.lastDay.lines);
  if(s.day===27&&monthClosed(s,27)&&!flags['main:w04']){
    return chapter('month','WEEK 04 · 한 달',[...script.month.slice(0,2),...script.month.slice(19,23),...script.month.slice(48,61),...script.month.slice(67,69),...script.month.slice(73,80),...script.month.slice(98)]);
  }
  if(!firstTeam(s.members.map(m=>m.id)))return;
  function branch(key:Question,title:string,start:string[],end:string[],cut=false){
    const opt=script[key][Number(flags['answer:'+key])];
    return opt?chapter(key+'.reply',title,['나:'+opt.label,...opt.lines,...end])
      :chapter(key,title,start,key,cut);
  }
  if(!flags['main:w11']&&((s.day===74&&s.phase==='night')||s.day===75))
    return branch('train','WEEK 11 · 떨어지면 뭐 해요?',script.car,[...script.station.slice(0,11),...script.station.slice(24)]);
  const e=o.evals?.filter(x=>x.debut).at(-1);
  if(!e?.seen||e.day<83||s.day<e.day)return;
  if(!flags['main:w12']&&s.day<=e.day+1){
    const resume=flags['resume:seen']?[]:[...(flags['main:w11']?script.memory:[]),...script.resume];
    if(e.pass){
      const photo=flags['c:w10.reply'];
      return branch('seat','WEEK 12 · 명단',[...resume,...script.list,
        ...(photo==='A'?script.portrait:photo==='B'?script.crop:script.phone),...script.show],script.exit,!!resume.length);
    }
    if(!flags['resume:seen']){
      const call=[...script.call];
      if(flags['c:w08.reply']==='B'&&!meeting(s,s.day+((5-s.day%7+7)%7||7),'am'))call[2]='진태건:저희 열 시에 잡아 놓은 거요. 그 앞에 아홉 시도 비어요?';
      const shoot=[...script.shoot];
      if(meeting(s,s.day+((5-s.day%7+7)%7||7),'am'))
        shoot[2]='나:그럼 제일 먼저 비는 시간이 언제래? 나도 그때 갈게.';
      return branch('time','WEEK 12 · 대관 전화',[...resume,...call],
        flags['s:w09']?shoot:shoot.slice(2),true);
    }
  }
  if(!e.pass&&Number(flags['shoot:day'])===s.day&&!flags['shoot:done']){
    const available=s.mode==='active'&&!meeting(s,s.day,'am');
    return chapter('shoot','토요일 · 안무 두 개',available?script.sat:script.cancel);
  }
}

export function finishChapter(s:GameState,key:string,index?:number){
  const current=finalChapter(s);
  if(!current||current.key!==key)return;
  const f=s.opening!.t4!.flags??={};
  if(current.options){
    if(index===undefined||!current.options[index])return;
    f['answer:'+key]=String(index);
    note(s,RULES,'FINAL/'+key,String(index),key==='seat'?'7':key==='time'?'5':'main');
  }else switch(key){
    case 'month':{
      const rows=script.month.map(l=>l.replaceAll('{그룹}',s.group.name));
      mail(s,'friend','개인 메모 · 첫 출근 날부터 한 달',['대화 검색 결과  ·  일신기획. 내가 첫날 뭐랬더라?',...rows.slice(2,19),...rows.slice(23,48)]);
      link(s,'month.photos','group',read([...rows.slice(61,67),...rows.slice(69,73),...rows.slice(80,98)]));
      f['main:w04']='1';break;
    }
    case 'preview':f['main:free']='1';break;
    case 'train.reply':f['main:w11']='1';break;
    case 'seat.reply':f['main:w12']='1';break;
    case 'time.reply':
      f['resume:seen']='1';
      f['shoot:day']=String(s.day+((5-s.day%7+7)%7||7));
      break;
    case 'shoot':f['shoot:done']='1';break;
  }
  delete f['page:'+key];
  if(!current.options)note(s,RULES,'FINAL/'+key.split('.')[0]!);
}
