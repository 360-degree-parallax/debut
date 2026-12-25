import {expect,it,vi} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {draft} from '../src/core/studio';
import {ensureHand} from '../src/core/hand';
import {ensureFeed} from '../src/core/feed';
import {ensureChat} from '../src/core/chat';
import {sendReply} from '../src/core/post';
import {answerStory} from '../src/core/studio-events';
import {chooseAfter} from '../src/core/after-broadcast';
import {nextPrompt,recordPrompt} from '../src/core/daily-rhythm';
import {nightExtra,actionableOffers} from '../src/core/night-rhythm';
import {runWeekdays} from '../src/core/week-auto';
import {serialize,deserialize} from '../src/core/save';

function night(){
  const s=newStoryGame(5);
  act.nameCompany(s,'일신기획');act.prologue(s,'매니저','f','nerve');
  act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
  s.day=16;s.hand=null;s.phase='morning';ensureHand(s,R);
  s.minute=1200;s.phase='night';s.incidents=[];s.studio=draft(s,R);
  s.studio.receipts=[{id:'practice',day:s.day,task:'practice_group',members:[],title:'합동 연습',
    minutes:60,parallel:{},grade:'success',note:''}];
  const ch=ensureChat(s);ch.day=s.day;ch.threads=[];ch.call=null;
  return s;
}

it('새 선택의 우선순위와 주 경계 · 미리보기는 소진하지 않음',()=>{
  const s=night(),before=serialize(s);
  const list=(['individual','pair','production','field'] as const).map(kind=>({day:s.day,id:kind,kind}));
  expect(nextPrompt(s,list)?.kind).toBe('field');
  expect(nextPrompt(s,list.slice(0,3))?.kind).toBe('production');
  expect(serialize(s)).toBe(before);
  expect(recordPrompt(s,list[3]!)).toBe(true);
  const t=deserialize(serialize(s));
  expect(recordPrompt(t,list[3]!)).toBe(false);
  t.day++;
  expect(nextPrompt(t,[{...list[0]!,day:t.day}])).toBeUndefined();
  t.day=21;
  expect(recordPrompt(t,list[0]!)).toBe(false);
  expect(nextPrompt(t,[{...list[0]!,day:t.day}])?.kind).toBe('individual');
});

it('검수와 진행 중인 선택 앞에 새 생활 장면을 내보내지 않는다',()=>{
  const s=night();
  expect(nightExtra(s,R,false).moment).toBeTruthy();
  expect(nightExtra(s,R,true)).toEqual({});
  expect(nightExtra(s,R,false,true).moment).toBeUndefined(); // 저녁 반응(DEC-338)이 답을 기다리는 밤
  ensureFeed(s,R).tasks=[{uid:'review',member:'T01',kind:'draft',status:'open',item:40,day:s.day,chosen:null}];
  expect(nightExtra(s,R,false)).toEqual({});
});

it('저장한 장면은 연락 뒤에도 이어지고 답변과 날짜를 구분한다',()=>{
  const s=night();
  s.studio!.stories=[{id:'story',source:'test',lead:'T01',cast:['T01'],day:s.day,title:'연습',body:'본문',
    options:[{label:'다시 보기',result:'완료',later:'다음'}]}];
  ensureChat(s).used['scene:day']=s.day;
  const t=deserialize(serialize(s)),before=serialize(t);
  expect(nightExtra(t,R,false)).toMatchObject({resume:true,story:{id:'story'}});
  expect(serialize(t)).toBe(before);
  expect(answerStory(t,'story','test',0)).toBe(true);
  expect(answerStory(t,'story','test',0)).toBe(false);
  expect(nightExtra(t,R,false).resume).toBe(false);
  t.day++;
  expect(nightExtra(t,R,false).story).toBeUndefined();
});

it('사전 녹화에서 답을 고르기 전에 나갔다 돌아오면 원래 선택만 남는다',()=>{
  const s=night();
  s.afterBroadcast={visits:{},aired:{},seen:{intro:s.day},moment:{day:s.day,id:'intro',kind:'prerec',lines:['인사']}};
  const t=deserialize(serialize(s));
  expect(nightExtra(t,R,false).resume).toBe(true);
  chooseAfter(t,0);chooseAfter(t,1);
  expect(nightExtra(t,R,false)).toMatchObject({resume:false,after:{choice:0}});
});

it('보류한 제안은 마감일에만 다시 보이며 기한이 같으면 받은 순서다',()=>{
  const s=night();
  const card={need:null,task:'field_shoot',kind:'chance' as const,expires:s.day,members:[],reason:'',day:s.day,approach:null};
  s.hand!.cards=[{...card,uid:'later',expires:s.day+1},{...card,uid:'held'},{...card,uid:'today'}];
  for(const id of ['held','later'])expect(sendReply(s,R,id,{kind:'hold'}).ok).toBe(true);
  const before=serialize(s);
  expect(actionableOffers(s).map(c=>c.uid)).toEqual(['held','today']);
  expect(serialize(s)).toBe(before);
  s.day++;
  expect(actionableOffers(s).map(c=>c.uid)).toEqual(['later']);
});

it('업무 도중 질문을 저장한 채 복귀하면 시간을 흘리지 않는다',()=>{
  const s=night();
  const job={task:'train_joint',members:['T01','T02'],approach:'order'};
  s.phase='running';s.minute=510;s.running={order:{...job,uid:'test'},startedAt:480,endsAt:660};
  s.studio!.checkIn={day:s.day,at:510,job};
  const t=deserialize(serialize(s)),before=serialize(t);
  const finish=vi.fn();
  expect(runWeekdays(t,R,{start:vi.fn(),finish,endDay:()=>true})).toEqual({days:0,stop:'choice'});
  expect(finish).not.toHaveBeenCalled();
  expect(serialize(t)).toBe(before);
});
