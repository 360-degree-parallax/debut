import {contacts} from '../src/core/contact-book';
import {startContact,contactView,dueContact,receiptDue} from '../src/core/contact-flow';
import { describe, expect, it } from 'vitest';
import copy from '../data/link-life.json';
import { absNow, dismissJunk, ensureChat, replyChat, settleOverdue, threadOptions, waitingCount } from '../src/core/chat';
import type { ChatThread } from '../src/core/chat-model';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { freePosts, freeScenes, logKey, nextFreePost } from '../src/core/free-contacts';
import { ensureFeed, feedNight } from '../src/core/feed';
import { GROUP_SHOT } from '../src/core/gallery';
import {
  canShareLink, linkLifeMailRooms, linkLifeReaction, linkLifeRooms, linkLifeSection, pulseLinkLife,
  reactLink, shareLink, startLinkLife, startLinkLifeMail,
} from '../src/core/link-life';
import type { GameState } from '../src/core/model';
import { deserialize, serialize } from '../src/core/save';
import { applySets, DB } from '../src/core/stat';
import { newGame } from '../src/core/setup';

function state() {
  const s = newGame(521,['T01','T02','T03','T20'],R,F);
  s.day = 36;
  s.minute = 940;
  return s;
}
function incoming(s: GameState, tpl: string, room = 'junk'): ChatThread {
  const at = absNow(s);
  const t: ChatThread = {id:tpl,room,tpl,at,kind:room==='junk'?'junk':'outsider',members:[],turn:-1,status:'read',read:false,
    lines:[{at,from:room,text:tpl}],chosen:[],vars:{}};
  ensureChat(s).threads.push(t);
  return t;
}
function publicPost(s: GameState) {
  ensureFeed(s,R).posts.push({id:'test-public',at:absNow(s),kind:'official',author:'official',photo:null,text:'공개 글',
    likes:1,comments:0,lines:[],signal:null});
}
function publicNews(s: GameState) {
  s.inbox.push({id:'story:test-public',day:s.day,minute:s.minute,channel:'news',from:'system',to:'manager',text:'공개 기사',read:false});
}
const clock = (s: GameState) => [s.day,s.minute,s.phase,s.rng];
const originals = ['T01','T02','T03','T20'];

