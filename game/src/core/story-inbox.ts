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
    notes('tripod','첫 연습 · 삼각대 앞에서','태건이 폰으로 찍었다. 네 명이 다 나오려면 준희가 옆 사무실까지 가야 한단다.',l.slice(12,81));
    const picked=v.choice?.options.find(o=>o.id===v.choice?.picked);
    if(picked)notes('junhee','준희 · 첫 연습 기록',picked.label,picked.lines.slice(9,picked.id==='yes'?-12:-9));
    notes('practice-end','첫날 연습 일지 · 후렴','매번 같은 노래를 틀어 놓고 조금씩 다른 데를 고쳤다.',a.slice(0,-12));
    return {...v,lines:[...l.slice(0,12),cue('태건이 휴대폰으로 찍어 봤는데, 이번엔 준희가 화면 밖으로 밀려났다.'),...l.slice(81)],
      choice:v.choice&&{...v.choice,options:v.choice.options.map(o=>({...o,lines:[...o.lines.slice(0,9),cue(o.id==='yes'?'한 번만 더 찍어 달라는 말이 벌써 몇 번째였다.':'준희는 내가 왼발 얘기를 한 걸 형들한테 자랑하고 다녔다.'),...o.lines.slice(o.id==='yes'?-12:-9)]}))},after:a.slice(-12)};
  }
  if(s.day===7&&id==='d2.office'){
    notes('handover','인수인계 · 태건의 폴더','대관 시간부터 영수증까지 태건이가 정리해 뒀다.',l.slice(0,61));
    return {...v,lines:[cue('태건이가 정리한 인수인계 폴더를 열어 봤다.'),...l.slice(61)]};
  }
  if(s.day===7&&id==='w02.lyrics'){
    notes('lyrics','연습 일지 · 가사','가사를 맞춰 보던 날의 연습 기록을 남겼다.',l.slice(0,-11));
    return {...v,lines:l.slice(-11)};
  }
  if(s.day===8&&id==='w02.office'){
    notes('office','사무실 · 당사 담당자','연습을 마치고 사무실에서 내일 일정을 확인했다.',l.slice(0,-2));
    return {...v,lines:l.slice(-2)};
  }
  if(s.day===8&&id==='w02.link'){
    chat(id,'group',l.slice(0,-3));
    return {...v,lines:[cue('내일 아홉 시까지. 연습실 문은 내가 열기로 했다.'),...l.slice(-3)]};
  }
  if(s.day===14&&id==='d3.files'&&l.length>95){
    notes('footage','촬영 파일 · 개인 영상','승재가 보낸 영상에서 네 명이 같이 나온 부분을 찾았다.',l.slice(6,94));
    notes('retake','재촬영 · 네 명이 나오는 부분','대표에게 보여 줄 영상은 새로 찍었다.',a.slice(2,76));
    return {...v,lines:[...l.slice(0,6),cue('영상에서 손볼 곳이 있으면 몇 초인지 승재한테 알려 주면 된다고 했다.'),...l.slice(94)],
      after:[...a.slice(0,2),cue('다시 찍은 영상을 넷이 모여서 돌려 봤다.'),...a.slice(76)]};
  }
  if(s.day===14&&id==='d3.night'){
    const rows=l.slice(0,55);
    for(const room of ['ceo','T01'])chat('w03:'+room,room,rows.filter(r=>r.page==='link'&&(r.who===room||room==='T01'&&r.who==='manager')));
    notes('review','퇴근 전 · 영상 검토','대표와 승재에게 영상을 보냈다. 소리를 켜고 다시 들어 봤다.',rows.filter(r=>r.page!=='link'));
    return {...v,lines:l.slice(55)};
  }
  if(s.day===21&&id==='d4.morning'){
    notes('imitate','도하의 성대모사','태건이와 준희 흉내까지 내는 데 몇 분도 안 걸렸다.',l.slice(11,48));
    notes('memo','연습실 메모 · 지난 금요일','누구 이름 옆에 무슨 말을 적어 뒀는지 다시 봤다.',l.slice(85,117));
    chat('w04.files','group',l.slice(117,131));
    chat('w04.limit','T02',l.slice(137,140));
    notes('profiles','멤버 소개 · 태건의 문서','세 줄이면 된다고 했는데 첫 장에 표지가 있었다.',l.slice(140,163));
    return {...v,lines:[...l.slice(0,11),...l.slice(48,85),...l.slice(131,137),...l.slice(163)]};
  }
  if(s.day===21&&id==='d4.group'){
    chat('w04.group','group',l.slice(0,24));
    notes('doha','남도하 · 제가 소개할 멤버는 표승재','도하가 승재에게 보내려던 소개가 회사 메일로 왔다.',l.slice(24,58));
    chat('w04.sj','T01',l.slice(58,73).map((r,i)=>i===0?{...r,who:'T01'}:r));
    return {...v,lines:[...l.slice(73,75),cue('도하의 소개 메일을 읽은 승재가 형이라고 부르라고 한 건 자기였다고 했다.'),...l.slice(75)]};
  }
  return v;
}
