import { background } from './backgrounds';
import { RULES } from '../core/config';
import { note } from '../core/story-mark';
import {useState} from 'preact/hooks';
import type {GameState} from '../core/model';
import {bookmark,newReading,recordedVenue,songLines,title,type Bookmark,type Venue} from '../core/one-song';
import {R} from '../game';
import {VnStage,type VnLine} from './VnStage';
import {useBack} from './navigation';
import {SongTicket} from './SongTicket';
import {StageScene} from './Finale';
import {FINALE} from '../core/finale';
import {useSceneMusic} from './scene-music';

const speakers:Record<string,string>={나:'manager',대표:'ceo',남도하:'T03',안준희:'T20',진태건:'T02',표승재:'T01'};
type Props={s:GameState;run:(f:(x:GameState)=>unknown)=>void};
export function OneSong({s,run,leave}:Props & {leave?:()=>void}){
  const [reading,setReading]=useState<Bookmark|undefined>(()=>leave?bookmark(s):undefined);
  const [choose,setChoose]=useState(false);
  const saved=bookmark(s);
  useSceneMusic(!reading?null:songLines(reading)[reading.page]?.place==='객석'?'song-seat':'song-read');
  const close=()=>{setReading(undefined);setChoose(false);leave?.()};
  useBack('note',reading||choose?close:undefined,3);
  // 완독한 뒤에는 다른 관람 위치를 골라도 첫 독서의 기록을 그대로 둔다.
  const show=(b:Bookmark)=>{
    setReading(b);setChoose(false);
    if(!saved?.done)run(x=>{if(x===s)x.oneSong=b});
  };
  const begin=(venue:Venue)=>show(saved?.done?{venue,memory:saved.memory,page:0}:newReading(s,venue));
  const open=()=>{
    if(saved){show(saved.done?{venue:saved.venue,memory:saved.memory,page:0}:saved);return}
    const venue=recordedVenue(s,R);
    if(venue)begin(venue);else setChoose(true);
  };
  if(!reading)return <article class="bk-paper one-song-card">
    <header><b>데뷔 2주년 콘서트</b><small>특별편</small></header>
    <button class="bk-row" data-song="open" onClick={open}><span>{title}<small>{saved?.seat?(saved.seat==='seat'?'객석':'무대 옆'):'진태건이 부탁한 초대권 한 장'}</small></span>{saved?.done?'다시 읽기':saved?'이어 읽기':'읽기'}　›</button>
    {saved?.done&&!s.groupLevel?.graduation&&!choose&&<button class="bk-row" onClick={()=>setChoose(true)}>다른 공연장에서 읽기　›</button>}
    {choose&&<div><p>이야기를 읽을 배경을 골라 주세요.</p>
      <button data-song="small" onClick={()=>begin('small')}>소극장</button>
      <button data-song="large" onClick={()=>begin('large')}>중극장 이상</button>
      <button onClick={close}>취소</button></div>}
  </article>;
  const rows=songLines(reading);
  const here=rows[reading.page]!;
  const lines:VnLine[]=rows.map(({name,text,place})=>({
    who:speakers[name]??name,name,text,speakerphone:name==='진태건'&&place==='공연 사흘 전'
  }));
  return <VnStage key={reading.seat??'opening'} modal book={false} class="one-song" state={s} fixedOutfit="concert"
    attrs={{'data-song':reading.seat??'opening'}} chapter={title+' · '+here.place} bg={here.place==='무대 옆'?background('BG36-02'):here.place==='객석'?background('BG57-01'):here.bg}
    scenery={here.place==='객석'?<StageScene s={s}/>:undefined}
    label={title} lines={lines} initialStep={reading.page} onStep={page=>show({...reading,page})}
    onClose={close} onFinish={reading.seat?()=>{
      if(!saved?.done)run(x=>{if(x===s){x.oneSong={...reading,done:true};note(x,RULES,'END/one-song')}});
      close();
    }:undefined}
    choices={!reading.seat?<span/>:undefined}>
    {!reading.seat&&<SongTicket who={speakers[rows[rows.length-1]!.name]??''} line={rows[rows.length-1]!.text} close={close} pick={seat=>{run(x=>{note(x,RULES,'END/one-song',seat,'turn')});show({...reading,seat,page:0})}}/>}
  </VnStage>;
}
