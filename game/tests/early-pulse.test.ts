import {expect,it} from 'vitest';
import {monday,act,R} from './week1';
import {feedNight,feedOnIncident,feedOnTask,feedRelease,feedView,addSignal} from '../src/core/feed';
import {earlyThreads,eligible,publicIntro} from '../src/core/early-pulse';
import {deliverStory} from '../src/core/story-channels';
import {editIntro} from '../src/core/tutscene';
import {deserialize,serialize} from '../src/core/save';
import {rivalDebutNews} from '../src/core/activity';
import {scoopList} from '../src/core/scoop';
import type {TaskResult} from '../src/core/tasks';

function friday(kind:'profile'|'team'='profile'){
  const s=monday();
  s.day=32;s.minute=540;s.phase='morning';
  s.firstWeek08!.video=true;
  editIntro(s,kind);editIntro(s,'ask');editIntro(s,'group');
  return s;
}
const row=(key:string)=>earlyThreads.find(t=>t.key===key)!;
it('첫 기사에는 이름만 있다. 팬 답글은 순차적으로 열리고 같은 날 다시 생성되지 않는다',()=>{
  const s=monday();
  const p=s.feed!.posts.find(x=>x.id===s.feed!.storyLog?.['early:cast'])!;
  expect(p.text).toContain('이름만');
  s.minute=p.at;
  const comments=()=>feedView(s,R).find(x=>x.id===p.id)!.lines;
  expect(comments()).toEqual([]);
  s.minute+=3;
  expect(comments()).toEqual(['모과　재하?']);
  s.phase='night';feedNight(s,R);feedNight(s,R);
  expect(s.feed!.posts.filter(x=>x.text===p.text)).toHaveLength(1);
  expect(s.feed!.buzz.some(x=>x.title.includes('연습 영상'))).toBe(false);
});
it.each(['team','profile'] as const)('예약된 %s의 반응은 실제 발행 시각부터 해당 자료에만 붙는다',kind=>{
  const s=friday(kind);
  expect(act.feed.post(s,'intro08','plain','evening')).toBeNull();
  const at=s.feed!.posts.find(p=>p.material==='intro08')!.at;
  feedRelease(s,R,at-1);
  expect(publicIntro(s,at)).toBeUndefined();
  feedRelease(s,R,at);
  expect(publicIntro(s,at-1)).toBeUndefined();
  s.day++;
  const saved=deserialize(serialize(s));
  expect(eligible(saved,row('left'),at)).toBe(kind==='team');
  expect(eligible(saved,row('order'),at)).toBe(kind==='profile');
  expect(eligible(saved,row('wait'),at)).toBe(false);
});
it('보관 시 초안은 LINK에만 남고 나중에 공개하면 기다리는 글은 닫힌다',()=>{
  const s=friday();editIntro(s,'keep');
  s.day++;deliverStory(s,R);deliverStory(s,R);
  expect(s.chat?.threads.filter(t=>t.id==='intro:saved-intro')).toHaveLength(1);
  expect(eligible(s,row('wait'),33*1440+540)).toBe(true);
  expect(act.feed.post(s,'intro08','plain','morning')).toBeNull();
  feedRelease(s,R);
  expect(eligible(s,row('wait'),33*1440+540)).toBe(false);
  expect(eligible(s,row('order'),33*1440+540)).toBe(true);
});
it('비공개 합동과 공개 연습을 구별한다',()=>{
  const s=monday();
  const train=(id:string)=>feedOnTask(s,R,{def:{id,name:id,area:'실력'},roll:{grade:'success'},
    order:{members:s.members.map(m=>m.id)},event:{id}} as TaskResult);
  train('train_team4');
  expect(s.feed!.signals.some(x=>x.kind==='team')).toBe(false);
  train('train_open');s.day++;train('train_open');
  expect(s.feed!.posts.filter(x=>x.text.startsWith('공개 연습'))).toHaveLength(1);
});
it('같은 BUZZ 제목은 다시 쓰지 않되 서로 다른 사건의 기록을 보존한다',()=>{
  const s=monday();
  const emit=()=>addSignal(s,R,'rest',[]);
  expect(emit()?.buzz).toBeTruthy();
  s.day++;expect(emit()?.buzz).toBeNull();
  s.day=7;expect(emit()?.buzz).toBeNull();
  expect(s.feed!.signals.filter(x=>x.kind==='rest')).toHaveLength(3);
});
it.each([true,false])('두 시스템의 호출 순서와 무관하게 NHF 데뷔 기사 하나만 남는다 %s',first=>{
  const s=monday();s.day=48;s.phase='night';
  if(first)rivalDebutNews(s,R);
  feedNight(s,R);rivalDebutNews(s,R);
  expect(scoopList(s).filter(a=>a.title.includes('NHF'))).toHaveLength(1);
  expect(s.feed!.signals.filter(x=>x.kind==='rival_debut')).toHaveLength(1);
});

it('정산과 두 사람의 부탁은 DM에서 끝나고 실제 보도만 공개 반응으로 이어진다',()=>{
  const s=monday();
  const n=s.feed!.buzz.length;
  for(const id of ['settle_q','duo_request','part_dispute','variety_offer'])feedOnIncident(s,R,id,['T01','T02']);
  expect(s.feed!.buzz).toHaveLength(n);
  feedOnIncident(s,R,'rumor_article',['T01']);
  expect(s.feed!.buzz).toHaveLength(n+1);
});
