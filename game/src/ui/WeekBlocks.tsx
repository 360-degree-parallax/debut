// 주간 일정 A+B(2026-12-17 사용자 채택 · 09-handoff/weekly-ab.md). 평일 3블록 · 개인 연습 설정 · 주말 2일.
// 규칙은 core/week-blocks.ts(블록 → 실제 날짜 칸)와 기존 주간표 엔진. 이 화면은 고른 것을 보여 주고 저장만 부른다.
import {useState} from 'preact/hooks';
import type {ComponentChildren} from 'preact';
import {R} from '../game';
import type {GameState} from '../core/model';
import type {StudioState} from '../core/studio';
import {BLOCKS,BLOCK_CATS,FOCI,FOCUS_LABEL,FOCUS_SKILL,actOf,blockOptions,blockView,blocksFilled,defaultFocus,effectOf,practiceFocus,assignBlock,type Focus} from '../core/week-blocks';
import {useBack} from './navigation';
import {portraitUrl} from './Face';
import {points} from '../core/points';
import './week-blocks.css';

// base './'라 변수 속 url()이 CSS 파일 기준으로 풀리지 않도록 문서 기준 절대 주소로 바꾼다.
const abs=(u:string)=>typeof document==='undefined'?u:new URL(u,document.baseURI).href;
const art=(p:string)=>'url("'+abs(portraitUrl(p))+'")';
// 주말 그림은 2×2 묶음(weekend/places · people): 칸 위치가 있으면 그 칸만 보인다.
const bg=(p:string,pos?:string)=>({'--wb-art':art(p),...(pos?{'--wb-pos':pos,'--wb-size':'200% 200%'}:{})});
const face=(id:string)=>portraitUrl('roster/pixel/portrait/'+id+'.webp');

export interface WeekBlocksProps{
  s:GameState;w:StudioState;put:(next:StudioState)=>void;
  saveFocus:(f:Record<string,Focus>)=>string;
  /** 평일 확정 · 진행(확정 전이면 확정 후 진행). 막힌 이유는 blocked */
  confirm:()=>void;confirmLabel:string;blocked:string;
  /** 칸 단위 기존 편집기(방송 준비 · 제안 카드 · 고정 칸) */
  detail:()=>void;
  weekend?:ComponentChildren;notice?:string;
}

