import { memberImg } from '../member-art';
import { scoopArt } from '../StoryArt';
import { PressFlash } from '../PublicMotion';
import { useRef } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { Article } from '../../core/scoop';
import { portraitUrl } from '../Face';
import { RosterPixel } from '../RosterPixel';
import { standArt } from '../new-art';
function stamp(day:number, minute:number) {
  const pad = (n:number) => String(n).padStart(2,'0');
  return 'DAY '+pad(day+1)+' · '+pad(Math.floor(minute / 60)%24)+':'+pad(minute%60);
}

function Cover({a,detail}:{a:Article;detail?:boolean}) {
  return <span class="sc-cover" aria-hidden="true"
    style={{backgroundImage:'url('+portraitUrl(scoopArt(a.message.id) ?? 'scene/portrait/'+a.scene+'.webp')+')'}}>
    {a.lineup && <span class="sc-lineup">{a.lineup.map(id=><img key={id} alt="" {...memberImg(portraitUrl(standArt(id,'photo')), 'chest', { aspect: .55 })}/>)}</span>}
    {a.member && <RosterPixel id={a.member} kind="portrait" fallback={null}/>}
    {detail && <PressFlash key={a.message.id} id={a.message.id}/>}
  </span>;
}

function Meta({a}:{a:Article}) {
  return <span class="sc-meta">
    <b>{a.category}</b>{stamp(a.message.day,a.message.minute)}
    {!a.message.read && <i role="img" aria-label="안 읽음"/>}
  </span>;
}

function Status({a}:{a:Article}) {
  const inc = a.incident;
  if (!inc) return null;
  return <span class={'sc-status'+(a.pending?' due':'')}>{a.pending
    ? '대응 필요　'+stamp(Math.floor(inc.deadline/1440),inc.deadline%1440)+'까지'
    : inc.status==='expired' ? '시한 지남' : '대응 완료'}</span>;
}

export function ScoopList({articles, open, empty,selected,compact}:{selected?:string;compact?:boolean;articles:Article[];open:(id:string)=>void;empty:string}) {
  if (!articles.length) return <p class="pu-empty">{empty}</p>;
  return <div class="sc-list">{articles.map((a,i)=>
    <button key={a.message.id} data-scoop={a.message.id} aria-current={selected===a.message.id} class={'sc-story'+(i===0?' lead':'')} onClick={()=>open(a.message.id)}>
      {!compact&&<Cover a={a}/>}
      <span class="sc-copy">
        <Meta a={a}/><strong>{a.title}</strong><Status a={a}/>
      </span>
    </button>)}</div>;
}

export function ScoopDetail({a, children}:{a:Article;children:ComponentChildren}) {
  const desk = useRef<HTMLDivElement>(null);
  return <article class="sc-detail">
    <Meta a={a}/>
    <h2>{a.title}</h2>
    {a.byline && <p class="sc-byline">{a.byline}</p>}
    {a.pending && <button class="sc-jump" onClick={() => {
      desk.current?.scrollIntoView({block:'start'});
      desk.current?.focus({preventScroll:true});
    }}><Status a={a}/><b>대응 보기 ↓</b></button>}
    {a.body && <p class="sc-body">{a.body}</p>}
    <Cover a={a} detail/>
    <small class="sc-caption">자료 화면</small>
    {a.incident && <div class="sc-desk" ref={desk} tabIndex={-1}>
      <strong>매니저 기록</strong>
      {children}
    </div>}
  </article>;
}
