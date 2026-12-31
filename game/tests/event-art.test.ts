import {expect,it} from 'vitest';
import {newStoryGame,R} from '../src/game';
import {eventChoose,eventStart,eventView} from '../src/core/event-run';
import {searchAnswer} from '../src/core/taegeon-search';
import {allScripts} from '../src/core/series';
import {dialogueCut,lineCut,storyPath} from '../src/ui/StoryArt';
import {isScene,seriesArt} from '../src/ui/scene-focus';

const series=Object.keys(import.meta.glob('../public/art/series/*.webp')).map(p=>p.split('/').pop()!.slice(0,-5));
const cuts=Object.keys(import.meta.glob(['../public/art/story/six-*.webp','../public/art/story/tae-live.webp'])).map(p=>p.split('/').pop()!.slice(0,-5));
// 사건 ID → [그림, 그림이 보이는 줄 수]
const scenes:Record<string,[string,number]>={
  'e.sixPhotoa':['six-photo-a',7],'e.sixPhotob':['six-photo-b',6],'e.sixPractice':['six-practice',3],'e.sixPracticeb':['six-practice-b',7],
  'e.sixGuide':['six-guide',11],'e.sixGuidea':['six-guide-a',2],'e.sixGuideb':['six-guide-b',4],'e.sixGuidec':['six-guide-c',5],
  'e.sixPhoto':['six-photo',8],'e.sixPhotoc':['six-photo-c',7],'e.sixSongb':['six-song-b',7],'e.sixSong':['six-song-c',1],'e.sixFan':['six-fan',11],
  'e.sixPay0b':['six-pay-0',1],'e.sixPay1b':['six-pay-1',1],'e.sixPay3b':['six-pay-3',1],'e.sixPay5b':['six-pay-5',1],
};
it('이야기 그림 44장은 모두 있는 이야기에 붙고, 없는 이야기는 글만 보인다',()=>{
  expect(series).toHaveLength(44);
  for(const id of series){
    expect(allScripts.some(e=>e.id===id),id).toBe(true);
    expect(seriesArt(id)).toBe('art/series/'+id+'.webp');
  }
  expect(seriesArt('A01')).toBeUndefined();
  expect(seriesArt('constructor')).toBeUndefined();
});
it('데뷔 뒤 사건은 그 대목에서만 그림이 보인다',()=>{
  for(const [id,[cut,count]] of Object.entries(scenes)){
    const s=newStoryGame(1);
    eventStart(s,R,id);
    const shown=eventView(s,R,id)!.lines.map(l=>lineCut(id,l)).filter(Boolean);
    expect(new Set(shown),id).toEqual(new Set([cut]));
    expect(shown,id).toHaveLength(count);
  }
  expect(dialogueCut('constructor','')).toBeUndefined();
});
it('어제 라이브는 평소처럼 하라고 한 날에만 녹화 그림이 보인다',()=>{
  const shown=(id:string)=>searchAnswer(id)!.after.map(text=>dialogueCut('tae.'+id,text)).filter(Boolean);
  expect(shown('leave')).toEqual(['tae-live','tae-live','tae-live']);
  expect(shown('phone')).toEqual([]);
  expect(shown('together')).toEqual([]);
});
it('사건 그림 19장이 모두 쓰인다',()=>{
  expect(cuts.sort()).toEqual([...Object.values(scenes).map(x=>x[0]),'six-pay-2','tae-live'].sort());
  for(const cut of cuts)expect(isScene(storyPath(cut)),cut).toBe(true);
});
it('버스 앱 그림은 같이 계산해 보자고 한 답에서만 보인다',()=>{
  const shown=(pick:string)=>{
    const s=newStoryGame(1);
    eventStart(s,R,'e.sixPay2');
    expect(eventChoose(s,R,'e.sixPay2',pick)).toBe(true);
    return eventView(s,R,'e.sixPay2')!.lines.map(l=>lineCut('e.sixPay2',l)).filter(Boolean);
  };
  expect(shown('b')).toEqual(['six-pay-2']);
  expect(shown('a')).toEqual([]);
});
