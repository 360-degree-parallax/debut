import type {GameState} from './model';
import type {TutLine,TutView,TutLineView} from './tutscene';
import {part} from './tutscene';
import {absNow,ensureChat} from './chat';
import {weekly} from './weekly-prologue';
import {shortIntro} from './tutorial-b';

export function link(s:GameState,key:string,room:string,rows:Pick<TutLine,'who'|'text'>[]){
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
  const {lines:l,after:a,id}=v,cut=(from:number,until?:number)=>part(l,from,until,v.size?.lines),end=(from:number,until?:number)=>part(a,from,until,v.size?.after);
  const notes=(key:string,title:string,summary:string,rows:TutLineView[])=>{
    if(send&&rows.length)mail(s,key,title,[summary,...rows.map(r=>(r.name?r.name+'　':'')+r.text)]);
  };
  if(s.day===0&&id==='d1.first-practice'&&(v.size?.lines??l.length)>=96){
    // 휴대폰 선택과 자리 조정은 일지에 남기고 영상 확인부터 원문으로 이어 간다.
    notes('tripod','첫 연습 · 삼각대 앞에서','진태건 폰으로 촬영. 넷이 다 나오려면 안준희가 옆 사무실까지 가야 한다는데…',[...cut(0,61),...cut(77,81)]);
    const picked=v.choice?.options.find(o=>o.id===v.choice?.picked);
    const split=(id:string)=>id==='yes'?14:15;
    if(picked)notes('junhee','준희 · 첫 연습 기록',picked.label,part(picked.lines,split(picked.id)));
    notes('practice-end','첫날 연습 일지 · 후렴','같은 후렴 세 번째. 이번엔 누가 뒤로 갔지?',end(0,-12));
    return {...v,lines:[...cut(61,77),...cut(81)],
      choice:v.choice&&{...v.choice,options:v.choice.options.map(o=>({...o,lines:part(o.lines,0,split(o.id))}))},after:end(-12)};
  }
  if(s.day===7&&id==='d2.office'){
    notes('handover','인수인계 · 태건의 폴더','첨부 — 대관 내역, 영수증, 대표님한테 말씀드리기.txt 외. 작성자 진태건.',cut(0,61));
    return {...v,lines:cut(61)};
  }
  // DEC-395: 2~4주차 글은 장면에서 다 읽는다. 톡으로 주고받은 부분은 LINK에도 읽은 대화로 남긴다
  if(!send)return v;
  const kept=(key:string,room:string,rows:TutLineView[])=>{
    link(s,key,room,rows);
    const t=s.chat?.threads.find(x=>x.id==='intro:'+key);
    if(t)t.read=true;
  };
  if(s.day===10&&id==='w02.link')link(s,id,'group',l);
  if(s.day===17&&id==='d3.night')for(const room of ['ceo','T01'])
    kept('w03:'+room,room,l.filter(r=>r.page==='link'&&(r.who===room||room==='T01'&&r.who==='manager')));
  if(s.day===23&&id==='d4.group'){
    kept('w04.group','group',cut(0,24));
    kept('w04.sj','T01',cut(58,73).map((r,i)=>i===0?{...r,who:'T01'}:r));
  }
  return v;
}
