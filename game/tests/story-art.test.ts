import { expect,it } from 'vitest';
import { depositArt, dormLight, firstTeam, linkHeader, scoopArt, storyAttachment } from '../src/ui/StoryArt';
import { CHAT } from '../src/core/chat';
import { profileOf } from '../src/core/profile';
import { practiceLog } from '../src/core/day1-practice';
import { secondPracticeLog } from '../src/core/day2-practice';
import { newTestGame } from '../src/game';
import first from '../data/day1-practice.json';
import second from '../data/day2-practice.json';
import final from '../data/first-team-final.json';
import week02 from '../data/week02-additions.json';
import rival8 from '../data/rival-week8.json';
const files=import.meta.glob('../public/art/story/*.webp');
const rooms=import.meta.glob('../public/backgrounds/*.webp');
const exists=(path?:string)=>expect(files['../public/'+path]).toBeDefined();
const ids=['T01','T02','T03','T20'];
it('신규 원화 114장과 LINK 저장 취미 8종, 사진 4종, 헤더 4종',()=>{
  expect(Object.keys(files)).toHaveLength(114);
  for(const key of ['w08','w10','w12','w13','w17','w34','w54','w68','w88','w104','w108']) exists('art/story/'+key+'.webp');
  let n=0;
  for(const id of ids){
    exists(linkHeader(id,'plain-mic'));
    expect(linkHeader(id,'ma-doha-alley')).toBeUndefined();
    expect(linkHeader(id,'plain-mic',true)).toBeUndefined();
    for(const h of profileOf(id)!.hobbies){exists(storyAttachment('lf_hobby_photo',id,h)?.src);n++;}
  }
  expect(n).toBe(8);
  expect(storyAttachment('lf_hobby_photo','T01','요리')).toBeUndefined();
  expect(storyAttachment('lf_hobby_photo','T20')).toBeUndefined();
  const general=CHAT.templates.filter(t=>t.fmt==='photo').map(t=>storyAttachment(t.id,'T01')).filter(Boolean);
  expect(general).toHaveLength(4);
  for(const photo of general)exists(photo?.src);
});
it('공개 기사에만 지정한 편집 이미지를 쓴다',()=>{
  for(const k of ['eval1_done','first_video','rival_debut','concept_reveal'])exists(scoopArt('feed:news:'+k+':d18'));
  expect(scoopArt('incident:first_video:d1')).toBeUndefined();
  expect(scoopArt('feed:news:eval1_before:d5')).toBeUndefined(); // 그림을 뺀 기사는 장소 배경(DEC-317)
});
it('첫 팀과 정산 개별 컷, 숙소 시간대',()=>{
  expect(firstTeam(ids)).toBe(true);
  expect(firstTeam(ids.slice(1))).toBe(false);
  for(const id of ids){exists(depositArt(id,'paid'));exists(depositArt(id,'settle'));}
  expect(depositArt('T04','paid')).toBeUndefined();
  expect(new Set([480,1080,1290].map(dormLight)).size).toBe(3);
  for(const t of [0,360,1020,1200])expect(rooms['../public/'+dormLight(t)]).toBeDefined();
});
it('대화가 나올 때만 의자, 삼각대, 앞머리 컷을 연다',()=>{
  const log=practiceLog(480,'매니저','yes');
  for(const [i,word] of [[5,'맨 앞줄'],[11,'삼각대']] as const){
    const cue=first.opening[0]!.lines[i];
    expect(cue).toContain(word);expect(log.some(l=>l.text===cue)).toBe(true);
  }
  const cue=second.start[1]!.lines[9];
  expect(cue).toContain('표승재가 안준희의 앞머리');
  expect(secondPracticeLog(newTestGame(),480).some(l=>!l.who && l.text===cue)).toBe(true);
});

import { birthdayPhoto, lineCut, dialogueCut, evaluationCut, lineupArt, storyPath, taskStill } from '../src/ui/StoryArt';
import { tutScene, tutView } from '../src/core/tutscene';
import { forceIncident, chooseIncident } from '../src/core/incidents';
import { Rng } from '../src/core/rng';
import { newStoryGame, R, act } from '../src/game';

