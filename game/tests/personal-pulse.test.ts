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
import {ensureFeed,feedRelease,feedView,decidePersonal} from '../src/core/feed';
import {respond,stories,choices,checks,waiting,removed} from '../src/core/personal-pulse';
import {postRows} from '../src/core/post';
import data from '../data/personal-pulse.json';
function ready(){
 const s=story();
 s.day=7;s.minute=540;
 Object.assign(s.firstWeek08!,{decision:'posted',draft:'team',video:true});
 ensureFeed(s,R);
 return s;
}
it.each(['T44','D36'])('사진 대기 중인 %s는 새로 보내지 않고, 이미 받은 검수 메일만 한 번 처리한다',id=>{
 const s=ready();s.day=12;feedRelease(s,R);
 expect(waiting.has(id)).toBe(true);
 expect(s.feed!.personal!.private[id]).toBeUndefined();
 s.feed!.personal!.private[id]={day:s.day};
 s.inbox.push({id:'personal:'+id,day:s.day,minute:s.minute,from:stories[id]!.member,to:'manager',channel:'mail',read:false,text:stories[id]!.text});
 for(const approve of [false,true]){
   const x=structuredClone(s);
   decidePersonal(x,R,id,approve);decidePersonal(x,R,id,!approve);
   expect(x.story?.seen['PP/'+id+'#main='+Number(approve)]).toBe(s.day);
   expect(x.story?.seen['PP/'+id+'#main='+Number(!approve)]).toBeUndefined();
   expect(x.feed!.posts.filter(p=>p.personalId===id)).toHaveLength(approve?1:0);
 }
});
it('첫 주, 보관 중, 예약 중인 인사에서는 시작하지 않는다',()=>{
 const s=ready();s.day=6;feedRelease(s,R);expect(s.feed?.personal).toBeUndefined();
 s.day=7;s.firstWeek08!.decision='keep';feedRelease(s,R);expect(s.feed?.personal).toBeUndefined();
});
it('창가 여섯 장과 다섯 답글 · 읽는 시각, 저장, 중복 방지',()=>{
 const s=ready(),rng=s.rng;
 feedRelease(s,R);
 const p=s.feed!.posts.find(p=>p.personalId==='D13')!;
 expect(p?.attachment).toContain('④');
 expect(feedView(s,R).find(v=>v.id===p.id)?.personalId).toBe('D13');
 expect(feedView(s,R).find(v=>v.id===p.id)?.lines).toEqual([]);
 const b=deserialize(serialize(s));b.minute+=16;feedRelease(b,R);
 expect(b.feed!.posts.filter(x=>x.personalId==='D13')).toHaveLength(1);
 expect(feedView(b,R).find(v=>v.id===p.id)?.lines).toEqual(data.exchanges.X05.map(x=>x.name+'　'+x.text));
 expect(b.rng).toBe(rng);
});
it('먀의 첫 답은 예고에만, 모과의 인용은 사진 공개 뒤에만',()=>{
 const s=ready();s.day=8;s.minute=730;feedRelease(s,R);
 const fs=s.feed!;
 expect(fs.posts.find(p=>p.personalId==='J13')?.lines[0]).toContain('먀');
 expect(fs.personal!.public.F01).toBeUndefined();
 s.minute=850;feedRelease(s,R);
 const q=fs.posts.find(p=>p.personalId==='F01')!;
 expect(q.byline?.name).toBe('모과');expect(q.quote).toBe(fs.personal!.public.J14!.post);
 expect(q.lines).toHaveLength(1);
});
it('메일이 만료되거나 거절되면 노출하지 않고 승인해도 한 번만 수정본을 올린다',()=>{
 const s=ready();s.day=12;feedRelease(s,R);
 const key=Object.keys(s.feed!.personal!.private)[0]!;
 expect(checks[key]).toBeTruthy();
 expect(postRows(s,R).find(r=>r.msgs.includes('personal:'+key))?.state).toBe('need');
 const b=deserialize(serialize(s));b.day++;decidePersonal(b,R,key,true);
 expect(b.feed!.personal!.public[key]).toBeUndefined();
 decidePersonal(s,R,key,false);decidePersonal(s,R,key,true);
 expect(s.feed!.personal!.public[key]).toBeUndefined();
});
it('장기 모의 진행 · LINK 원문은 비공개, 중복 없음, 검수 승인본과 팬 선행 확인',()=>{
 const s=ready();s.company.debutDay=15;
 const fs=s.feed!;
 for(let day=7;day<245;day++){
   s.day=day;s.minute=540;
   if(day===9)s.results.push({day,minute:1270,work:{task:'song_rehearsal'}} as typeof s.results[number]);
   feedRelease(s,R);
   s.minute=1439;feedRelease(s,R);
   for(const [id,x] of Object.entries(fs.personal!.private)){
     if(x.day!==day)continue;
     if(choices[id]){
       respond(s,id,0);respond(s,id,1);
       expect(s.chat!.threads.find(t=>t.id==='personal:'+id)?.chosen).toEqual(['0']);
       expect(fs.posts.some(p=>p.text===stories[id]!.text)).toBe(false);
     }else{
       decidePersonal(s,R,id,true);decidePersonal(s,R,id,true);
       expect(fs.posts.filter(p=>p.personalId===id)).toHaveLength(checks[id]![2]?1:0);
     }
   }
   expect(new Set(fs.posts.map(p=>p.personalId)).size).toBe(fs.posts.length);
 }
 const hist=fs.personal!;
 expect(Object.keys(hist.private).sort()).toEqual([...Object.keys(choices),...Object.keys(checks)].filter(id=>!waiting.has(id)).sort());
 expect(hist.public.J59).toBeUndefined();
 expect(hist.public.F07!.at).toBeGreaterThan(hist.public.notice!.at);
 // 사진을 다시 정할 때까지 올리지 않는 글과 그 글을 인용하는 팬 글(DEC-317)
 for(const id of [...waiting,'F05','F10','F14','F17'])expect(hist.public[id],id).toBeUndefined();
 expect(hist.public.J41!.at).toBeGreaterThan(hist.public.J15!.at);
 expect(hist.public.D43!.at).toBeGreaterThan(hist.public.D42!.at);
});
it('공연·연습·촬영 선행과 1판 원글이 있는 판에서 전체 교차 대화가 열린다',()=>{
 const s=ready(),fs=s.feed!;
 s.company.debutDay=14;
 for(const [id,author] of [['J01','T20'],['S02','T01']] as const){
   fs.posts.push({cutId:'PULSE-V1-'+id,id,at:7*1440,author,kind:'member',photo:null,text:'원글',likes:1,comments:1,lines:[],signal:'draft_ok'});
 }
 const seen=new Set<string>();
 for(let day=7;day<260;day++){
   s.day=day;s.minute=540;
   s.results=['train_joint','concert_door','field_shoot','song_rehearsal'].map(task=>({day:day-1,minute:900,work:{task}} as typeof s.results[number]));
   feedRelease(s,R);
   if(day===9)s.results.push({day,minute:1270,work:{task:'song_rehearsal'}} as typeof s.results[number]);
   s.minute=1439;feedRelease(s,R);
   for(const [id,x] of Object.entries(fs.personal!.private))if(x.day===day&&choices[id])respond(s,id,0);
   for(const p of fs.posts){
     if(p.personalId)seen.add(p.personalId);
     for(const [key,rows] of Object.entries(data.exchanges))if(key.startsWith('X')&&p.lines.some(line=>line.endsWith(rows.at(-1)!.text)))seen.add(key);
   }
 }
 expect(Object.keys(data.exchanges).filter(id=>!seen.has(id))).toEqual(['F05','F10','F14','F17']); // D18 · S19 · S52 · T36이 올라오면 다시 열림
 expect(Object.keys(data.stories).filter(id=>!seen.has(id)&&!fs.personal!.private[id]&&id!=='J59').sort()).toEqual([...waiting,...removed].sort());
});
it('정시 라이브에 지연 정정이 붙지 않고, 기상 취소 뒤 다음 날 중계가 없다',()=>{
 const s=ready();
 for(let d=7;d<202;d++){
   s.day=d;s.minute=1390;feedRelease(s,R);
   respond(s,'J51',1);
 }
 const state=s.feed!.personal!;
 expect(state.public.J59).toBeTruthy();
 expect(state.public.J60??state.public.F07??state.public.F15).toBeUndefined();
 expect(state.private.J51?.answer).toBe(1);
 expect(state.public.J41).toBeUndefined();
});
it('준희의 비니 글 뒤에 음반 가게 글이 오고, 음반 가게 두 컷의 촬영자 추측은 다른 원글에 남는다',()=>{
 const s=ready();
 for(let day=7;day<220&&!s.feed!.personal?.public.J32;day++){
   s.day=day;s.minute=1439;feedRelease(s,R);
 }
 const state=s.feed!.personal!;
 const beanie=state.archive![state.public.J26!.post]!;
 const photos=state.archive![state.public.recordShop!.post]!;
 expect(beanie.lines).toEqual([]); // 벗은 사진 글(J27)을 빼면서 청하는 댓글도 뺌(DEC-459)
 expect(photos.lines).toEqual(['이거 두 장 승재가 찍어줬지']);
 expect(state.public.J26!.at).toBeLessThan(photos.at);
 expect(state.public.J27).toBeUndefined();
 expect(state.public.J32!.at).toBeGreaterThan(photos.at);
 expect(s.feed!.posts.find(p=>p.personalId==='J32')?.quote).toBe(photos.id);
});

