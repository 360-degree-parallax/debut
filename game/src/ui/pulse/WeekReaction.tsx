// DEC-199 · 주간 결과 순서 안의 팬 반응 한 장. 값과 글은 weeklyAudience 그대로(새로 짓지 않음).
// 읽을 수 있는 반응이 없으면 부르는 쪽에서 띄우지 않는다.
import {weeklyAudience} from '../../core/weekly-audience';
import {R} from '../../game';
import type {GameState} from '../../core/model';
import UI from '../../../data/pulse-ui.json';
import './week-reaction.css';

export const weekReactionReady=(s:GameState)=>{const w=weeklyAudience(s,R);return w.row.readable&&w.count>0;};

export function WeekReaction({s,next}:{s:GameState;next:()=>void}){
  const {row,delta,fresh,tags,top}=weeklyAudience(s,R);
  const W=UI.week;
  const cells:[string,string][]=[];
  if(row.followers!=null)cells.push([W.followers,row.followers.toLocaleString('ko-KR')+(delta===null?'':' ('+(delta>0?'+':'')+delta.toLocaleString('ko-KR')+')')]);
  cells.push([W.fresh,String(fresh)],[W.cheer,String(tags[0]??0)],[W.blame,String(tags[2]??0)]);
  return <div class="wrx" role="dialog" aria-modal="true" aria-label={W.title}>
    <h2>{W.title}</h2>
    <dl>{cells.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    {top&&<figure><figcaption>{W.voices} · {top.author}</figcaption><blockquote>{top.text}</blockquote><small>♥ {top.likes.toLocaleString('ko-KR')}</small></figure>}
    <button type="button" data-week-reaction-next onClick={next}>{W.next} ›</button>
  </div>;
}