export function WeekBlocks(p:WeekBlocksProps){
  const {s,w,put}=p;
  const [tab,setTab]=useState<'weekday'|'weekend'>('weekday');
  const [block,openBlock]=useState(-1);
  const [focusEdit,editFocus]=useState(false);
  const [error,setError]=useState('');
  useBack('today',focusEdit?()=>editFocus(false):block>=0?()=>openBlock(-1):undefined,3);
  const focus=practiceFocus(s,R);
  if(focusEdit)return <FocusEditor s={s} initial={focus} back={()=>editFocus(false)} save={f=>{const e=p.saveFocus(f);if(!e)editFocus(false);return e}}/>;
  if(block>=0)return <BlockPicker s={s} w={w} b={block} focus={focus} back={()=>openBlock(-1)} openFocus={()=>editFocus(true)}
    assign={id=>{const r=assignBlock(s,w,R,block,id);if(r.error)return r.error;put(r.next);openBlock(-1);return ''}}/>;
  const views=BLOCKS.map((_,b)=>blockView(s,w,R,b));
  const filled=blocksFilled(s,w,R);
  return <div class="wb wb-overview">
    <header class="wb-head">
      <h2><span aria-hidden="true">▦</span> 주간 일정 <small class="fl-time">WEEK {String(w.week+1).padStart(2,'0')}</small></h2>
      <div class="wb-toggle" role="tablist">
        <button role="tab" aria-selected={tab==='weekday'} onClick={()=>setTab('weekday')}>평일</button>
        <button role="tab" aria-selected={tab==='weekend'} disabled={!p.weekend} onClick={()=>setTab('weekend')}>주말</button>
      </div>
      <button class="wb-ghost" onClick={()=>editFocus(true)}>개인 연습 설정</button>
    </header>
    {tab==='weekend'&&p.weekend?p.weekend:<>
      {p.notice&&<p class="wb-notice">{p.notice}</p>}
      <div class="wb-cards">{views.map(v=>{
        const a=actOf(v.act);
        const e=effectOf(s,R,v.job??null);
        return <button class={'wb-card'+(v.past?' past':'')+(v.fixed?' fixed':'')} key={v.index} disabled={v.past||v.fixed}
          style={{'--wb-art':art(a?.art??'studio/day.webp')}} aria-label={v.label+' '+(a?.name??'빈칸')} onClick={()=>{setError('');openBlock(v.index)}}>
          <span class="wb-day">{v.label}</span>{!v.past&&!v.fixed&&<span class="wb-edit" aria-hidden="true">✎</span>}
          {(v.past||v.fixed)&&<span class="wb-lock">{v.past?'완료':'고정'}</span>}
          <span class="wb-foot"><small>{a?BLOCK_CATS[a.cat]:''}{v.mixed?' · 일부 다른 일정':''}</small>
            <strong>{a?.name??(v.job?'기존 일정':'일정 추가')}</strong>
            {(e.gain||e.cost)&&<em><b>{e.gain}</b> {e.cost}</em>}</span>
        </button>;
      })}</div>
      <footer class="wb-bottom">
        <div class="wb-focus">{s.members.map(m=><img key={m.id} alt="" width="34" height="34" src={face(m.id)}/>)}
          <span><b>개인 연습</b><small>{s.members.map(m=>m.name.slice(1)+' '+FOCUS_LABEL[focus[m.id]!]).join('　')}</small></span></div>
        <button class="wb-link" onClick={p.detail}>칸별 편집</button>
        <button class="wb-cta" disabled={!filled||!!p.blocked} title={p.blocked} onClick={p.confirm}>{p.confirmLabel}　✓</button>
      </footer>
      {(error||p.blocked)&&<p class="wb-error" role="alert">{error||p.blocked}</p>}
    </>}
  </div>;
}

function BlockPicker({s,w,b,focus,back,assign,openFocus}:{s:GameState;w:StudioState;b:number;focus:Record<string,Focus>;back:()=>void;assign:(id:string)=>string;openFocus:()=>void}){
  const options=blockOptions(s,w,R,b);
  const current=blockView(s,w,R,b).act;
  const [cat,setCat]=useState(actOf(current)?.cat??0);
  const [chosen,choose]=useState(current||options.find(o=>o.act.cat===cat&&!o.error)?.act.id||'practice');
  const [error,setError]=useState('');
  const pick=options.find(o=>o.act.id===chosen)??options[0]!;
  const rows=options.filter(o=>o.act.cat===cat);
  return <div class="wb wb-pick">
    <section class="wb-art" style={{'--wb-art':art(pick.act.art)}}>
      <header><button class="wb-back" aria-label="주간 일정" onClick={back}>←</button><b>주간 일정</b><span class="fl-time">{w.week+1}주차　{BLOCKS[b]!.label}</span></header>
      <div class="wb-desc"><small>✧ 그룹 일정 / {BLOCK_CATS[pick.act.cat]}</small><h2>{pick.act.name}</h2>
        <p>{R.weekBlocks.text.desc[pick.act.id]??''}</p>
        {pick.error?<p class="wb-why">{pick.error}</p>:<p class="wb-chips"><span>{pick.gain||'효과 없음'}</span>{pick.cost&&<span>{pick.cost}</span>}<span>{pick.days}일</span></p>}
        {pick.act.cat===0&&pick.act.id!=='mock'&&<button class="wb-members" onClick={openFocus}>
          {s.members.map(m=><span key={m.id}><img alt="" width="26" height="26" src={face(m.id)}/>{FOCUS_LABEL[focus[m.id]!]}</span>)}<b>연습 설정 ›</b></button>}
      </div>
    </section>
    <section class="wb-list">
      <div class="wb-tabs" role="tablist">{BLOCK_CATS.map((c,i)=><button role="tab" aria-selected={cat===i} disabled={!options.some(o=>o.act.cat===i)} onClick={()=>{setCat(i);const f=options.find(o=>o.act.cat===i&&!o.error)??options.find(o=>o.act.cat===i);if(f)choose(f.act.id)}}>{c}</button>)}</div>
      {rows.map(o=><button key={o.act.id} class="wb-row" aria-pressed={chosen===o.act.id} onClick={()=>{setError('');choose(o.act.id)}}>
        <img alt="" src={portraitUrl(o.act.art,.33)}/><span><b>{o.act.name}</b><small>{o.error?'🔒 '+o.error:[o.gain,o.cost].filter(Boolean).join('　·　')}</small></span>
        <i aria-hidden="true">{chosen===o.act.id?'✓':''}</i></button>)}
      <button class="wb-cta" disabled={!!pick.error} onClick={()=>setError(assign(pick.act.id))}>{BLOCKS[b]!.label}에 배정하기　→</button>
      {error&&<p class="wb-error" role="alert">{error}</p>}
    </section>
  </div>;
}

