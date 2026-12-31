import { ChipBtn } from './LinkReply';
import type { Choice } from './link-drafts';
import {storyPages} from './short-story';
import { Pfp } from './Pfp';
import { NamePhone } from './NamePhone';
import { firstDmDelay, useAuto, nightFrame, nightCount } from './first-night';
import { typingOn } from './typing';
import { lineCut } from './StoryArt';
import {shortIntro,contactScene} from '../core/tutorial-b';
import {pendingWork} from './work-summary';
import {takeDohaStory} from '../core/tutscene';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { enterIntroMusic, introCue, leadMember, memberSituation } from './bgm';
import { SignalIcon } from './SignalIcon';
import { RoomSide, placeStyle } from './LinkSide';
import { cssUrl } from './Face';
import { PxFace } from './pixel';
// 첫 7일 대본 장면(Codex DAY 1~7) 화면. 비주얼 노벨 화면(VnStage)에 대본 줄 · 고르기 · 끝 버튼을 그린다.
// 어느 장면 · 어떤 줄은 core/tutscene.ts가 상태에서 고름. 여기는 그리고 고른 답 · 봤음만 저장 — 난수 · 효과 없음, 숨김 값은 받지도 않음.
import type { ComponentChildren } from 'preact';
import { hasArt } from '../art';
import { vnPlace } from './vn-art';
import { fwResolve, type FwGo, type FwTarget } from '../core/firstweek';
import type { GameState } from '../core/model';
import { tutFlags, tutPick, type TutLineView, type TutView } from '../core/tutscene';
import { given } from '../core/talk';
import { act, R } from '../game';
import { npcBodyHas } from './Npc';
import { play } from './sfx';
import { playAlert } from './channel-alerts';
import { VnStage, type VnCast, type VnLine, type VnRel } from './VnStage';
import { firstCeoCut, memberColor, vnClock } from './vn-logic';
import './firstweek.css';
import { OFFICE_BG, PRACTICE_BG } from './new-art';

type Run = (f: (s: GameState) => unknown) => void;
const BG: Record<string, string> = { 'tut/office': OFFICE_BG, 'tut/practice': PRACTICE_BG };
/** 밤 장면은 같은 장소의 밤 그림이 있으면 그쪽(vn-art.json `<키>-night`). */
/** 배경을 먼저 혼자 보여 줄 장면(간판 · 현관). 누가 말하기 전엔 인물을 미리 세우지 않음 — Codex 배경 PR #11 권고. */
const BG_FIRST = new Set(['d1.pro-a', 'd7.exit']);
const artFor = (v: { art: string; slot: string }): string => (v.slot === 'night' && vnPlace(`${v.art}-night`) ? `${v.art}-night` : v.art);

/** 이 장면에 서는 사람: 줄에 나오는 멤버(T··) · 그림이 있는 NPC. 매니저 · 전화 상대 · 다 같이는 그림 없음. */
export function tutCast(v: TutView, s: GameState): VnCast[] {
  const ids = [...new Set([...v.lines, ...v.after, ...(v.choice?.options.flatMap((o) => o.lines) ?? [])].map((l) => l.who).filter(Boolean))];
  return ids.flatMap((id): VnCast[] => (s.members.some((m) => m.id === id) ? [{ id, kind: 'member' }] : npcBodyHas(id) ? [{ id, kind: 'npc' }] : []));
}

const toVn = (l: TutLineView): VnLine => ({ standingCue: l.standingCue, page: l.page, focus: l.focus, who: l.who, speakerphone: l.speakerphone, name: l.name, text: l.text, mood: l.mood, n: l.n, add: l.add, was: l.was, ...(l.kind ? { kind: l.kind, gauges: l.gauges, rel: l.rel } : {}), ...(l.emote ? { emote: l.emote } : {}), ...(l.cam ? { cam: l.cam } : {}) });
/** 고른 답이 대본에 남는 줄: 「나」 대사(고른 글) + 공개 관계 값이 바뀌었으면 결과 줄(글 없음 · rel만, DEC-150). 바뀐 값이 없으면 결과 줄 없음 */
function pickLines(s: GameState, v: TutView, label: string): VnLine[] {
  const rel: VnRel[] = (v.rel ?? []).map((d) => ({ ...v.relStage?.find((x) => x.id === d.who), id: d.who, name: given(s.members.find((m) => m.id === d.who)?.name ?? ''), ...(d.c ? { c: d.c } : {}), ...(d.r ? { r: d.r } : {}), ...(d.g ? { g: d.g } : {}) })).filter((d) => d.name);
  return [{ who: 'manager', name: '', text: label }, ...(rel.length || v.gauges?.length ? [{ who: '', text: '', kind: 'result' as const, rel, gauges: v.gauges?.map((g) => ({ ...g, name: g.who === 'manager' ? '나' : g.who === 'team' ? s.group.name : given(s.members.find((m) => m.id === g.who)?.name ?? '') })) }] : [])];
}

