import {book,note,val,type Book,type Feature,type State} from './shared'
export type Entrust='letters'|'posts'
/** 팬레터와 일반 게시물을 따로 맡긴다(#446). 둘을 함께 맡기던 옛 저장(delegate)은 두 가지 모두 맡긴 것으로 읽는다. */
export const entrusted=(b:Book|undefined,k:Entrust)=>!!b&&!!(b.numbers['auto-'+k]??b.numbers.delegate)
/** 「할 일과 기록」의 맡긴 일 스위치(2026-12-27 사용자 채택 맡긴 일 B). 저녁을 쓰지 않으므로 낮에도 바꾼다 */
export function setEntrust(s:State,k:Entrust,on:boolean){
 if(s.opening?.flow!=='fixed4')return
 const b=book(s);if(entrusted(b,k)===on)return
 const next={letters:entrusted(b,'letters'),posts:entrusted(b,'posts'),[k]:on}
 b.numbers['auto-letters']=next.letters?1:0;b.numbers['auto-posts']=next.posts?1:0
 b.numbers.delegate=next.letters||next.posts?1:0
 note(s,b,k==='letters'?(on?'팬레터를 10통씩 전합니다.':'팬레터는 직접 봅니다.'):on?'일반 게시물을 맡겼습니다.':'게시물은 직접 봅니다.')
}
// 둘을 한 번에 맡기고 되돌리는 옛 동작. 값은 위 스위치와 같다
export const feature:Feature={title:'업무 위임',view(s,b){
 const auto=entrusted(b,'letters')||entrusted(b,'posts')
 return {detail:'지금까지 맡긴 편지 '+val(b,'letters')+'통 · 일반 게시물 '+val(b,'drafts')+'건. 위험 원고와 사진은 직접 확인합니다.',actions:[{id:auto?'manual':'auto',label:auto?'다시 직접 처리':'팬레터 10통씩 전달 · 일반 글 승인',run(){
  setEntrust(s,'letters',!auto);setEntrust(s,'posts',!auto)
 }}]}
}}
export function safeDraft(d?:{risky:boolean;topic?:string;why?:string},cut?:string){
 return !!d&&!cut&&!d.risky&&!d.topic&&!d.why
}
