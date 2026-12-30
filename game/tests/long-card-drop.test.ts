import {it,expect} from 'vitest';
import {act,newStoryGame,R as fullDay} from '../src/game';
// 잔여 시간이 두 칸일 때의 DEC-171 재배치·교체 규칙.
const R={...fullDay,workdayMinutes:fullDay.hand.slotMinutes.am+fullDay.hand.slotMinutes.pm};
import {ensureHand} from '../src/core/hand';
import {draft,issue,dropToFit,dropText,type Job} from '../src/core/studio';
import {saveEdit,confirmWeek,previewCardEdit,WEEK_LOCKED} from '../src/core/week-plan';

// DEC-171 ③: 긴 카드가 하루에 안 들어가면 오늘 연습을 빼고 넣을 수 있다.
function setup(){
 const s=newStoryGame(3);
 act.nameCompany(s,'일신기획');act.prologue(s,'매니저','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
 s.day=7;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';ensureHand(s,R);
 s.hand!.cards.push({uid:'long1',kind:'chance',task:'field_shoot',approach:'tight',members:[],reason:'t',need:null,day:s.day,expires:s.day+1} as never);
 s.hand!.cards.push({uid:'long2',kind:'chance',task:'field_shoot',approach:'tight',members:[],reason:'t',need:null,day:s.day,expires:s.day+1} as never);
 return s;
}
const practice:Job={task:'practice_group',approach:'routine',members:[]};
const solo:Job={task:'train_solo',approach:'dance',members:['T02']};
const shoot=(uid='long1'):Job=>({task:'field_shoot',approach:'tight',members:[],card:uid});

it('연습 + 촬영 카드: 연습을 빼면 들어간다',()=>{
 const s=setup(),w=draft(s,R);w.jobs=[practice];s.studio=w;
 expect(issue(s,{...w,jobs:[...w.jobs,shoot()]},R)).toBe('오늘 안에 끝낼 수 없어요.');
 const r=dropToFit(s,w,shoot(),R)!;
 expect(r.dropped.map(j=>j.task)).toEqual(['practice_group']);
 expect(r.jobs.map(j=>j.task)).toEqual(['field_shoot']);
 expect(issue(s,{...w,jobs:r.jobs},R)).toBe('');
 expect(saveEdit(s,w,{...w,jobs:r.jobs},R)).toBe('');
 expect(s.studio!.jobs.map(j=>j.task)).toEqual(['field_shoot']);
});
it('연습이 둘이면 하나만 빼도 되는 쪽을 고른다',()=>{
 const s=setup(),w=draft(s,R);w.jobs=[practice,solo];
 const r=dropToFit(s,w,shoot(),R);
 expect(r).not.toBeNull();
 expect(r!.dropped.length).toBe(1);
 expect(issue(s,{...w,jobs:r!.jobs},R)).toBe('');
});
it('다른 외부 카드는 빼지 않는다',()=>{
 const s=setup(),w=draft(s,R);w.jobs=[shoot('long1')];
 expect(issue(s,{...w,jobs:[...w.jobs,shoot('long2')]},R)).toBe('오늘 안에 끝낼 수 없어요.');
 expect(dropToFit(s,w,shoot('long2'),R)).toBeNull();
});
it('연습을 빼도 안 들어가거나 다른 이유로 막히면 null',()=>{
 const s=setup(),w=draft(s,R);w.jobs=[practice];
 expect(dropToFit(s,w,{task:'care_talk',approach:'listen',members:['T01']},R)).toBeNull(); // 원래 들어감
 w.jobs=[shoot('long1'),practice];
 expect(dropToFit(s,w,shoot('long2'),R)).toBeNull();
});
it('확인 글에 조사를 맞춘다',()=>{
 const t=dropText(shoot(),[practice]);
 expect(t.title).toBe('오늘 연습을 뺄까요?');
 expect(t.body).toBe('단체 촬영이 길어서 오늘 그룹 연습은 빼야 해요.');
 expect(t.ok).toBe('빼고 넣기');
 expect(dropText(shoot(),[{...practice,task:'train_team4'}]).body).toContain('네 명 합동 연습은');
});

it('확정 주에 연습을 빼야 하면 수락 전부터 잠금 사유를 보이고 연습 교체를 제안하지 않는다',()=>{
 const s=setup(),w=draft(s,R);w.jobs=[practice];s.studio=w;
 expect(confirmWeek(s,w,R,{daily:true})).toBe(true);
 const base=draft(s,R),before=JSON.stringify(s);
 expect(dropToFit(s,base,shoot(),R)).not.toBeNull();
 const p=previewCardEdit(s,base,shoot(),R);
 expect(p.error).toBe(WEEK_LOCKED);
 expect(p.dropped).toBeUndefined();
 expect(saveEdit(s,base,p.next,R)).toBe(WEEK_LOCKED);
 expect(JSON.stringify(s)).toBe(before);
});

it('잠기지 않은 연습은 미리 본 교체안 그대로 저장한다',()=>{
 const s=setup(),w=draft(s,R);w.jobs=[practice];s.studio=w;
 const p=previewCardEdit(s,w,shoot(),R);
 expect(p.error).toBe('');
 expect(p.dropped).toEqual([practice]);
 expect(saveEdit(s,w,p.next,R)).toBe('');
 expect(s.studio!.jobs.map(j=>j.card)).toEqual(['long1']);
});
