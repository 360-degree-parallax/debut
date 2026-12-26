// DEC-199 · 주간 결과 순서 안의 팬 반응 한 장. 값과 글은 weeklyAudience 그대로(새로 짓지 않음).
// 읽을 수 있는 반응이 없으면 부르는 쪽에서 띄우지 않는다.
import { memberImg } from '../member-art';
import {shortName} from './short-name';
import {weeklyAudience} from '../../core/weekly-audience';
import {R} from '../../game';
import type {GameState} from '../../core/model';
import UI from '../../../data/pulse-ui.json';
import {cutById} from '../../core/pulsePhotos';
import {render} from '../../text/josa';
import {cssUrl,portraitUrl} from '../Face';
import {commentFans,memberArt} from './Desks';
import {PulseFace} from './PulseFace';
import {anonArt,fanArt} from './Stories';
import {memberHandle,officialHandle} from './ids';
import {fanRecord} from '../../core/pulseStories';
import './week-reaction.css';

export const weekReactionReady=(s:GameState)=>{const w=weeklyAudience(s,R);return w.row.readable&&w.count>0;};

export function WeekReaction({s,next}:{s:GameState;next:()=>void}){
  const {row,delta,fresh,tags,top}=weeklyAudience(s,R);
  const W=UI.week;
  const cheer=tags[0]??0, blame=tags[2]??0;
  // 사진이 없는 글: 멤버 글은 그 멤버, 팬 글은 글에 나오는 멤버. 아무도 안 나오면 그 팬의 계정 그림
  const about=top&&(s.members.find(m=>m.id===top.authorId)??s.members.find(m=>top.text.includes(shortName(m.name))));
  const fan=top&&!about&&top.kind!=='official'?(top.authorId&&fanArt(top.authorId,'cover'))||anonArt(top.id):undefined;
  const face=about??s.members[0],art=(top&&cutById(top.cutId)?.preview)||(face?memberArt(face.id):undefined);
  // 변한 게 없으면 지금 값만 보여 줌
  const moved=delta!==null&&delta!==0;
  const followers=row.followers==null?null:moved?(delta!>0?'+':'')+delta!.toLocaleString('ko-KR'):row.followers.toLocaleString('ko-KR');
  const fans=commentFans(s);
  const lines=fans.length?(top?.lines??[]).slice(0,2):[];
  return <div class="wrx pxp" role="dialog" aria-modal="true" aria-label={W.title} style={{'--pu-art':cssUrl('scene/portrait/practice-room.webp')}}>
    <figure class="wrx-top">
      {fan&&!cutById(top!.cutId)?.preview?<img class="is-fan" src={fan} alt=""/>:art&&<img {...memberImg(portraitUrl(art), 'chest')} alt=""/>}
      {top&&<><span class="wrx-tag">{W.best}</span><figcaption><b>{top.kind==='member'?shortName(top.author):top.author} <small class="pu-at">@{top.kind==='official'?officialHandle(s.group.name):top.kind==='member'&&top.authorId?memberHandle(top.authorId):top.handle??(top.authorId?fanRecord(top.authorId)?.handle:'')}</small></b><blockquote>{top.text}</blockquote><small>♥ {top.likes.toLocaleString('ko-KR')}</small></figcaption></>}
    </figure>
    <div class="wrx-side">
      <h2>{W.title}</h2>
      <dl>
        {followers!==null&&<div><dt>{W.followers}</dt><dd>{followers}</dd></div>}
        <div class="pink"><dt>{W.fresh}</dt><dd>{render(W.people,{n:String(fresh)})}</dd></div>
      </dl>
      <div class="wrx-bar"><span>{W.cheer} {cheer}</span><span>{W.blame} {blame}</span><i style={{flex:cheer||1}}/><i style={{flex:blame}}/></div>
      {lines.length>0&&<div class="wrx-fans"><h3>{W.fans}</h3><ul>{lines.map((l,i)=>{const fan=fans[i%fans.length]!;const at=fanRecord(fan.id)?.handle;
        return <li key={i}><PulseFace who={{kind:'fan',id:fan.id,name:fan.nick}}/><b>{fan.nick}{at&&<small class="pu-at">@{at}</small>}</b><span>{l}</span></li>;})}</ul></div>}
      <button type="button" data-week-reaction-next onClick={next}>{W.next}</button>
    </div>
  </div>;
}
