import { expect,it } from 'vitest';
import { depositArt, dormLight, firstTeam, linkHeader, scoopArt, storyAttachment } from '../src/ui/StoryArt';
import { CHAT } from '../src/core/chat';
import { profileOf } from '../src/core/profile';
import { practiceLog } from '../src/core/day1-practice';
import { secondPracticeLog } from '../src/core/day2-practice';
import { newTestGame } from '../src/game';
import first from '../data/day1-practice.json';
import second from '../data/day2-practice.json';
const files=import.meta.glob('../public/art/story/*.webp');
const exists=(path?:string)=>expect(files['../public/'+path]).toBeDefined();
const ids=['T01','T02','T03','T20'];
it('신규 원화 74장과 LINK 저장 취미 8종, 사진 5종, 헤더 4종',()=>{
  expect(Object.keys(files)).toHaveLength(74);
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
  expect(general).toHaveLength(5);
  for(const photo of general)exists(photo?.src);
});
it('공개 기사에만 지정한 편집 이미지를 쓴다',()=>{
  for(const k of ['eval1_before','eval1_done','first_video','rival_debut','concept_reveal'])exists(scoopArt('feed:news:'+k+':d18'));
  expect(scoopArt('incident:first_video:d1')).toBeUndefined();
});
it('첫 팀과 정산 개별 컷, 숙소 시간대',()=>{
  expect(firstTeam(ids)).toBe(true);
  expect(firstTeam(ids.slice(1))).toBe(false);
  for(const id of ids){exists(depositArt(id,'paid'));exists(depositArt(id,'settle'));}
  expect(depositArt('T04','paid')).toBeUndefined();
  expect(new Set([480,1080,1290].map(dormLight)).size).toBe(3);
  for(const t of [0,360,1020,1200])exists(dormLight(t));
});
it('대화가 나올 때만 의자, 삼각대, 앞머리 컷을 연다',()=>{
  const log=practiceLog(480,'매니저','yes');
  for(const [i,word] of [[5,'맨 앞줄'],[11,'삼각대']] as const){
    const cue=first.opening[0]!.lines[i];
    expect(cue).toContain(word);expect(log.some(l=>l.text===cue)).toBe(true);
  }
  const cue=second.start[1]!.lines[9];
  expect(cue).toContain('승재가 준희의 앞머리');
  expect(secondPracticeLog(newTestGame(),480).some(l=>l.text===cue)).toBe(true);
});
