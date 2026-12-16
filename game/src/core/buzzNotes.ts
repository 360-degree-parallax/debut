import type { GameState } from './model';
import type { Rules } from './config';
import { cutById } from './pulsePhotos';
import { buzzBoard } from './feed';

const roster=/^T(0[1-9]|1[0-9]|2[0-4])$/;
export type Clip={kind:'stage';ids:string[];shot?:'first'|'duo'|'single'|'film'}|{kind:'burst';frames:string[]};
export function publicClip(s:GameState,id:string):Clip|undefined {
  const now=s.day*1440+s.minute;
  const b=s.feed?.buzz.find(x=>x.id===id);
  if(s.endingRecords?.some(e=>e.filmBuzz===id&&e.published)&&b&&b.at<=now&&now-b.at<2880)
    return {kind:'stage',shot:'film',ids:['T02']};
  const ending=s.endingRecords?.find(e=>e.buzz===id);
  if(ending?.aired && b && b.at<=now && now-b.at<2880)return {kind:"stage",shot:ending.shot,ids:ending.aired==="duo"?["T20","T02"]:["T20"]};
  if(!b?.signal || b.at>now || now-b.at>=2880)return;
  const sig=s.feed?.signals.find(x=>x.id===b.signal);
  if(!sig || sig.day*1440+sig.minute!==b.at)return;
  if(sig.kind==='stage' && sig.src?.kind==='task' && sig.members.length && sig.members.every(m=>roster.test(m)))
    return {kind:'stage',ids:sig.members};
  if(!['draft_ok','draft_fix','draft_risky'].includes(sig.kind))return;
  const post=s.feed?.posts.find(p=>p.sigId===sig.id && p.kind==='member' && p.author===sig.members[0]
    && p.at===b.at && !p.rx?.pending && p.cutId);
  const cut=cutById(post?.cutId);
  if(cut && cut.member===post?.author && !cut.paid && cut.frames && cut.frames.length>1)
    return {kind:'burst',frames:cut.frames};
}

export type BuzzNote = NonNullable<NonNullable<GameState['feed']>['buzzNotes']>[number];
export const sourceName = { text:'BUZZ 원문', stage:'공개 무대', burst:'공개 연속 사진' };

export function buzzLines(post:{body?:string;title:string}){
  return (post.body?.trim() || post.title).split(/(?<=[.?!。？！])\s+|\n+/u).filter(Boolean);
}

export function saveBuzzLine(s:GameState,r:Rules,id:string,line:number,source:BuzzNote['source']){
  const post=buzzBoard(s,r).find(p=>p.id===id);
  if(!post || !s.feed || !Number.isInteger(line))return;
  const quote=buzzLines(post)[line];
  if(!quote || (source!=='text' && publicClip(s,id)?.kind!==source))return;
  const notes=s.feed.buzzNotes??=[];
  const old=notes.findIndex(n=>n.id===id && n.line===line && n.at===post.at);
  const air=notes[old]?.air;
  if(old>=0)notes.splice(old,1);
  const stage=publicClip(s,id)?.kind==='stage';
  notes.unshift({id,at:post.at,line,source,quote,air,stage});
}

// 만료된 글은 인용만 보관한다. 유효 시간 안에 철회된 원문·자료는 노출하지 않는다.
export function buzzRecords(s:GameState,r:Rules){
  const notes=s.feed?.buzzNotes??[];
  if(!notes.length)return [];
  const posts=buzzBoard(s,r);
  const now=s.day*1440+s.minute;
  return notes.map(note=>{
    const expired=now-note.at>=2880;
    const post=posts.find(p=>p.id===note.id && p.at===note.at && buzzLines(p)[note.line]===note.quote);
    const clip=post && note.source!=='text'?publicClip(s,note.id):undefined;
    const available=post && (note.source==='text'||clip?.kind===note.source);
    return {note:{...note,stage:note.stage??publicClip(s,note.id)?.kind==='stage'},expired,post:available?post:undefined,clip:available?clip:undefined};
  });
}
