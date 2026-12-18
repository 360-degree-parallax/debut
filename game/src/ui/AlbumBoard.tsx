import {useRef,useState} from 'preact/hooks';
import {act,R} from '../game';
import type {GameState} from '../core/model';
import type {ConceptMeetingView} from '../core/concept';
import {changed,fields,look,matches,sounds,summary,themes,visuals,type Album} from '../core/album-board';
import {conceptDef} from '../core/team';
import {conceptHint} from '../core/hint';
import {MemberFace,portraitUrl} from './Face';
import {vnBust} from './vn-art';
import {Fx} from './Fx';
import './album-board.css';

const labels={theme:'테마',visual:'이미지',sound:'음악'};
const choices={theme:themes,visual:visuals.map(v=>v.visual),sound:Object.keys(sounds)};
type Props={s:GameState;v:ConceptMeetingView;call:(f:(x:GameState)=>string|null)=>void;err:string|null};
export function AlbumBoard({s,v,call,err}:Props){
  const mt=s.team!.meeting!;
  const b=mt.board!;
  const index=Math.max(0,mt.cards.indexOf(b.active));
  const card=v.cards[index]!;
  const id=card.id;
  const base=b.originals[id]!;
  const [edit,set]=useState<Album|null>(null);
  const saved=b.drafts[id]??base;
  const a=edit??saved;
  const visual=look(a);
  const field=changed(a,base)[0];
  const x=useRef<number|null>(null);
  const body=useRef<HTMLDivElement>(null);
  const top=()=>{if(body.current)body.current.scrollTop=0};
  const select=(i:number)=>{
    const next=mt.cards[i];
    if(!edit&&next){call(st=>act.team.editAlbum(st,next));top()}
  };
  const previous=s.team?.plans.at(-1)?.album;
  const rec=v.cards.findIndex(c=>c.recommended);
  const ceo=v.cards.find(c=>c.ceo)!;
  const actions=(how:'push'|'members'|'ceo')=>call(st=>act.team.concept(st,how,how==='push'?id:null));
  return <section class="tm-cards ab">
    <div class="ab-head"><b>컴백 기획안</b><small>D-{mt.comeback-s.day}</small></div>
    {!edit&&<nav aria-label="기획안 비교">{v.cards.map((c,i)=>
      <button key={c.id} onClick={()=>select(i)} aria-pressed={i===index}>
        <small>{String.fromCharCode(65+i)}안{c.extra?' · 추가':''}</small>
        {(b.drafts[c.id]??b.originals[c.id])!.visual}
      </button>)}</nav>}
    <div class="ab-scroll" ref={body}>
      {edit?<div class="ab-editor">
        <b>{String.fromCharCode(65+index)}안 수정</b>
        <p>원안　{summary(base)}</p>
        <label>앨범명<input value={edit.name} onInput={e=>set({...edit,name:e.currentTarget.value})}/></label>
        <p>앨범명은 24자까지, 아래 세 항목은 하나만 바꿀 수 있어요.</p>
        {fields.map(k=><label key={k}>{labels[k]}
          <select disabled={!!field&&field!==k} value={edit[k]} onChange={e=>set({...edit,[k]:e.currentTarget.value})}>
            {choices[k].map(opt=><option key={opt} value={opt}>{opt}</option>)}
          </select></label>)}
        <button onClick={()=>set({...base})}>원안 불러오기</button>
      </div>:<div class="ab-cover" style={{'--ink':'#'+visual.ink,'--tint':'#'+visual.tint}}
        onTouchStart={e=>x.current=e.touches[0]?.clientX??null}
        onTouchEnd={e=>{const dx=(e.changedTouches[0]?.clientX??0)-(x.current??0);if(x.current!=null&&Math.abs(dx)>45)select(index-Math.sign(dx));x.current=null}}>
        <div class="ab-cast">{s.members.map(m=>{
          const art=vnBust(m.id,index%2?'focus':'neutral');
          return <div key={m.id}>{art?<img src={portraitUrl(art.src,.25)} alt={m.name}/>:<MemberFace id={m.id}/>}</div>
        })}</div>
        <small>{s.group.name}　/　컬러 시안　0{index+1}</small>
        <strong>{a.name}</strong>
      </div>}
      <article>
        <b>{summary(a)}</b>
        {id===b.evidence&&visual.family===id&&<p>최근 PULSE 반응을 제안 근거로 첨부해요.</p>}
        {field&&<p>{labels[field]} 수정　{base[field]} → {a[field]}</p>}
        <p>{a.theme!==visual.theme&&field!=='visual'?a.theme+' 테마로 장면 재구성 예정':visual.scene}</p>
        <dl><dt>착장</dt><dd>{visual.outfit}</dd><dt>사운드</dt><dd>{sounds[a.sound]}</dd>
        <dt>확인</dt><dd>{matches(a)?conceptDef(visual.family)!.risk:'음악과 동선이 잘 맞는지 편곡 회의에서 한 번 더 확인해야 해요.'}</dd></dl>
        {previous&&<p>전작 〈{previous.name}〉와 {previous.visual===a.visual?'같은 이미지예요.':'이미지가 달라요.'}</p>}
        {v.selfSongs.map((l,i)=><p key={'self'+i}>{l}</p>)}
        {!edit&&<>
          <p>{base.visual} 원안 선호　{[card.ceo?'대표':'',...card.wantedBy].filter(Boolean).join(' · ')||'아직 없음'}</p>
          {rec>=0&&<span class="tm-tag rec">{String.fromCharCode(65+rec)}안 · {v.recommendText}</span>}
          <details><summary>회의 기록과 멤버 의견</summary>
            {v.lines.map((l,i)=><p key={i}>{l}</p>)}
            {v.chat.map((l,i)=><p key={i}><b>{l.who} </b>{l.text}</p>)}
          </details>
          <p>다른 원안으로 결정되면 수정 내용은 적용되지 않아요.</p>
          <div class="tm-acts">
            <button onClick={()=>actions('members')}>멤버 뜻 전하기<small>{v.membersPick}</small><Fx text={conceptHint(s,'members',null,R)}/></button>
            <button onClick={()=>actions('ceo')}>대표에 맡기기<small>{b.originals[ceo.id]!.visual}</small><Fx text={conceptHint(s,'ceo',null,R)}/></button>
          </div>
        </>}
      </article>
    </div>
    {err&&<p class="err" role="alert">{err}</p>}
    <footer>{edit?<><button onClick={()=>{set(null);top();call(()=>null)}}>취소</button>
      <button class="primary" onClick={()=>call(st=>{const error=act.team.editAlbum(st,id,edit);if(!error){set(null);top()}return error})}>수정 저장</button></>:
      <><button onClick={()=>{set({...saved});top()}}>수정하기</button>
      <button class="primary" onClick={()=>actions('push')}>{String.fromCharCode(65+index)}안 제안하기{field!=='visual'&&<Fx text={conceptHint(s,'push',id,R)}/>}</button></>}</footer>
  </section>;
}