it('뺀 글은 옛 저장이 예약해 두었어도 올라오지 않는다',()=>{
 const s=ready();feedRelease(s,R);
 for(const id of removed){
   expect(stories[id]).toBeUndefined();
   s.feed!.personal!.queue.push({id,at:s.day*1440+s.minute});
 }
 s.minute=1439;feedRelease(s,R);
 for(const id of removed)expect(s.feed!.personal!.public[id]).toBeUndefined();
});

import {personalAttachments} from '../src/ui/Chat';
it('LINK 사진은 전달된 줄에만 붙고 승재 정면만 선택에 따라 공개된다',()=>{
 const files=new Set<string>();
 for(const index of [0,1]){
   const s=ready();
   for(let day=7;day<245;day++){
     s.day=day;s.minute=1439;feedRelease(s,R);
     for(const [id,x] of Object.entries(s.feed!.personal!.private)){
       if(x.day!==day||!['S41','T39','D33'].includes(id))continue;
       const t=s.chat!.threads.find(t=>t.tpl==='personal:'+id)!;
       const frames=()=>t.lines.flatMap(l=>personalAttachments(t.tpl,l.from,l.text));
       expect(frames()).toHaveLength(id==='S41'?3:0);
       respond(s,id,index);
       expect(frames()).toHaveLength(id==='S41'?3:index===0&&id==='D33'?1:0);
       for(const f of frames())if(f.src.startsWith('art/link-personal/'))files.add('../public/'+f.src);
     }
   }
   expect(!!s.feed!.personal!.public.portrait).toBe(index===0);
   for(const id of ['S41','T39','D33'])expect(s.feed!.personal!.public[id]).toBeUndefined();
 }
 expect([...files].sort()).toEqual(Object.keys(import.meta.glob('../public/art/link-personal/*.webp',{query:'?url'})).sort());
});
