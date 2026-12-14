import {cuts} from '../src/core/pulsePhotos';
import {reviewDraft} from '../src/core/feed';
import { expect, it } from 'vitest';
import { newTestGame, R } from '../src/game';
import { ensureFeed } from '../src/core/feed';
import { serialize, deserialize } from '../src/core/save';
import { dueReviews, holdReview, reviewNotice, matches, recordSource, recorded, revision, reviewLines, reviewWords, submitReview } from '../src/core/wordReview';
import data from '../data/feed.json';
import sources from '../data/review-sources.json';

const uid = 'draft:word';
const proof = {index:6,source:'video'};
function game() {
  const s = newTestGame(8);
  ensureFeed(s,R).tasks.push({uid,item:40,member:s.members[0]!.id,kind:'draft',status:'open',chosen:null,day:s.day+1});
  return s;
}

it('구절을 찾아야 기록되며 재접속 후에도 중복되지 않는다', () => {
  const s = game();
  expect(recordSource(s,'video',0)).toBe(false);
  expect(recorded(s,'video')).toBe(false);
  expect(recordSource(s,'video',2)).toBe(true);
  const restored = deserialize(serialize(s));
  expect(recorded(restored,'video')).toBe(true);
  recordSource(restored,'video',2);
  expect(restored.book!.notes.filter(n=>n.key==='review:video')).toHaveLength(1);
});

it('근거와 단어가 모두 맞아야 수정할 수 있고 확정은 한 번만 된다', () => {
  const s = game(), v = revision(s,uid)!;
  expect(submitReview(s,R,uid,v,'fix',proof)).toBeTruthy();
  recordSource(s,'video',2);
  recordSource(s,'schedule',1);
  expect(submitReview(s,R,uid,v,'fix',{...proof,index:8})).toBeTruthy();
  expect(submitReview(s,R,uid,v,'fix',{...proof,source:'schedule'})).toBeTruthy();
  expect(submitReview(s,R,uid,v,'fix',proof)).toBeNull();
  const snapshot = serialize(s);
  expect(submitReview(s,R,uid,v,'ok')).toBeTruthy();
  expect(serialize(s)).toBe(snapshot);
  expect(s.feed!.posts.some(p=>p.text===data.drafts[40]!.fixed)).toBe(true);
});

it('다른 원고에는 대조 결과가 넘어가지 않는다', () => {
  const s = game(), v = revision(s,uid)!;
  recordSource(s,'video',2);
  s.feed!.tasks.at(-1)!.item = 34;
  expect(matches(s,uid,proof)).toBe(false);
  expect(submitReview(s,R,uid,v,'ok')).toBeTruthy();
  expect(submitReview(s,R,uid,revision(s,uid)!,'ok')).toBeNull();
});

it('모든 검토 원고의 단어와 수정 구절이 실제 본문에 대응한다', () => {
  const s = game();
  data.drafts.forEach((d,i)=>{
    s.feed!.tasks.at(-1)!.item=i;
    expect(!!d.evidence).toBe(d.risky);
    if(!d.risky)return;
    expect(sources.some(c=>c.id===d.evidence)).toBe(true);
    const words=reviewWords(d.text);
    for(const w of d.words!) expect(words.map(t=>t.replace(/[.?!,…]+$/u,''))).toContain(w);
    const lines=reviewLines(s,uid,d.text,d.fixed);
    expect(lines.filter(l=>l.replacement)).toHaveLength(1);
    expect(lines.map(l=>l.replacement||words.slice(l.start,l.end).join(' ')).join(' ')).toBe(d.fixed);
  });
});

it('보류한 단어·위치·대조 결과가 저장되고 마감은 연장되지 않는다', () => {
  const s = game(), version = revision(s,uid)!;
  const held = {version,index:6,scroll:52,choice:'fix' as const,proof};
  expect(holdReview(s,uid,held)).toBe(false);
  recordSource(s,'video',2);
  expect(holdReview(s,uid,held)).toBe(true);
  const x = deserialize(serialize(s));
  expect(dueReviews(x)).toHaveLength(0);
  x.day++;
  expect(dueReviews(x).find(t=>t.uid===uid)?.heldReview).toEqual(held);
  expect(submitReview(x,R,uid,version,'fix',proof)).toBeNull();
  expect(dueReviews(x)).toHaveLength(0);
  expect(reviewNotice(x,uid)).toContain('이미 게시');
  expect(holdReview(x,uid,held)).toBe(false);
});

it('원고 변경·자동 게시·미게시 종료를 구분한다', () => {
  const s = game(), version = revision(s,uid)!;
  expect(holdReview(s,uid,{version,scroll:0})).toBe(true);
  const t = s.feed!.tasks.find(x=>x.uid===uid)!;
  t.item = 2;
  expect(reviewNotice(s,uid)).toContain('바뀌었어요');
  expect(holdReview(s,uid,{version,scroll:0})).toBe(false);
  expect(submitReview(s,R,uid,version,'ok')).toBeTruthy();
  expect(submitReview(s,R,uid,revision(s,uid)!,'block')).toBeNull();
  expect(reviewNotice(s,uid)).toContain('종료');
  t.auto = true;
  expect(reviewNotice(s,uid)).toContain('자동 공개');
});

it('승인 원고 24편 중 준희 후속 글은 실제 댓글이 붙고 7분 뒤에만 공개한다',()=>{
 const ids=[...data.bible.map(b=>b.id),...data.drafts.map(d=>d.topic).filter(t=>t?.startsWith('PULSE-V1-'))];
 expect(new Set(ids).size).toBe(24);
 const s=game(),t=s.feed!.tasks.at(-1)!;
 t.member='T20';t.cutId='PULSE-V1-J01';
 cuts.push({id:t.cutId,member:t.member,name:'준희',title:'연습',caption:'원본',alt:'연습',preview:'preview',original:'original',paid:false});
 try {
  expect(submitReview(s,R,uid,revision(s,uid)!,'ok')).toBeNull();
  const posts=s.feed!.posts,first=posts.find(p=>p.cutId===t.cutId)!;
  expect(first.lines).toContain('앙증맞다');
  expect(posts.find(p=>p.text==='앙증맞다도 금지')!.at).toBe(first.at+7);
 } finally {cuts.pop()}
});
it('대체 자료가 없으면 원본을 수정본으로 올리지 않는다',()=>{
 const s=game(),t=s.feed!.tasks.at(-1)!;
 t.cutId='PULSE-V1-S06';
 const before=serialize(s);
 expect(reviewDraft(s,R,uid,'fix')).toBeTruthy();
 expect(serialize(s)).toBe(before);
});