function FocusEditor({s,initial,back,save}:{s:GameState;initial:Record<string,Focus>;back:()=>void;save:(f:Record<string,Focus>)=>string}){
  const [draft,set]=useState(initial);
  const [error,setError]=useState('');
  const low=s.members.map(m=>({m,f:draft[m.id]!})).sort((a,b)=>a.m.skills[FOCUS_SKILL[a.f]]-b.m.skills[FOCUS_SKILL[b.f]])[0];
  return <div class="wb wb-focus-edit">
    <header class="wb-head"><button class="wb-back" aria-label="뒤로" onClick={back}>←</button><h2>개인 연습 설정</h2>
      <button class="wb-ghost" onClick={()=>set(Object.fromEntries(s.members.map(m=>[m.id,defaultFocus(s,R,m.id)])))}>↺ 기본 설정</button>
      <button class="wb-cta" onClick={()=>setError(save(draft))}>설정 저장　✓</button></header>
    <p class="wb-notice">‘연습’과 ‘집중 레슨’에 적용돼요. 바꿀 때까지 다음 주에도 그대로예요.{low?` 지금 고른 종목 가운데 ${low.m.name.slice(1)}의 ${FOCUS_LABEL[low.f]}가 가장 낮아요.`:''}</p>
    <div class="wb-cols">{s.members.map(m=><section key={m.id} class="wb-col">
      <div class="wb-face" style={{'--wb-art':art('roster/pixel/portrait/'+m.id+'.webp')}}><b>{m.name}</b><small>{FOCUS_LABEL[draft[m.id]!]} 연습</small></div>
      {FOCI.map(f=>{const v=points(m.skills[FOCUS_SKILL[f]],R);return <button key={f} role="radio" aria-checked={draft[m.id]===f} onClick={()=>set({...draft,[m.id]:f})}>
        <i aria-hidden="true">{draft[m.id]===f?'✓':''}</i><b>{FOCUS_LABEL[f]}</b><span class="wb-bar"><span style={{width:Math.min(100,v/10)+'%'}}/></span><span class="fl-time">{v}</span></button>})}
    </section>)}</div>
    {error&&<p class="wb-error" role="alert">{error}</p>}
  </div>;
}

