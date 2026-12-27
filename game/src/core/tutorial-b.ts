import {friday} from './day5';
// 원본을 수정하지 않고 완결된 에피소드 단위로 묶는다. 저장에는 진행 표시만 남긴다.
import type {GameState} from './model';
import type {TutScene} from './tutscene';
import {RULES,type Fixture} from './config';
import {beginWeek08} from './first-week08';
import {startValues} from './stat';

export function beginTutorialB(s:GameState,F:Fixture){
  const fresh=!s.firstWeek08;
  beginWeek08(s,F,'B');
  if(fresh&&s.firstWeek08)startValues(s,RULES);
}
export const editionB=(s:GameState)=>s.firstWeek08?.edition==='B';
export const shortIntro=(s:GameState)=>editionB(s)&&!s.opening?.t4?.skipped&&!s.opening?.skipTips;

// 본편 자유 편성은 안내만 끈다. 금요일 본문과 다음날 도착하는 댓글은 유지한다.
export const fridayStory=(s:GameState)=>!!s.firstWeek08?.free||shortIntro(s);

// 첫날 밤 준희의 첫 연락과 단톡 초대는 LINK 탭 안에서 읽는다. 짧은 도입과 「첫 일정 잡기」 뒤 자유 편성(안내 꺼짐) 모두 같은 길.
// 새 저장(첫 주 상태가 있는 판)만 해당하고, 그 전 저장은 예전처럼 장면 창에서 읽는다.
export function firstContact(s:GameState){
  const flags=s.opening?.t4?.flags;
  return !!s.firstWeek08&&s.day===0&&s.phase==='night'&&!!flags?.['s:d1.leave']&&!flags['s:d1.group'];
}

// 본편 자유 편성은 같은 두 대화를 8일째 아침에 이어 읽는다(WEEK 02 인수인계). 이때도 따로 창을 띄우지 않고 LINK 탭 안에서 읽는다(DEC-354).
// firstContact와 달리 이미 받은 다른 대화를 감추거나 날짜를 막지 않는다.
export function contactScene(s:GameState){
  if(firstContact(s))return true;
  const flags=s.opening?.t4?.flags;
  return !!s.firstWeek08?.free&&s.day===7&&(s.phase==='morning'||s.phase==='queue')
    &&!!flags?.['s:d1.leave']&&!flags['s:d1.group'];
}

export const extras = [
  {id:'b.age',title:'첫날 점심 · 몇 살 같냐?',source:'d1.meet',from:51,until:65,day:1},
  {id:'b.handover',title:'태건 · 인수인계 폴더',source:'d2.office',from:0,until:61,day:1},
  {id:'b.ticket',title:'화요일 연습실 · 정기권 끊으실래요?',source:'d2.practice',from:0,until:21,day:2},
  {id:'b.mirror',title:'첫 합동 연습 · 거울 너머',source:'d1.rehearsal',from:0,until:57,day:1},
  {id:'b.drama',title:'도하 · 여덟 번째 레인',source:'d1.meet',from:26,until:51,day:3}
] as const;

export function sideScene(id:string,scenes:TutScene[]):TutScene|undefined{
  const part=extras.find(p=>p.id===id);
  if(!part)return;
  const source=scenes.find(x=>x.id===part.source)!;
  return {id,chapter:part.title,day:id==='b.drama'?3:source.day,slot:'intro',art:source.art,lines:source.lines.slice(part.from,part.until)};
}
export function editScene(sc:TutScene,scenes:TutScene[],practiceV2=false,day2=false):TutScene{
  switch(sc.id){
    case 'd5.office': return {...sc,lines:[...sc.lines,...friday.morning],end:{go:'news',label:'첫 인사 확인하기'}};
    case 'd5.held': return {...sc,art:'tut/practice',chapter:'DAY 5 · 퇴근 전',lines:[...sc.lines,...friday.keep]};
    case 'd1.meet': return {...sc,lines:[...sc.lines.slice(0,26),...sc.lines.slice(51)]};
    case 'd1.night':
      if(practiceV2)return {...sc,lines:[
        {...sc.lines[0]!,text:'안준희가 내 쪽으로 휴대폰을 기울였다.'},
        {...sc.lines[2]!,text:'분명 조금 전까지만 해도 제 발이 나오네 마네 하던 애가 제 차례가 되자 카메라라도 있는 양 거울을 향해 웃어 보였다.'},
        ...sc.lines.slice(3)
      ]};
      return {...sc,lines:sc.lines.map(l=>({...l,text:l.text.replace('내 옆에 앉아 진태건이 잘 보이네 마네 하던','벽에 바짝 붙어 제 발이 나오네 마네 하던')}))};
    case 'b.drama': return {...sc,lines:[{...sc.lines[0]!,text:'사실 남도하는 프로필을 받기 전부터 알고 있었다.'},...sc.lines.slice(1)]};
    case 'd3.files':return {...sc,lines:sc.lines.filter(l=>l.when!=='f:d1.greet=B')};
    case 'd1.greet': {
      const playback=scenes.find(x=>x.id==='d3.files')!.lines
        .filter(l=>l.when==='f:d1.greet=B')
        .map(l=>({...l,text:l.text.replace('그날 매니저님','방금 매니저님')}));
      return {...sc,day:2,after:[...(sc.after??[]),...playback],chapter:'DAY 3 · 첫 단체 인사',
        lines:[{...sc.lines[0]!,text:'야, 그럼 우리 다 같이 하나 찍자.'},...sc.lines.slice(1)]};
    }
    case 'd2.office': return {...sc,time:'07:55',lines:[{...sc.lines[61]!,text:'사무실에 들어와 자리에 앉은 지 얼마 지나지 않아 안준희가 들어왔다.'},...sc.lines.slice(62)]};
    case 'd2.practice': return day2
      ? {...sc,slot:'morning',time:'11:00',lines:sc.lines.slice(54),end:{label:'오후 일정 확인하기'}}
      : {...sc,lines:sc.lines.slice(21)};
    case 'd2.junhee': return {...sc,lines:sc.lines.map(l=>l.text.includes('화장실 휴지까지')
      ? {...l,text:'일단 오늘 아침에 알게 된 바로는, 이 회사에서 지금까지 진태건이 하던 일은 대체로 내 일이 되는 것 같았다.'}:l)};
    case 'd2.doha': return {...sc,day:3,time:undefined,end:{go:'chat',label:'LINK 열기'},chapter:'DAY 4 · 도하의 질문',
      lines:sc.lines.map(l=>({...l,text:l.text.replace('어제 말씀하신 거요.', '아까 말씀하신 거요.').replace('어제?', '아까?')}))};
    default:return sc;
  }
}