describe('LINK 생활 대화',()=>{
  const cases = copy.stories.flatMap(d=>d.choices.map((_,index)=>({story:d,index})));
  it.each(cases)('$story.id의 선택 $index 및 후속 대화가 저장에서 이어진다',({story:d,index})=>{
    const s = state();
    const ch = ensureChat(s);
    ch.life = { used: [], invitation: 'accepted' };
    if (!originals.includes(d.room) && d.room!=='oldgroup') incoming(s,'existing-contact',d.room);
    const before = clock(s);
    if (d.source==='j_trainee_group') {
      delete ch.life.invitation;
      const t = incoming(s,'j_trainee_group');
      pulseLinkLife(s,R,'morning');
      expect(replyChat(s,t.id,'join',R)).toBe(true);
    } else if (d.source==='photo') {
      s.gallery = {[GROUP_SHOT]:{at:absNow(s),heart:false}};
      expect(shareLink(s,R,d.room,{kind:'photo',id:GROUP_SHOT})).toBe(true);
    } else if (d.source==='post') {
      publicPost(s);
      expect(shareLink(s,R,d.room,{kind:'post',id:'test-public'})).toBe(true);
    } else if (d.source==='news') {
      publicNews(s);
      expect(shareLink(s,R,d.room,{kind:'news',id:'story:test-public'})).toBe(true);
    } else if (d.source==='mail') {
      expect(linkLifeMailRooms(s,R)).toContain(d.room);
      expect(startLinkLifeMail(s,R,d.room)).toBe(true);
    } else if (d.lines.length) {
      pulseLinkLife(s,R,originals.includes(d.room)?'slot':'morning',[d.room]);
    } else {
      if (d.source.startsWith('j_')) incoming(s,d.source);
      expect(startLinkLife(s,R,d.room)).toBe(true);
    }
    const t = ch.threads.find(candidate=>candidate.life===d.id)!;
    expect(t).toBeDefined();
    expect(waitingCount(s)).toBe(0);
    expect(settleOverdue(s,R,true)).toBe(0);
    expect(threadOptions(s,t).map(x=>x.id)).toContain(`r${index}`);
    let reloaded = deserialize(serialize(s));
    let saved = reloaded.chat!.threads.find(x=>x.id===t.id)!;
    // 저장 직전 상태에 원고별 효과를 직접 한 번씩 반영한다. 답장 처리나 이벤트 키 변환은 재사용하지 않는다.
    const expected = structuredClone(reloaded);
    const checkReply = (beat: string, answer: string) => {
      const key = 'LINKLIFE/' + d.id + '#' + beat;
      applySets(expected, R, DB.marks[key]?.fx?.[answer] ?? [], '');
      expect(reloaded.story?.seen[key + '=' + answer]).toBe(s.day);
      expect(reloaded.rel).toEqual(expected.rel);
      expect(reloaded.manager.xp).toEqual(expected.manager.xp);
    };
    expect(replyChat(reloaded,saved.id,`r${index}`,R)).toBe(true);
    expect(replyChat(reloaded,saved.id,`r${index}`,R)).toBe(false);
    checkReply('main', 'r' + index);
    const selected = d.choices[index]!;
    if ('follow' in selected && selected.follow) {
      reloaded = deserialize(serialize(reloaded));
      saved = reloaded.chat!.threads.find(x=>x.id===t.id)!;
      expect(replyChat(reloaded,saved.id,'follow',R)).toBe(true);
      expect(replyChat(reloaded,saved.id,'follow',R)).toBe(false);
      checkReply('follow' + index, 'follow');
    }
    expect(saved.status).toBe('done');
    expect(saved.lines.some(l=>l.from==='manager')).toBe(true);
    expect(clock(reloaded)).toEqual(before);
  });

  it('이전 저장의 초대를 보존하고 광고·스팸만 지운 뒤 거절을 기억한다',()=>{
    const s = state();
    const t = incoming(s,'j_trainee_group');
    incoming(s,'j_gym');
    incoming(s,'j_luck');
    expect(dismissJunk(s)).toBe(2);
    const loaded = deserialize(JSON.stringify({...s,version:20}));
    pulseLinkLife(loaded,R,'night');
    const invites = loaded.chat!.threads.filter(x=>x.tpl===t.tpl);
    expect(invites).toHaveLength(1);
    expect(linkLifeSection(invites[0]!)).toBe('invite');
    expect(replyChat(loaded,t.id,'decline',R)).toBe(true);
    pulseLinkLife(loaded,R,'night');
    expect(linkLifeSection(invites[0]!)).toBe('archived');
    expect(linkLifeRooms(loaded,R)).not.toContain('oldgroup');
    expect(startLinkLife(loaded,R,'T02')).toBe(true);
    expect(loaded.chat!.threads.at(-1)?.life).toBe('gym');
  });

  it('초대 포함 주 2회만 자동 노출하며 무응답과 반응은 진행에 영향을 주지 않는다',()=>{
    const s = state(), ch = ensureChat(s);
    s.incidents.push({id:'test',uid:'test',members:[],day:s.day,minute:s.minute,deadline:absNow(s)+30,blocking:true,status:'open',chosen:null});
    pulseLinkLife(s,R,'night');
    expect(ch.threads).toHaveLength(0);
    s.incidents[0]!.status = 'done';
    pulseLinkLife(s,R,'night');
    pulseLinkLife(s,R,'slot',['T03']);
    expect(ch.threads).toHaveLength(1);
    s.day++;
    pulseLinkLife(s,R,'slot',['T03']);
    const t = ch.threads.at(-1)!;
    expect(t.life).toBe('blue');
    s.day++;
    const before = clock(s);
    pulseLinkLife(s,R,'slot',['T01']);
    expect(ch.threads).toHaveLength(2);
    expect(settleOverdue(s,R,true)).toBe(0);
    expect(reactLink(s,t.id,0,'heart')).toBe(true);
    const loaded = deserialize(serialize(s));
    expect(linkLifeReaction(loaded,t.id,0)).toBe('heart');
    expect(reactLink(loaded,t.id,0,'heart')).toBe(true);
    expect(linkLifeReaction(loaded,t.id,0)).toBeUndefined();
    expect(replyChat(loaded,t.id,'close',R)).toBe(true);
    expect(clock(loaded)).toEqual(before);
  });

  it('메일·비공개 사진·예약 글을 공유하지 않고 같은 공개 글을 두 번 보내지 않는다',()=>{
    const s = state();
    publicPost(s);
    publicNews(s);
    s.gallery = {'bond:private':{at:absNow(s),heart:false}};
    s.inbox.push({id:'story:private',day:s.day,minute:s.minute,channel:'mail',from:'system',to:'manager',text:'내부 메일',read:false});
    expect(canShareLink(s,{kind:'news',id:'story:private'})).toBe(false);
    expect(canShareLink(s,{kind:'photo',id:'bond:private'})).toBe(false);
    const post = s.feed!.posts.at(-1)!;
    post.at++;
    expect(canShareLink(s,{kind:'post',id:post.id})).toBe(false);
    post.at--;
    const share = {kind:'post',id:post.id} as const;
    expect(shareLink(s,R,'unknown',share)).toBe(false);
    expect(shareLink(s,R,'T01',share)).toBe(true);
    expect(shareLink(s,R,'T01',share)).toBe(false);
    expect(s.chat!.threads.at(-1)?.lines[0]?.share).toEqual(share);
  });
});

