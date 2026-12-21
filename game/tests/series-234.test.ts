import {expect,it} from 'vitest';
import {act,newStoryGame,F,R} from '../src/game';
import {beginWeek08} from '../src/core/first-week08';
import {ensureHand} from '../src/core/hand';
import {serialize,deserialize} from '../src/core/save';
function story(){
 const s=newStoryGame(12345);
 act.tut.gender(s,'f');act.tut.choose(s,'d1.pro-b','nerve');act.tut.finishPrologue(s);
 beginWeek08(s,F);
 act.t4.next(s);act.tut.nameManager(s,'한결');act.t4.done(s,false);act.t4.nameGroup(s,'온새미');
 act.tut.done(s,'d1.named');act.tut.choose(s,'d1.greet','B');act.t4.done(s,false);
 ensureHand(s,R);return s;
}

import {allScripts,libraryFor,posts,readSeries,reportLabel,retainSeries,scripts,seriesLines} from '../src/core/series';
import {ensureFeed} from '../src/core/feed';
import {ensureActivity} from '../src/core/activity';
import {postMonths,postChecks,releasePersonal,reviewPersonal,type Publish} from '../src/core/personal-pulse';
import type {FeedPost,GameState} from '../src/core/model';

function ready(){
 const s=story();
 s.company.debutDay=15;s.day=20;s.minute=540;
 Object.assign(s.firstWeek08!,{decision:'posted',draft:'team',video:true});
 ensureFeed(s,R);ensureActivity(s,R);
 return s;
}
it('검수 목록 510건과 기존 144개 선택 후속, 제목·행 번호',()=>{
 expect(allScripts.filter(e=>!e.id.includes('2-')||e.id.startsWith('PP80-'))).toHaveLength(234);
 expect(allScripts.length).toBe(510);
 expect(new Set(allScripts.map(e=>e.id)).size).toBe(510);
 expect(new Set(posts.map(e=>e.text)).size).toBe(80);
 expect(scripts.flatMap(e=>e.options)).toHaveLength(144);
 expect(scripts.flatMap(e=>e.options).filter(o=>o.narration)).toHaveLength(25);
 for(const e of allScripts){
   expect(e.lines.length,e.id).toBeGreaterThan(0);
   expect(reportLabel(e)).toContain(e.id);
   e.options.forEach((opt,i)=>{
     const branch=seriesLines(e,i);
     expect(branch[e.lines.length]).toEqual([opt.narration?'':'나',opt.label]);
     expect(branch.slice(e.lines.length+1)).toEqual([...opt.lines,...e.end]);
     expect(reportLabel(e,i,2)).toContain('선택 '+(i+1)+' · 2행');
   });
 }
});
it('수첩·LINK 분기 복원 및 다른 편성, 미열람·완독 구분',()=>{
 const s=ready();s.day=60;
 s.rel.mgr.T03!.rapport=60;
 const original=serialize(s);
 const list=libraryFor(s);
 expect(serialize(s)).toBe(original);
 expect(list.some(e=>e.id==='L13')).toBe(true);
 readSeries(s,'L13',8);expect(s.series?.L13).toBeUndefined();
 readSeries(s,'L13',1);readSeries(s,'L13',0);
 const restored=deserialize(serialize(s));
 expect(restored.series?.L13?.choice).toBe(1);
 expect(libraryFor(restored).some(e=>e.id==='L18')).toBe(false);
 restored.day+=7;
 expect(libraryFor(restored).some(e=>e.id==='L18')).toBe(true);
 restored.members.pop();expect(libraryFor(restored)).toEqual([]);
});
it('공연장·첫 연습·관람 위치 12조합은 공통+세 편씩, 완독 전 잠금',()=>{
 const s=ready();
 const z=()=>libraryFor(s).filter(e=>e.id.startsWith('Z')).map(e=>e.id);
 expect(z()).toEqual([]);
 for(const venue of ['small','large'] as const)for(const memory of ['yes','no','unknown'] as const)for(const seat of ['seat','wing'] as const){
   s.oneSong={venue,memory,seat,page:0,done:true};
   retainSeries(s);
   expect(z()).toEqual(['Z01',venue==='small'?'Z02':'Z03',memory==='yes'?'Z04':memory==='no'?'Z05':'Z06',seat==='seat'?'Z07':'Z08']);
 }
});
it('팬사인회 명찰은 첫 만남과 두 번째 행사 뒤에만 열린다',()=>{
 const s=ready(),a=s.activity!;
 a.phase='live';a.fansigns=1;
 retainSeries(s);expect(s.series?.F01).toBeTruthy();
 readSeries(s,'F01');s.day++;retainSeries(s);
 expect(s.series?.F02).toBeUndefined();
 a.fansigns++;retainSeries(s);expect(s.series?.F02).toBeTruthy();
});
function simulate(approve:boolean){
 const s=ready(),a=s.activity!,published:FeedPost[]=[];
 const send:Publish=p=>{
   const post={...p,id:'series-'+published.length,comments:0,likes:0};
   published.push(post);return post;
 };
 s.albumShelf=[{cycle:1,day:15,sound:'팝록',visual:'여름',theme:'우정',name:'여름',title:null}];
 for(let day=20;day<740;day++){
   s.day=day;s.minute=540;
   a.phase=day%10<5?'gap':'live';a.shows=1;a.fansigns=1;
   s.results=[{day,minute:510,work:{task:'train_dance'}} as GameState['results'][number]];
   releasePersonal(s,R,day*1440+s.minute,send);
   const state=s.feed!.personal!;
   for(const [id,m] of Object.entries(state.private)){
     if(m.day!==day||!id.startsWith('PP80-'))continue;
     expect(state.public[id]).toBeUndefined();
     reviewPersonal(s,R,id,approve,send);reviewPersonal(s,R,id,true,send);
     expect(!!state.public[id]).toBe(approve);
   }
   s.minute=1439;releasePersonal(s,R,day*1440+1439,send);
 }
 return {hist:s.feed!.personal!,ids:published.map(x=>x.personalId).filter(x=>x?.startsWith('PP80-'))};
}
it('공개 글 80건, 검토 20건, 부모 글과 댓글이 앞선 11건, 거절 뒤 후속 차단',()=>{
 const {ids,hist}=simulate(true);
 expect(posts.filter(p=>postChecks[p.id])).toHaveLength(20);
 expect(posts.filter(p=>p.parent)).toHaveLength(11);
 expect(posts.filter(p=>!ids.includes(p.id)).map(p=>p.id)).toEqual([]);
 expect(ids).toHaveLength(80);
 for(const p of posts.filter(p=>p.parent)){
   const original=hist.public[p.parent]!;
   expect(hist.public[p.id]!.at).toBeGreaterThan(hist.archive![original.post]!.replyAt!.at(-1)!);
 }
 const no=simulate(false);
 expect(no.ids).not.toContain('PP80-T01');
 expect(no.ids).not.toContain('PP80-T02');
});