// ── 주말: 매니저의 방 위 토 · 일 카드 두 장. 하루에 하나, 비워 둘 수 있다. 금요일에 잡은 약속은 비우기로 지우지 않는다. ──
export interface WeekendSlot{day:number;label:string;item?:{name:string;tab:number;art:string;gain:string;pos?:string};meeting:boolean;done:boolean}
export interface WeekendPick{id:string;tab:number;name:string;hint:string;gain:string;art:string;pos?:string}
export function WeekendPlan({slots,options,plan,confirm,note}:{slots:WeekendSlot[];options:(day:number)=>WeekendPick[];
  plan:(day:number,id:string|null)=>string;confirm?:()=>void;note?:string}){
  const [open,setOpen]=useState<number|null>(null);
  const [tab,setTab]=useState(0);
  const [chosen,choose]=useState('');
  const [error,setError]=useState('');
  useBack('today',open!==null?()=>setOpen(null):undefined,3);
  const slot=slots.find(x=>x.day===open);
  if(slot){
    const list=options(slot.day),pick=list.find(o=>o.id===chosen)??list.find(o=>o.tab===tab);
    return <div class="wb wb-pick">
      <section class="wb-art" style={bg(pick?.art??'weekend/room.webp',pick?.pos)}>
        <header><button class="wb-back" aria-label="매니저의 방" onClick={()=>setOpen(null)}>←</button><b>매니저의 방</b><span class="fl-time">{slot.label}</span></header>
        <div class="wb-desc"><small>✧ 나의 주말 / {WEEKEND_TABS[pick?.tab??tab]}</small><h2>{pick?.name??'비워 두기'}</h2><p>{pick?.hint??'이날은 쉬어도 돼요.'}</p>
          {pick?.gain&&<p class="wb-chips"><span>{pick.gain}</span></p>}</div>
      </section>
      <section class="wb-list">
        <div class="wb-tabs" role="tablist">{WEEKEND_TABS.map((t,i)=><button role="tab" aria-selected={tab===i} onClick={()=>{setTab(i);choose(list.find(o=>o.tab===i)?.id??'')}}>{t}</button>)}</div>
        {list.filter(o=>o.tab===tab).map(o=><button key={o.id} class="wb-row" aria-pressed={pick?.id===o.id} onClick={()=>{setError('');choose(o.id)}}>
          <em class="wb-thumb" aria-hidden="true" style={bg(o.art,o.pos)}/><span><b>{o.name}</b><small>{o.gain}</small></span><i aria-hidden="true">{pick?.id===o.id?'✓':''}</i></button>)}
        {!list.some(o=>o.tab===tab)&&<p class="wb-notice">{tab===3?'지금 확인할 수 있는 자료를 모두 수첩에 기록했어요.':tab===2?'약속은 금요일 LINK로 온 제안을 수락하면 토요일에 잡혀요.':'지금 고를 수 있는 일정이 없어요.'}</p>}
        <div class="wb-bottom"><button class="wb-ghost" onClick={()=>{const e=plan(slot.day,null);setError(e);if(!e)setOpen(null)}}>비워 두기</button>
          <button class="wb-cta" disabled={!pick} onClick={()=>{if(!pick)return;const e=plan(slot.day,pick.id);setError(e);if(!e)setOpen(null)}}>{slot.label} 일정으로 배정　→</button></div>
        {error&&<p class="wb-error" role="alert">{error}</p>}
      </section>
    </div>;
  }
  return <div class="wb-weekend">
    <p class="wb-notice">☾ 개인 시간　토요일과 일요일에 한 가지씩 고를 수 있어요.</p>
    <div class="wb-cards">{slots.map(x=><button key={x.day} class={'wb-card'+(x.item?'':' wb-empty')} disabled={x.done}
      style={x.item?bg(x.item.art,x.item.pos):undefined} onClick={()=>{setOpen(x.day);setTab(x.item?.tab??0);choose('');setError('')}}>
      <span class="wb-day">{x.label}</span>{!x.done&&<span class="wb-edit" aria-hidden="true">{x.meeting?'🔒':'✎'}</span>}
      <span class="wb-foot"><small>{x.item?WEEKEND_TABS[x.item.tab]:'나의 주말'}{x.meeting?' · 확정된 약속':''}</small><strong>{x.item?.name??'비워 두기'}</strong>{x.item?.gain&&<em><b>{x.item.gain}</b></em>}</span>
    </button>)}</div>
    <footer class="wb-bottom"><span><b>나의 주말</b>　<small>{note??'일정이 없는 날은 비워 둬도 돼요.'}</small></span>{confirm&&<button class="wb-cta" onClick={confirm}>주말 일정 확정　✓</button>}</footer>
  </div>;
}
export const WEEKEND_TABS=['외출','자기계발','약속','조사'] as const;