describe('무료 첫 달의 생활 연락',()=>{
  function early(day:number){
    const s=state();
    s.day=day;
    s.phase='night';
    s.company.debutDay=null;
    s.firstWeek08={personal:[],free:true};
    ensureChat(s).life={used:[],invitation:'declined'};
    return s;
  }
  it.each(freePosts)('$key 공개 후 같은 글이 다시 예약되지 않는다',p=>{
    const s=early(p.end);
    expect(nextFreePost(s)?.key).toBe(p.key);
    feedNight(s,R);
    const id=s.feed?.storyLog?.[logKey(p.key)];
    expect(s.feed?.posts.find(x=>x.id===id)?.text).toBe(p.text);
    expect(nextFreePost(s)).toBeUndefined();
  });
  it.each(freeScenes)('$id 자동 연락과 원문 공유를 구별한다',d=>{
    const s=early(d.post?d.day:d.end);
    if(d.post){
      publicPost(s);
      ensureFeed(s,R).storyLog={[logKey(d.post)]:'test-public'};
      expect(shareLink(s,R,d.room,{kind:'post',id:'test-public'})).toBe(true);
    } else {
      pulseLinkLife(s,R,'morning');
      pulseLinkLife(s,R,'night');
    }
    expect(s.chat?.threads.filter(t=>t.life===d.id)).toHaveLength(1);
  });
  it('월말 이후에는 지난 연락을 몰아서 보내지 않는다',()=>{
    const s=early(28);
    pulseLinkLife(s,R,'morning');
    expect(s.chat?.threads.some(t=>t.life?.startsWith('free-'))).toBe(false);
    expect(nextFreePost(s)).toBeUndefined();
  });
});

describe('5~8주차 서브 연락',()=>{
  function second(day:number){
    const s=state();
    s.day=day;
    s.phase='night';
    s.company.debutDay=null;
    s.firstWeek08={personal:[],free:true,decision:'posted'};
    ensureChat(s).life={used:[],invitation:'accepted'};
    return s;
  }
  it.each(Object.entries(contacts).flatMap(([id,d])=>{
    let paths:number[][]=[[]];
    for(const p of d.parts)if(p.answers)paths=paths.flatMap(path=>p.answers!.map((_,i)=>[...path,i]));
    return paths.map(path=>({id,path}));
  }))('$id · $path 선택과 재개, 방 전환',({id,path})=>{
    let s=state();
    ensureChat(s).life={used:[]};
    startContact(s,id,absNow(s));
    let index=0;
    for(let count=0;count<20;count++){
      s=deserialize(serialize(s));
      const t=s.chat!.threads.at(-1)!;
      expect(t.life).toBe('side:'+id);
      expect(t.lines.every(l=>l.from&&l.text)).toBe(true);
      if(t.status==='done'){
        expect(index).toBe(path.length);
        if(id==='rent')expect(s.inbox.filter(m=>m.id.startsWith('story:contacts-'))).toHaveLength(2);
        if(id==='pay')expect(s.chat!.life!.used.some(k=>k.startsWith('side:dinner:'))).toBe(path[1]===2);
        if(id==='job')expect(s.chat!.life!.used).toContain('side:'+['sent','later','declined'][path[1]!]);
        return;
      }
      const opts=threadOptions(s,t);
      const pick=opts[opts.length>1?path[index++]!:0]!;
      const page=contactView(s,t,pick.id);
      if(page)expect(page.lines.every(l=>l.who!==undefined&&l.text)).toBe(true);
      expect(replyChat(s,t.id,pick.id,R)).toBe(true);
      expect(replyChat(s,t.id,pick.id,R)).toBe(false);
    }
    throw Error('대화가 끝나지 않음');
  });
  it.each([[30,'mom'],[32,'card'],[35,'school'],[45,'job'],[46,'rent']] as const)('%i일 연락은 한 번만 발생한다',(day,id)=>{
    const s=second(day);
    pulseLinkLife(s,R,'morning');
    pulseLinkLife(s,R,'night');
    expect(s.chat?.threads.filter(t=>t.life==='side:'+id)).toHaveLength(1);
    expect(receiptDue(s)).toBe(false);
  });
  it('공개 보류 시 두 글 모두 발행하지 않는다',()=>{
    for(const day of [32,39]){
      const s=second(day);
      s.firstWeek08!.decision='keep';
      feedNight(s,R);
      expect(s.feed?.storyLog?.[logKey(day===32?'banner':'actor')]).toBeUndefined();
    }
  });
  it('도하 원문을 본인에게 공유한 경우에만 후속을 한 번 연다',()=>{
    const s=second(39);
    feedNight(s,R);
    const id=s.feed!.storyLog![logKey('actor')]!;
    expect(id).toBeTruthy();
    const share={kind:'post' as const,id};
    shareLink(s,R,'T01',share);
    expect(s.chat?.life?.used).not.toContain('side:actor');
    expect(shareLink(s,R,'T03',share)).toBe(true);
    expect(shareLink(s,R,'T03',share)).toBe(false);
    expect(s.chat?.threads.at(-1)?.life).toBe('side:actor');
  });
  it('급여 장면 전에는 급여 연락을 보내지 않는다',()=>{
    const s=second(49);
    expect(dueContact(s,'night')).toBeUndefined();
  });
  it('축가 횟수는 행사 문의에서 처음 공개된다',()=>{
    expect(JSON.stringify(contacts.school)).not.toContain('축가');
    expect(JSON.stringify(contacts.wedding)).toContain('두번이요');
  });
});

