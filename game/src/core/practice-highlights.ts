import type {PracticeLine,PracticeAnswer} from './day1-practice';
import first from '../../data/day1-practice.json';
import second from '../../data/day2-practice.json';

const count=(blocks:{lines:string[]}[])=>blocks.reduce((n,b)=>n+b.lines.length,0);
const question=count(first.opening);
function excerpt(rows:PracticeLine[],indices:number[]){
  return indices.map(i=>rows[i]!).filter(Boolean);
}
// 게임 분 기준. 재개할 때도 원래 기록의 시간은 바뀌지 않는다.
export function spread(rows:PracticeLine[],start:number,end:number){
  const weights=[12,46,70,98,126];
  const selected=rows.length===5&&rows.every(l=>l.who)?excerpt(rows,[0,1,3,4]):rows.slice(0,5);
  return selected.map((l,i)=>({...l,at:start+Math.floor((end-start)*weights[i]!/180)}));
}
export function firstHighlights(rows:PracticeLine[],start:number,answer?:PracticeAnswer){
  if(!answer)return excerpt(rows,[71,90,question]).map((l,i)=>({...l,at:start+[4,30,first.question.at][i]!}));
  const receipt=rows[question+1]!;
  const branch=rows.slice(question+2);
  const response=excerpt(branch,answer==='yes'?[3,28,29,30,31]:[3,4,5,6,8]);
  const afternoon=rows.slice(-count(first.afternoon));
  return [receipt,...spread(response,receipt.at,start+180),
    ...spread(excerpt(afternoon,[100,101,104,105,107]),start+240,start+420)];
}
export function secondHighlights(rows:PracticeLine[],start:number,answer?:PracticeAnswer){
  const i=count(second.start);
  if(answer)return spread(excerpt(rows.slice(i),answer==='yes'?[0,2,4,6,7]:[2,3,4,6,9]),start,start+180);
  return spread(excerpt(rows,[i+4,i+6,i+13,rows.length-5,rows.length-3]),start,start+180);
}
export function cameraHighlights(rows:PracticeLine[],start:number,end:number,answer?:PracticeAnswer){
  const reply=rows.findIndex(l=>l.kind==='receipt');
  if(reply<0)return spread(excerpt(rows.slice(-6),[0,1,2,5]),start,start+29);
  const after=rows.slice(reply+1);
  return spread(excerpt(after,answer==='yes'?[4,5,6,7,9]:[1,2,3,5,6]),start+29,end);
}
