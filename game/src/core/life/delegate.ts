import {type Feature,type State,type Book,book,note,val,type Action} from './shared'
import {logLine} from './workload'
export type Entrust='letters'|'posts'
/** 팬레터와 일반 게시물을 따로 맡긴다. 둘을 함께 맡기던 옛 저장(delegate)은 두 가지 모두 맡긴 것으로 읽는다. */
export const entrusted=(b:Book|undefined,k:Entrust)=>!!b&&!!(b.numbers['auto-'+k]??b.numbers.delegate)
function entrust(b:Book,letters:boolean,posts:boolean){
 b.numbers['auto-letters']=letters?1:0;b.numbers['auto-posts']=posts?1:0
 b.numbers.delegate=letters||posts?1:0
}
/** 「할 일과 기록」의 맡긴 일 스위치(2026-12-27 사용자 채택 맡긴 일 B). 저녁을 쓰지 않으므로 낮에도 바꾼다 */
export function setEntrust(s:State,k:Entrust,on:boolean){
 if(s.opening?.flow!=='fixed4')return
 const b=book(s);if(entrusted(b,k)===on)return
 entrust(b,k==='letters'?on:entrusted(b,'letters'),k==='posts'?on:entrusted(b,'posts'))
 note(s,b,k==='letters'?(on?'팬레터를 10통씩 전합니다.':'팬레터는 직접 봅니다.'):on?'일반 게시물을 맡겼습니다.':'게시물은 직접 봅니다.')
}
export const feature:Feature={title:'업무 위임',view(s,b){
 const letters=entrusted(b,'letters'),posts=entrusted(b,'posts'),any=letters||posts
 const set=(id:string,label:string,l:boolean,p:boolean,line:string):Action=>({id,label,run(){entrust(b,l,p);note(s,b,line)}})
 const actions=[
  ...(letters&&posts?[]:[set('auto','둘 다 맡기기',true,true,'팬레터와 일반 게시물을 맡겼습니다.')]),
  letters?set('ownLetters','팬레터 직접 보기',false,posts,'팬레터는 직접 봅니다.'):set('autoLetters','팬레터만 더 맡기기',true,posts,'팬레터를 10통씩 전합니다.'),
  posts?set('ownPosts','게시물 직접 보기',letters,false,'게시물은 직접 봅니다.'):set('autoPosts','일반 게시물만 더 맡기기',letters,true,'일반 게시물을 맡겼습니다.'),
  ...(any?[set('manual','모두 직접 처리',false,false,'직접 처리합니다.')]:[])]
 const log=(b.work??[]).slice(0,6).map(logLine)
 return {moved:true,detail:'팬레터 · '+(letters?'맡김':'직접')+' / 일반 게시물 · '+(posts?'맡김':'직접')+'\n지금까지 편지 '+val(b,'letters')+'통, 게시물 '+val(b,'drafts')+'건을 처리했습니다. 멤버가 직접 쓴 글과 사진, 위험한 글은 맡겨도 직접 확인합니다.\n\n'+
  (log.length?'처리 내역\n'+log.join('\n'):'아직 처리 내역이 없습니다. 일주일 안에 같은 연락이 또 오면 여기에 묶입니다.'),actions}
}}
export function safeDraft(d?:{risky:boolean;topic?:string;why?:string},cut?:string){
 return !!d&&!cut&&!d.risky&&!d.topic&&!d.why
}
