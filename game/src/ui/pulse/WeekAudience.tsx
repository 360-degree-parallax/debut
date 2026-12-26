import {crowdPoints} from '../../core/crowd';
import {weeklyAudience} from '../../core/weekly-audience';
import {R} from '../../game';
import type {GameState} from '../../core/model';

export function WeekAudience({s,open}:{s:GameState;open:(id:string)=>void}){
 const {row,delta,count,fresh,mentions,tags,top,days}=weeklyAudience(s,R);
 if(!row.readable)return null;
 return <details style={{padding:'12px 16px',lineHeight:1.7,fontSize:'13px',overflowWrap:'anywhere'}}>
   <summary>이번 주 팬 반응 · {count?'공개 글 '+count+'건':'게시물 반응 없음'}</summary>
   월요일부터 지금까지 · 기록 {days}일<br/>
   팔로워 {row.followers?.toLocaleString()} · 순증 {delta===null?'비교 전':(delta>0?'+':'')+delta}<br/>
   새로 글을 쓴 팬 {fresh}명 · 팬 수 {row.fans??'데뷔 후 공개'} · 팬덤 지수 {crowdPoints(row.fandom,'fandom',R)}<br/>
   멤버 언급 {mentions}회 · 여론 {tags.reduce((a,b)=>a+b,0)}건<br/>
   응원 {tags[0]} · 기타 {tags[1]} · 비판 {tags[2]}
   {top&&<div><button type="button" onClick={()=>open(top.id)}>대표 글 보기 · {top.author} ♥ {top.likes} · 댓글 {top.comments} ›</button></div>}
 </details>;
}