describe('5~8주차 선행 조건과 회수',()=>{
  function month(day:number){
    const s=state();
    s.day=day;
    s.phase='night';
    s.company.debutDay=null;
    s.firstWeek08={personal:[],free:true,decision:'posted'};
    ensureChat(s).life={used:[],invitation:'accepted'};
    return s;
  }
  it('본편 방문과 월급 확인 후 축가, 식비, 저녁 단톡 순서',()=>{
    const s=month(40);
    expect(dueContact(s,'morning')).toBeUndefined();
    const flags:Record<string,string>={'s:d6.visit':'1'};
    s.opening={stage:'play',skipTips:true,t4:{flags}} as unknown as NonNullable<GameState['opening']>;
    expect(dueContact(s,'morning')).toBe('wedding');
    s.day=49;
    expect(dueContact(s,'morning')).toBeUndefined();
    flags['s:w08']='1';
    expect(dueContact(s,'morning')).toBe('pay');
    startContact(s,'pay',absNow(s));
    expect(dueContact(s,'morning')).toBeUndefined();
    expect(dueContact(s,'night')).toBe('team');
  });
  it('이직 답변이 없으면 후임 연락처를 위한 문서를 쓴다',()=>{
    const s=month(46);
    const t=startContact(s,'rent',absNow(s))!;
    for(let i=0;i<4;i++){
      expect(replyChat(s,t.id,threadOptions(s,t)[0]!.id,R)).toBe(true);
    }
    expect(replyChat(s,t.id,threadOptions(s,t)[2]!.id,R)).toBe(true);
    expect(s.chat?.life?.used).toContain('side:backup:T02');
    const end=contactView(s,t,threadOptions(s,t)[0]!.id);
    expect(end?.lines.at(-1)?.text).toBe('저장했다.');
  });
  it('횟수와 식비가 맞고 정산 후 영수증은 다음 회식에서만 한 번 온다',()=>{
    const s=month(50);
    const t=startContact(s,'pay',absNow(s))!;
    expect(t.lines.some(l=>l.text.includes('48,400'))).toBe(true);
    for(const i of [0,0,2]){
      const current=s.chat!.threads.at(-1)!;
      expect(replyChat(s,current.id,threadOptions(s,current)[i]!.id,R)).toBe(true);
    }
    expect(receiptDue(s)).toBe(false);
    s.results.push({day:s.day+1,minute:600,work:{task:'care_dinner'}} as unknown as GameState['results'][number]);
    s.day++;
    expect(receiptDue(s)).toBe(true);
    pulseLinkLife(s,R,'night');
    expect(receiptDue(s)).toBe(false);
    expect(s.chat?.threads.at(-1)?.life).toBe('side:receipt');
  });
});

it('뒤 시각의 말풍선이 있어도 내가 보낸 공유 글의 시각은 지금이다',()=>{
  const s=state();
  publicPost(s);
  incoming(s,'prior','T01').lines[0]!.at+=10;
  expect(shareLink(s,R,'T01',{kind:'post',id:'test-public'})).toBe(true);
  const t=s.chat!.threads.at(-1)!;
  expect(t.at).toBe(absNow(s));
  expect(t.lines[0]?.share?.id).toBe('test-public');
});
