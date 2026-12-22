import type {GameState} from './model';
import type {TutLine,TutView,TutLineView} from './tutscene';
import {absNow,ensureChat} from './chat';
import {weekly} from './weekly-prologue';
import {shortIntro} from './tutorial-b';

export function link(s:GameState,key:string,room:string,rows:TutLine[]){
  if(!rows.length)return;
  const chat=ensureChat(s),id='intro:'+key,at=absNow(s);
  if(chat.threads.some(t=>t.id===id))return;
  const group=room==='group';
  chat.threads.push({id,tpl:id,room,at,kind:group?'group':room==='ceo'?'outsider':'member',members:group?s.members.map(m=>m.id):room==='ceo'?[]:[room],
    lines:rows.map(l=>({at,from:l.who||'system',text:l.text,...(!l.who?{kind:'note' as const}:{})})),
    status:'done',turn:-1,chosen:[],vars:{},read:false});
}
const summaries:Record<string,string>={
  report:'다음 주 담당자 적기. 뒷장에 적을 것. 짜장 하나, 짬뽕 하나 바로 아래.',
  salary:'대관료 두 달 치 입금 확인. 근데 나한테 온 입금 알림은…',
  practice:'맨 앞자리에서 본 후렴. 안준희가 어디가 좋았냐는데 왜 자꾸 표승재 손만 생각나지?',
  interview:'후보는 화·수·목 오전 10시. 수요일 오후로 옮길 수 있는지 문의할 것.',
  drive:'상자 세 개, 가는 데도 세 군데. 진태건이 같이 연습하던 친구는 다음 달부터 출근이란다.',
  shoes:'촬영 인원 4명 그대로. 남도하만 개인 구두 지참. 대여 수량만 3으로 수정.',
  estimate:'대표 의견 — 단체 사진에서 한 명씩 잘라 쓰면? 작업 담당자 미정. 아마 나.',
  shop:'남도하 앞머리 참고용. 7화 수영장 장면 찾아 두기.',
  monitor:'표승재가 찾는 컷 번호 확인. 별표를 하나만 쳐 놓을걸.',
  select:'스튜디오 회신은 파일명으로. 단체 컷은 구두 네 켤레 다 나온 것부터.',
};
export function mail(s:GameState,key:string,title:string,rows:string[],news=false){
  const id='story:'+key;
  if(s.inbox.some(m=>m.id===id))return;
  s.inbox.push({id,day:s.day,minute:s.minute,channel:news?'news':'mail',from:'system',to:'manager',read:false,
    text:[title,...(summaries[key]?[summaries[key]]:[]),...rows].join('\n')});
}