it('24개월 독립 글 69건을 한 번씩 배치하고 후속은 원글 시점을 따른다',()=>{
 expect(postMonths).toHaveLength(24);
 expect(postMonths.flatMap(row=>row.split(' ')).sort()).toEqual(posts.filter(p=>!p.parent).map(p=>p.id.slice(-3)).sort());
 const {hist}=simulate(true);
 postMonths.forEach((row,m)=>row.split(' ').forEach((key,j)=>{
   expect(hist.public['PP80-'+key]!.at).toBeGreaterThanOrEqual((15+28*m+9*j)*1440);
 }));
});
it('첫 공백기 몰림 방지, 읽기 지연과 복원 뒤에도 최초 해금일 기준',()=>{
 const s=ready();s.activity!.phase='gap';s.day=115;
 const homes=()=>libraryFor(s).filter(e=>e.id.startsWith('H')).map(e=>e.id);
 retainSeries(s);expect(homes()).toEqual(['H01']);
 s.day+=4;readSeries(s,'H01');retainSeries(s);expect(homes()).toEqual(['H01']);
 const b=deserialize(serialize(s));b.day++;
 expect(libraryFor(b).some(e=>e.id==='H02')).toBe(true);
 expect(libraryFor(b).some(e=>e.id==='L24')).toBe(false);
 b.activity!.phase='live';expect(libraryFor(b).some(e=>e.id==='H01')).toBe(true);
});

