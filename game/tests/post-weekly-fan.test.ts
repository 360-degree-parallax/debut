import {expect,it} from 'vitest';
import {act,enterMain,newStoryGame,R} from '../src/game';
import {blockOfferExpires,handOf} from '../src/core/hand';
import {markRowRead,postRows,syncPost} from '../src/core/post';
import {deserialize,serialize} from '../src/core/save';
import type {HandCard} from '../src/core/model';

function weekly(){
 const s=newStoryGame(3);
 act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');
 act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,true);enterMain(s);
 return s;
}
const fan=(uid:string):HandCard=>({uid,task:'pr_fan',approach:'live',kind:'chance',need:null,reason:'라이브 제안',day:0,expires:1,members:['T02']});
it('월요일에 이미 받은 진태건 라이브 제안의 POST 기한을 주간형으로 정정하고 읽음과 UID를 유지한다',()=>{
 let s=weekly();const h=handOf(s);h.cards=[fan('fan-old')];
 syncPost(s);markRowRead(s,postRows(s,R)[0]!);
 expect(postRows(s,R)[0]?.summary).toContain('내일까지');
 s=enterMain(deserialize(serialize(s)));
 const expiry=blockOfferExpires(0,'fan-old',1,R);
 expect([11,18]).toContain(expiry);
 expect(s.post?.cases['fan-old']).toMatchObject({read:true,expires:expiry,status:'open'});
 expect(postRows(s,R)[0]).toMatchObject({id:'fan-old',deadline:expiry*1440+1439,unread:false,bucket:'need'});
 expect(postRows(s,R)[0]?.summary).not.toContain('내일까지');
 expect(enterMain(s).hand?.cards).toHaveLength(1);
});
it('기한 지난 건이나 이미 거절된 건은 살리지 않는다',()=>{
 const s=weekly();handOf(s).cards=[fan('rejected')];syncPost(s);
 s.post!.cases.rejected!.status='declined';
 enterMain(s);expect(s.hand?.cards[0]?.expires).toBe(1);
 s.day=2;handOf(s).cards.push(fan('expired'));
 enterMain(s);expect(postRows(s,R).some(r=>r.id==='expired')).toBe(false);
});