// Split the resolved script, so only dialogue from the chosen path reaches the inbox.
// Preview and replay are pure. Delivery happens only on scene completion.
export function tutorialChannels(s:GameState,v:TutView,send=false):TutView{
  if(!weekly(s)&&!(s.day===0&&shortIntro(s)))return v;
  const {lines:l,after:a,id}=v;
  const notes=(key:string,title:string,summary:string,rows:TutLineView[])=>{
    if(send&&rows.length)mail(s,key,title,[summary,...rows.map(r=>(r.name?r.name+'　':'')+r.text)]);
  };
  const chat=(key:string,room:string,rows:TutLineView[])=>{
    if(send)link(s,key,room,rows);
  };
  const cue=(text:string):TutLineView=>({who:'',name:'',text});
  if(s.day===0&&id==='d1.first-practice'&&l.length>=96){
    notes('tripod','첫 연습 · 삼각대 앞에서','진태건 폰으로 촬영. 넷이 다 나오려면 안준희가 옆 사무실까지 가야 한다는데…',l.slice(12,81));
    const picked=v.choice?.options.find(o=>o.id===v.choice?.picked);
    if(picked)notes('junhee','준희 · 첫 연습 기록',picked.label,picked.lines.slice(9,picked.id==='yes'?-12:-9));
    notes('practice-end','첫날 연습 일지 · 후렴','같은 후렴 세 번째. 이번엔 누가 뒤로 갔지?',a.slice(0,-12));
    return {...v,lines:[...l.slice(0,12),cue('진태건 폰으로 찍어 보니 셋은 잘 나왔다. …안준희 어디 갔어?'),...l.slice(81)],
      choice:v.choice&&{...v.choice,options:v.choice.options.map(o=>({...o,lines:[...o.lines.slice(0,9),cue(o.id==='yes'?'한 번만 더요. 방금도 딱 한 번만 더랬는데.':'안준희가 형들한테 벌써 세 번째 자랑 중이다. 내가 왼발까지 봤다고.'),...o.lines.slice(o.id==='yes'?-12:-9)]}))},after:a.slice(-12)};
  }
  if(s.day===7&&id==='d2.office'){
    notes('handover','인수인계 · 태건의 폴더','첨부 — 대관 내역, 영수증, 대표님한테 말씀드리기.txt 외. 작성자 진태건.',l.slice(0,61));
    return {...v,lines:[cue('인수인계 폴더 작성자가… 진태건?'),...l.slice(61)]};
  }
  if(s.day===9&&id==='w02.lyrics'){
    notes('lyrics','연습 일지 · 가사','남도하 파트 다시 듣기. 이번엔 가사 안 보고.',l.slice(0,-11));
    return {...v,lines:l.slice(-11)};
  }
  if(s.day===10&&id==='w02.office'){
    notes('office','사무실 · 당사 담당자','내일 일정표 수정. 담당자 연락처가 아직 진태건 번호인 곳 확인할 것.',l.slice(0,-2));
    return {...v,lines:l.slice(-2)};
  }
  if(s.day===10&&id==='w02.link'){
    chat(id,'group',l.slice(0,-3));
    return {...v,lines:[cue('내일 아홉 시. 열쇠는 나한테 있고…'),...l.slice(-3)]};
  }
  if(s.day===14&&id==='d3.files'&&l.length>95){
    notes('footage','촬영 파일 · 개인 영상','표승재가 보낸 파일에서 네 명이 전부 나오는 구간 찾기. 찍는 애도 포함해서.',l.slice(6,94));
    notes('retake','재촬영 · 네 명이 나오는 부분','새로 찍은 두 버전 비교. 남도하가 화면에서 빠지는 구간 확인.',a.slice(2,76));
    return {...v,lines:[...l.slice(0,6),cue('영상에서 손볼 곳이 있으면 몇 초인지 승재한테 알려 주면 된다고 했다.'),...l.slice(94)],
      after:[...a.slice(0,2),cue('다시 찍은 영상을 넷이 모여서 돌려 봤다.'),...a.slice(76)]};
  }
  if(s.day===14&&id==='d3.night'){
    const rows=l.slice(0,55);
    for(const room of ['ceo','T01'])chat('w03:'+room,room,rows.filter(r=>r.page==='link'&&(r.who===room||room==='T01'&&r.who==='manager')));
    notes('review','퇴근 전 · 영상 검토','대표에게 2차본 전송. 표승재에게 원본 전달. 이어폰 끼고 소리 확인할 것.',rows.filter(r=>r.page!=='link'));
    return {...v,lines:l.slice(55)};
  }
  if(s.day===21&&id==='d4.morning'){
    notes('imitate','도하의 성대모사','진태건, 안준희까지는 알겠어. 그다음 사람은…',l.slice(11,48));
    notes('memo','연습실 메모 · 지난 금요일','메모 마지막 줄에 남도하. 그 뒤에 아무것도 없음. 왜?',l.slice(85,117));
    chat('w04.files','group',l.slice(117,131));
    chat('w04.limit','T02',l.slice(137,140));
    notes('profiles','멤버 소개 · 태건의 문서','요청 분량 세 줄. 첨부 첫 장은 표지.',l.slice(140,163));
    return {...v,lines:[...l.slice(0,11),...l.slice(48,85),...l.slice(131,137),...l.slice(163)]};
  }
  if(s.day===21&&id==='d4.group'){
    chat('w04.group','group',l.slice(0,24));
    notes('doha','남도하 · 제가 소개할 멤버는 표승재','수신인 확인 필요. 맨 아래 ‘형한테’부터 어디까지 읽어도 되지?',l.slice(24,58));
    chat('w04.sj','T01',l.slice(58,73).map((r,i)=>i===0?{...r,who:'T01'}:r));
    return {...v,lines:[...l.slice(73,75),cue('도하의 소개 메일을 읽은 승재가 형이라고 부르라고 한 건 자기였다고 했다.'),...l.slice(75)]};
  }
  return v;
}