function quartet(){
  const s=newStoryGame(12345);
  act.nameCompany(s,'일신기획');act.prologue(s,'매니저','f','nerve');
  act.t4.done(s,true);act.t4.nameGroup(s,'DEBUT');act.t4.done(s,false);
  return s;
}
it('조건으로 줄 수가 달라져도 해당 장면의 실제 문장에만 삽화가 붙는다',()=>{
  const s=quartet();
  for(const [scene,keys] of Object.entries({
    'd1.pro-b':[],'d1.door':[],'d1.call':Array(4).fill('w1-00-taegon'),'d1.meet':[...Array(2).fill('w1-00-junhee'),...Array(2).fill('w1-00-seungjae'),...Array(2).fill('w1-00-doha')],'d1.call-b':['w1-01'],
    'b.mirror':[...Array(4).fill('w1-02-junhee-chair'),...Array(4).fill('w1-03-taegon-mark')],'d1.night':['w1-04-doha-center',...Array(4).fill('w1-06a-taegon-question'),...Array(3).fill('w1-06b-seungjae-glance')],'d7.report':['ceo-report'],'d7.exit':[],'d6.ask':['w06-doha-ask','w06-doha-ask'],
  })){
    const v=tutView(s,R,tutScene(scene)!);
    expect(v.lines.map(l=>l.add?undefined:lineCut(scene,l)).filter(Boolean),scene).toEqual(keys);
    for(const key of keys)exists(storyPath(key));
  }
  expect(dialogueCut('d1.pro-a','어, 태건아.')).toBeUndefined();
  expect(dialogueCut('d7.exit','테이프랑 같이 있을 텐데')).toBeUndefined();
});
it('4주 도하가 휴대폰을 내미는 두 줄에만 그림이 붙는다',()=>{
  expect(final.morning.map(l=>l.replace(/^(나|남도하|표승재|진태건|안준희):/,'')).filter(l=>dialogueCut('w4.intro',l))).toEqual(['여기서요.','남도하가 휴대폰을 내밀었다.']);
  exists(storyPath('w04-doha-phone'));
});
it('2주 · 5주 · 8주 새 그림은 정한 줄에만 붙는다',()=>{
  const at=(id:string,texts:string[])=>texts.filter(t=>dialogueCut(id,t));
  expect(at('w02.monitor',week02.monitor.map(l=>l.replace(/^(나|표승재):/,'')))).toEqual(['화면 속 표승재가 웃었다.','거울 속의 나도 따라서 웃었다.']);
  expect(at('d5.office',tutScene('d5.office')!.lines!.map(l=>l.text))).toEqual(['있지?','네.','그거 말고 한 장 더 있을 거야. 배 안 긁는 거.']);
  const bell=rival8.find(x=>x.id==='w08.side-bell')!;
  expect(at('w08.side-bell',bell.lines.map(l=>l.text))).toEqual(['형, 녹음됐어요?','어. 조용히 좀 해 봐.']);
  for(const k of ['w02-seungjae-monitor','w05-ceo-photo','w08-seungjae-record'])exists(storyPath(k));
});
it('깜짝 파티의 답장에만 생일 당사자의 사진을 붙인다',()=>{
  for(const id of ids)for(const choice of ['party','msg','later']){
    const s=quartet();
    const inc=forceIncident(s,'birthday',[id])!;
    expect(birthdayPhoto(s,s.inbox.at(-1))).toBeUndefined();
    chooseIncident(s,inc.uid,choice,new Rng(s.rng),R);
    const reply=s.inbox.find(m=>m.id===inc.uid+'#reply');
    const photo=birthdayPhoto(s,reply);
    if(choice==='party'){
      expect(photo?.src).toBe(storyPath('bday-'+id)); exists(photo?.src);
      expect(birthdayPhoto(s,{...reply!,from:id==='T01'?'T02':'T01'})).toBeUndefined();
      inc.status='expired';expect(birthdayPhoto(s,reply)).toBeUndefined();
    }else expect(photo).toBeUndefined();
  }
});
it('월말 통과·근소 통과·미달, 데뷔 연기와 확정 라인업을 구분한다',()=>{
  expect(evaluationCut(ids,false,true,true)).toBe('monthly-great');
  expect(evaluationCut(ids,false,true,false)).toBe('monthly-close-pass');
  exists(storyPath('monthly-close-pass'));
  exists(storyPath('monthly-pass')); // 무대 인사 화면의 기존 컷
  expect(evaluationCut(ids,false,false,false)).toBe('monthly-retry');
  expect(evaluationCut(ids,true,false,false)).toBe('delay');
  expect(evaluationCut(ids,true,true,true)).toBeUndefined();
  expect(evaluationCut(ids.slice(1),false,true,true)).toBeUndefined();
  for(const k of ['monthly-great','monthly-pass','monthly-retry','delay','extend','ceo-report','w1-36'])exists(storyPath(k));
  expect(lineupArt(ids,'w1-10')).toBe('art/story/w1-10-vn.webp');
  expect(lineupArt(ids,'w1-11')).toBe('art/story/w1-11.webp');
  for(const k of ['w1-10','w1-11','debut'] as const){
    exists(lineupArt(ids,k));expect(lineupArt([...ids.slice(1),'T04'],k)).toBeUndefined();
  }
});
it('연습 양쪽 선택지의 소품 단서와 업무별 소품',()=>{
  for(const answer of ['yes','no'] as const){
    const log=practiceLog(480,'매니저',answer);
    for(const [line,id] of [[first.opening[2]!.lines[0],'phone'],[first.opening[3]!.lines[9],'player'],
      [first.morning[0]!.lines[3],'shoes']] as const){
      expect(log.some(l=>!l.who&&l.text===line)).toBe(true);exists(storyPath('prop-'+id));
    }
  }
  for(const task of ['co_report','field_escort','song_rehearsal'])exists(taskStill(task));
  expect(taskStill('rest')).toBeUndefined();
});

it('대표의 전화 응답은 스탠딩으로 두고 첫 만남의 마지막 지문은 준희에게 돌린다',()=>{
  const s=quartet();
  const call=tutView(s,R,tutScene('d1.door')!).lines.find(l=>l.text==='어, 태건아.');
  expect(call?.who).toBe('ceo');
  expect(dialogueCut('d1.door',call!.text)).toBeUndefined();
  expect(tutView(s,R,tutScene('d1.meet')!).lines.at(-1)).toMatchObject({who:'',focus:'T20',mood:'smug'});
});