export interface TutSceneProps {
  s: GameState; v: TutView; run: Run;
  go?: (t: FwTarget) => void;
  /** 끝 버튼 대신(또는 앞에) 보일 칸: 이름 입력 · 카드 등. end 버튼은 hideEnd가 아니면 그대로 */
  extra?: ComponentChildren;
  hideEnd?: boolean;
  endLabel?: string;
  /** 끝 버튼을 누르면(봤음 저장 뒤) 하는 일 */
  onEnd?: () => void;
  /** 봤음 저장을 안 함(소개 · 프롤로그가 직접 다룸) */
  keep?: boolean;
  controls?: boolean;
  modal?: boolean;
  skip?: () => void;
  children?: ComponentChildren;
  /** 지난 장면 다시 읽기(DEC-153 N6): 읽기만 — 고르기 · 봤음 저장 · 수첩 없이 줄만, 끝에서 한 번 더 누르면 이 함수(닫기) */
  replay?: () => void;
  /** 이어 읽는 중에 닫기(없으면 replay와 같음) */
  stopReplay?: () => void;
  /** 소개 화면의 덧붙이는 클래스 · 단계(검사 선택자용) */
  cls?: string;
  step?: string;
}

export function TutScene({ s, v, run, go, extra: given_, hideEnd: hide, endLabel, onEnd, keep, controls, modal, skip, children, cls, step, replay, stopReplay }: TutSceneProps) {
  useLayoutEffect(() => { if (v.fresh) run((x) => act.tut.start(x, v.id)); }, [v.id, v.fresh]);
  // DEC-393: 팀 이름은 월요일 오후에 짓는다. 이름을 넣으면 다음 장면으로 이어진다(소개에서 부르는 옛 저장은 칸을 직접 넘긴다)
  const naming = !replay && !given_ && v.id === 'd1.name' && !s.naming?.group;
  const extra = naming ? <NamePhone key="team" s={s} side="team" line={v.lines.filter((l) => l.who === 'T20').at(-1)?.text ?? ''}
    onSubmit={(name) => { let e: string | null = null; run((x) => { e = act.t4.nameGroup(x, name); }); return e; }} /> : given_;
  const hideEnd = hide || naming;
  const cue = introCue(v.id);
  // 곡: 첫날 장면은 정해 둔 곡(cue), 그 밖에 멤버 한 명이 이끄는 장면은 그 멤버의 테마(없으면 원래 곡), 끝나면 앞 곡으로
  const lead = cue ? undefined : leadMember(tutCast(v, s).filter((c) => c.kind === 'member').map((c) => c.id));
  useLayoutEffect(() => { const c = cue ?? memberSituation(lead); return c ? enterIntroMusic(c) : undefined; }, [cue, lead]);
  if (v.fresh) return null;
  const picked = v.choice?.picked ? v.choice.options.find((o) => o.id === v.choice!.picked) ?? null : null;
  const waiting = !replay && !!v.choice && !picked;
  const short = !replay && (!!s.firstWeek08?.free || shortIntro(s) || v.id.startsWith('d1.pro-') || (s.day===0 && v.id.startsWith('d1.')));
  // 새로 넣은 줄은 앞뒤 원화가 같으면 그 원화를 이어 보여 준다
  const cuts=v.lines.map(l=>l.add?undefined:lineCut(v.id,l));
  v.lines.forEach((l,i)=>{if(l.add&&cuts[i-1]===cuts[v.lines.findIndex((x,k)=>k>i&&!x.add)])cuts[i]=cuts[i-1];});
  const pages=storyPages(v.id,v.lines.map((l,i):VnLine=>({...toVn(l),...(v.id==='d7.call' && (l.who==='T20'||l.who==='T02') ? {speakerphone:true} : {}),sourceLine:l.n??i,storyCut:cuts[i],ceoCut:v.id==='d1.pro-a' && (l.n??i)>=16 ? 'stairs' : firstCeoCut(v.id,l.n??i)})),
    picked?pickLines(s,v,picked.label):[], picked?picked.lines.map(toVn):[], waiting?[]:v.after.map(toVn),short,{main:v.size?.lines,reply:picked?.size,end:v.size?.after});
  const lines=pages.lines;
  const label = v.end?.label ?? endLabel ?? '다음';
  // 이름 붙은 끝 버튼이 없고 그냥 이어지는 장면: 「다음」 버튼 대신 화면 아무 데나 누르면 끝남(UX U10, ▼ 표시)
  const tapEnd = !!replay || (!waiting && !hideEnd && !extra && !v.result && !v.end?.label && !endLabel && lines.length > 0);
  const readKey='debut.read.v1.'+v.id
  let seenBefore=false
  try{seenBefore=localStorage.getItem(readKey)==='1'}catch{}
  const finish = () => {
    if (replay) { replay(); return; }
    if(!waiting&&!extra&&!v.result&&!keep)try{localStorage.setItem(readKey,'1')}catch{}
    const t = v.end?.go ? fwResolve(s, R, v.end.go as FwGo) : null;
    run((x) => {
      if (!keep) act.tut.done(x, v.id);
      // 장면이 끝나면서 도착한 톡이면 그 방으로 바로 간다(DEC-355)
      if (t?.tab === 'chat' && !t.room) t.room = fwResolve(x, R, v.end!.go as FwGo).room;
    });
    onEnd?.();
    if (t && go) go(t);
  };
  if (!replay && (v.id === 'd1.dm' || v.id === 'd1.group')) return <FirstNight key={v.id} initial={nightCount(v,s.opening?.t4?.reading)} v={v} run={run} finish={finish} />;
  const mark = replay ? undefined : s.opening?.t4?.reading;
  const resume = mark?.scene === v.id ? mark : undefined;
  const art = artFor(v);
  const bgPath = BG[v.art];
  return (
    <VnStage
      key={v.id}
      initialStep={pages.resume(resume?.page)}
      initialSeen={pages.resume(resume?.furthest)}
      onStep={replay || !s.opening?.t4 || !lines.length ? undefined : step => run(x => {
        const page=pages.save(step);
        const f = x.opening?.t4;
        if (f) f.reading = { scene: v.id, page, furthest: Math.max(page, resume?.furthest ?? 0) };
      })}
      state={s}
      label={lines.map((l) => l.text).join(' ')}
      class={`fw tut ${modal ? 'fw-modal' : ''} ${cls ?? ''}`}
      attrs={{ 'data-scene': v.id, ...(step ? { 'data-step': step } : {}) }}
      bg={bgPath && hasArt(bgPath) ? bgPath : null}
      art={art}
      chapter={v.chapter}
      clock={v.time ? `DAY ${s.day + 1} · ${v.time}` : vnClock(s)}
      cast={BG_FIRST.has(v.id) ? [] : tutCast(v, s)}
      lines={lines}
      controls={v.id.startsWith('d1.') || controls}
      onSkip={skip??(seenBefore&&!waiting&&!extra&&!v.result&&!keep&&!replay&&tapEnd?finish:undefined)}
      book={!replay}
      onClose={stopReplay ?? replay}
      onFinish={tapEnd ? finish : undefined}
      skipClass="fw-skip"
      choices={waiting ? (
        <ol class="choices fw-acts" aria-label="고르기">
          {v.choice!.options.map((o) => (
            <li key={o.id}>
              <button class="choice k-go fw-go" onClick={() => run((x) => act.tut.choose(x, v.id, o.id))}>
                <span class="c-body">
                  {v.id === 'd3.files' && o.id === '1' && <span class="c-sub"><SignalIcon name="media-video" />승재 개인 영상</span>}
                  {v.id === 'd6.pick' && o.id === 'history' && tutFlags(s)['d4.consent'] === '1' &&
                    <span class="c-sub"><SignalIcon name="share-scope" />행사 담당자 검토용</span>}
                  <span class="c-label">{o.label}</span>
                  {o.sub && <span class="c-sub fw-sub">{o.sub}</span>}
                </span>
              </button>
            </li>
          ))}
        </ol>
      ) : tapEnd ? undefined : (
        <>
          {v.result && <p class="fw-result" role="status">
            {v.result.split(/\s+\/\s+/).map((part,i)=><span key={i}>
              {part.split(/([+−-]\d+(?:\.\d+)?)/).map((bit,j)=>j%2
                ? <b key={j} class={bit.startsWith('+')?'gain':'loss'}>{bit}</b>
                : bit)}
            </span>)}
          </p>}
          {extra}
          {!hideEnd && !tapEnd && (
            <ol class="choices fw-acts">
              <li>
                <button class="choice k-go fw-go" onClick={finish}>
                  <span class="c-body"><span class="c-label">{label}</span></span>
                </button>
              </li>
            </ol>
          )}
        </>
      )}
    >{children}</VnStage>
  );
}