import {eligibleStories,followPosts,nextPublication,nextStory} from '../src/core/conditional';
import {followScripts} from '../src/core/series';
it('2차 276건의 출처·후속·편집 전후 필드 및 나레이션 성명',()=>{
 expect(followScripts).toHaveLength(196);
 expect(followPosts).toHaveLength(80);
 expect(new Set(followPosts.map(p=>p.text)).size).toBe(80);
 expect(followPosts.filter(p=>p.review.length)).toHaveLength(20);
 expect(followScripts.flatMap(e=>e.options)).toHaveLength(44);
 for(const e of followScripts){
   expect(e.lines.length,e.id).toBeGreaterThanOrEqual(3);
   for(const [who,v] of [...e.lines,...e.options.flatMap(o=>o.lines)]){
     if(!who)expect(v,e.id).not.toMatch(/(^|[^표진남안])(승재|태건|도하|준희)/);
   }
 }
 for(const p of followPosts)if(p.review.length)expect(postChecks[p.id]![2]).toBeTruthy();
});
it('보류한 안무 링크와 비공개 직캠, 가족 참석 미정 분기 차단',()=>{
 const s=ready();s.day=675;s.activity!.records.push({end:500,gain:{core:1}} as NonNullable<GameState['activity']>['records'][number]);s.rel.mgr.T03!.rapport=60;
 s.series={'F2-03':{day:550,done:true,choice:1},'Z2-04':{day:640,done:true,choice:1}};
 const ids=()=>eligibleStories(s).map(e=>e.id);
 for(const key of ['F2-04','F2-09','L2-03','Z2-12','Z2-16'])expect(ids()).not.toContain(key);
 s.series['F2-03']!.choice=0;
 expect(ids()).toContain('F2-04');
 s.series['Z2-04']!.choice=0;
 expect(ids()).toContain('Z2-12');
 s.series['Z2-12']={day:674,done:true,choice:1};s.day=683;
 expect(ids()).toContain('Z2-16');
 s.day=687;expect(ids()).toEqual([]);
});
it('선행 장면을 읽은 다음 날에만 후속 후보, 저장 복원 뒤에도 당일 추가 해금 없음',()=>{
 const s=ready();s.day=200;
 s.series={'R2-01':{day:190}};
 expect(eligibleStories(s).some(e=>e.id==='R2-02')).toBe(false);
 readSeries(s,'R2-01');
 expect(eligibleStories(s).some(e=>e.id==='R2-02')).toBe(false);
 s.day++;
 expect(eligibleStories(s).some(e=>e.id==='R2-02')).toBe(true);
 retainSeries(s);
 expect(nextStory(deserialize(serialize(s)))).toBeUndefined();
});
it('POST 승인과 반려, 실제 댓글이 노출된 뒤에만 남도하 후속 가능',()=>{
 for(const approve of [true,false]){
   const s=ready();s.day=155;s.rel.mgr.T03!.rapport=60;
   s.series={L13:{day:102,done:true,choice:1}};
   const a=s.activity!;a.phase='live';a.shows=1;
   const send:Publish=p=>({...p,id:p.personalId??'tmp',comments:0,likes:0});
   for(let d=155;d<330;d++){
     s.day=d;s.minute=540;
     releasePersonal(s,R,d*1440+540,send);
     if(s.feed!.personal!.private['P2-19']?.day===d){
       reviewPersonal(s,R,'P2-19',approve,send);
       expect(eligibleStories(s).some(e=>e.id==='L2-03')).toBe(false);
       break;
     }
   }
   expect(s.feed!.personal!.private['P2-19']?.answer).toBe(approve?1:0);
   s.day+=2;
   const b=deserialize(serialize(s));
   expect(eligibleStories(b).some(e=>e.id==='L2-03')).toBe(approve);
   expect(nextPublication(b)?.id).not.toBe('P2-19');
 }
});
