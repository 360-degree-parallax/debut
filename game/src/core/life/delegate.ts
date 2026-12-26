import {type Feature, type State, type Book, change, note, val, week, once, selected, type Action} from './shared'
export const feature:Feature={title:'업무 위임',view(s,b){
 const auto=!!val(b,'delegate')
 return {detail:'지금까지 맡긴 편지 '+val(b,'letters')+'통 · 일반 게시물 '+val(b,'drafts')+'건. 위험 원고와 사진은 직접 확인합니다.',actions:[{id:auto?'manual':'auto',label:auto?'다시 직접 처리':'팬레터 10통씩 전달 · 일반 글 승인',run(){
 b.numbers.delegate=auto?0:1;note(s,b,auto?'직접 처리합니다.':'일반 업무를 맡겼습니다.')
 }}]}
}}
export function safeDraft(d?:{risky:boolean;topic?:string;why?:string},cut?:string){
 return !!d&&!cut&&!d.risky&&!d.topic&&!d.why
}