/** 오늘 화면 · 보고서 앞: 이 시간대에 보일 대본 장면이 있으면 그린다(없으면 null). */
export function TutPlay({ s, run, go, slot, modal }: { s: GameState; run: Run; go: (t: FwTarget) => void; slot: 'morning' | 'night' | 'report'; modal?: boolean }) {
  const v = tutPick(s, R, slot);
  const contact=contactScene(s)&&(v?.id==='d1.dm'||v?.id==='d1.group');
  useLayoutEffect(()=>{
    if(contact)go({tab:'chat',room:null,focus:null});
  },[contact]);
  if (!v || ((s.day===0||(s.day===1&&s.firstWeek08?.day2==='afternoon')||(s.day===2&&s.firstWeek08?.day3==='plan'&&slot==='night'))&&shortIntro(s)&&pendingWork(s))) return null;
  if(contact)return <button class="mainbtn go first-contact" onClick={()=>go({tab:'chat',room:null,focus:null})}>LINK · {v.id==='d1.dm'?'준희에게 답장하기':'단체 톡 열기'}</button>;
  const optional=shortIntro(s)&&!s.firstWeek08?.free&&v.id==='d4.morning';
  return <TutScene s={s} v={v} run={run} go={go} modal={modal}
    endLabel={s.day===0&&s.firstWeek08&&v.id==='d1.leave'?'LINK 열기':undefined}
    extra={optional?<button class="choice k-go fw-go" onClick={()=>run(x=>takeDohaStory(x,R))}>도하와 드라마 이야기하기</button>:null} />;
}
/** 첫날은 아직 일반 LINK가 잠겨 있다. 개인 톡과 초대는 순서대로 읽고, 선택한 대화만 보관한다. */
export function FirstNight({ v, run, finish, inline, initial, back, active = true }: { back?:()=>void; initial: number; /** LINK 탭 안에서 읽을 때의 게임 상태 */ inline?:GameState; v: TutView; run: Run; finish: () => void; active?:boolean; }) {
  const modal=useRef<HTMLDialogElement>(null);
  useLayoutEffect(()=>{
    if(inline)return;
    const node=modal.current!;
    node.showModal();
    return ()=>node.close();
  },[]);
  const choice = v.choice;
  const log = useRef<HTMLDivElement>(null);

  const [count, setCount] = useState(initial);
  const { shown, title, answer, incoming, last } = nightFrame(v, count);
  const advancing = useRef(-1);
  const [dots] = useState(typingOn);
  const sending = useRef(false);
  const delay = firstDmDelay(v, count, dots);
  const next = (sound = true) => {
    if (last || !active || advancing.current === count) return;
    advancing.current = count;
    if (incoming) playAlert('receive'); else if (sound) play('pop');
    run(s => {
      const t = s.opening?.t4;
      if (t) t.reading = { scene: v.id, page: count, furthest: count };
    });
    setCount(count + 1);
  };
  useAuto(active ? delay : null, () => next(false), v.id + count);
  useLayoutEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [v.id, count, last]);
  const messages=(face:(l:(typeof shown)[number])=>ComponentChildren)=>
        <div class="chat-log" ref={log} aria-live="polite" data-step={!last?'manual':undefined} tabIndex={last?undefined:0}
          aria-label={last ? title : '자동으로 이어 읽는 중 · 누르면 바로 다음 메시지'} onClick={last ? undefined : () => next()}
          onKeyDown={e=>{if(!last&&!e.repeat&&(e.key==='Enter'||e.key===' ')){e.preventDefault();next()}}}>
          {shown.map((l,i) => {
            if (v.id === 'd1.group' && l.who === 'T20' && 'n' in l && l.n === (v.size?.lines ?? 0) - 1)
              return <p key={i} class="chat-note">안준희 · 개인톡<br/>{l.text}</p>;
            if (!l.who || l.who === 'system') return <p key={i} class="chat-note">{l.text}</p>;
            const mine = l.who === 'manager';
            const head=shown[i-1]?.who!==l.who;
            return <div key={i} class={'brow '+(mine?'me':'them')+(head?' head':'')}>
              {!mine&&<span class={head?'bav':'bav gap'}>{head&&face(l)}</span>}
              <div class={mine?'bub me':'bub them'}>
                {!mine&&head&&<span class="chat-who">{l.name}</span>}
                <span class="txt">{l.text}</span>
              </div>
            </div>;
          })}
          {active&&dots&&incoming&&<div class="brow them night-typing">
            <span class="bav gap" aria-hidden="true"/>
            <div class="bub them typing" role="status" aria-label="상대가 입력 중"><span class="txt">입력 중…</span></div>
          </div>}
        </div>;
  const answers:Choice[]=(choice?.options??[]).map(o=>({key:o.id,label:o.label,run:()=>{
    if(sending.current)return;
    sending.current=true;
    play('choice');
    run(x => act.tut.choose(x,v.id,o.id));
    setCount(v.lines.length + 1);
  }}));
  const content=<>
        <header class="chat-bar">
          {back&&<button class="chat-back" aria-label="대화 목록" onClick={back}>‹</button>}
          {v.id==='d1.group'?<Pfp kind="group" who="group" size={36}/>:title==='안준희'?<Pfp link who="T20" size={36}/>:<i class="chat-glyph g-outsider"/>}
          <span class="chat-title"><b>{title}</b></span></header>
        {messages(l=>l.name==='알 수 없는 번호'?<Pfp kind="outsider" who="unknown" size={40}/>:<Pfp link who={l.who} size={40}/>)}
        {!last&&<div class="chat-opts night-auto-controls">
          <small>자동으로 이어 읽는 중</small>
          <button class="chat-opt" onClick={()=>next()} aria-label="다음 메시지 바로 보기">바로 보기 ›</button>
        </div>}
        {last && choice && !answer && <>
          <div class="chat-opts lk-chips" role="group" aria-label="답장 고르기">
            {answers.map(c=><ChipBtn key={c.key} c={c} pick={x=>x.run()}/>)}
          </div>
        </>}
        {last && (!choice || answer) && <div class="chat-opts">
          <button class="chat-opt" onClick={finish}>{v.end?.label}</button>
        </div>}
    </>;
  // LINK 탭 안: 다른 방과 똑같은 모양(왼쪽 큰 얼굴 · 오른쪽 대화). 번호를 모를 때는 얼굴 없이 장소만. 대화를 누르면 바로 다음 줄(DEC-354)
  if(inline){
    const group=v.id==='d1.group', who=group?'group':'T20', known=group||title==='안준희';
    const opts:Choice[] = !last ? [] : choice&&!answer ? answers : [{key:'end',label:v.end?.label??'다음',run:finish}];
    return <section class="phone pane pane-chat chat chat-in lkx lkx-room" data-scene={v.id} aria-label={title}
      style={{ '--lk-room-bg': cssUrl('scene/portrait/practice-room.webp'), '--mc': memberColor(who)?.bg ?? '#9b7bf0' } as Record<string, string>}>
      {known&&inline?<RoomSide s={inline} id={who} quad={group}/>
        :<div class="lkx-side" style={placeStyle('T20')}><i class="lkx-facebg" aria-hidden="true"/><div class="lkx-info"><h2><span class="lkx-name">{title}</span></h2></div></div>}
      <div class="chat-bar lkx-bar"><button type="button" class="chat-back lkx-back" aria-label="방 목록으로" onClick={back}>‹ <b>LINK</b></button></div>
      <div class="lkx-main">
        {messages((l)=>l.name==='알 수 없는 번호'?<Pfp kind="outsider" who="unknown" size={40}/>:<PxFace id={l.who}/>)}
        {opts.length>0&&<div class="chat-opts lk-chips lkx-answers"><div class="lkx-answer-row stack" role="group" aria-label={answer||!choice?undefined:'답장 고르기'}>
          {opts.map(c=><ChipBtn key={c.key} c={c} pick={x=>x.run()}/>)}
        </div></div>}
      </div>
    </section>;
  }
  return (
    <dialog ref={modal} onCancel={e=>e.preventDefault()} class="vn fw8-night" role="dialog" aria-modal="true" aria-label={v.chapter} data-scene={v.id}>
      <div class="chat chat-in" style={{display:'flex',width:'100%',maxWidth:520,margin:'auto',padding:'max(14px, env(safe-area-inset-top)) 16px max(10px, env(safe-area-inset-bottom))',boxSizing:'border-box'}}>{content}</div>
    </dialog>
  );
}
