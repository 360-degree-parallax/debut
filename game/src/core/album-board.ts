import data from '../../data/album-board.json';
import type {ConceptMeeting} from './team';
import type {GameState} from './model';
import {hashStr} from './rng';

export const themes=data.themes;
export const sounds:Record<string,string>=data.sounds;
export const visuals=data.visuals.map(row=>{
  const [visual,family,name,theme,sound,scene,outfit,ink,tint]=row as [string,string,string,string,string,string,string,string,string];
  return {visual,family,name,theme,sound,scene,outfit,ink,tint};
});
export type Album={name:string;theme:string;visual:string;sound:string};
export const look=(a:Album)=>visuals.find(v=>v.visual===a.visual)!;
export const fields=['theme','visual','sound'] as const;
export const changed=(a:Album,b:Album)=>fields.filter(k=>a[k]!==b[k]);
export const summary=(a:Album)=>[a.theme,a.visual,a.sound].join(' · ');
export interface Board {rejected?:boolean; evidence?:string; originals:Record<string,Album>; drafts:Record<string,Album>; active:string}

export function makeBoard(s:GameState,ids:string[],seed:string):Board{
  const last=s.team?.plans.at(-1)?.album;
  const originals:Record<string,Album>={};
  for(const id of ids){
    const choices=visuals.filter(v=>v.family===id);
    const fresh=choices.filter(v=>v.visual!==last?.visual);
    const pool=fresh.length?fresh:choices;
    const {name,theme,visual,sound}=pool[hashStr(seed+'|look|'+id)%pool.length]!;
    const used=new Set(s.team?.plans.map(p=>p.album?.name));
    let title=name;
    for(let n=2;used.has(title);n++)title=name+' '+n;
    originals[id]={name:title,theme,visual,sound};
  }
  const prior=s.activity?.records.at(-1);
  const special=s.annual?.read&&!s.team?.plans.some(p=>p.album?.theme==='우리의 계절')?'우리의 계절':
    prior?.opinion==='down'?'다시 시작':prior?.fansigns?'편지':prior?.shows?'무대 뒤':null;
  if(special&&ids[2])originals[ids[2]]!.theme=special;
  return {originals,drafts:{},active:ids[0]!};
}

export function editAlbum(s:GameState,id:string,input?:Album):string|null{
  const mt=s.team?.meeting;
  const b=mt?.board;
  if(!mt||mt.step!=='concept'||!b||!mt.cards.includes(id)||!b.originals[id])return '현재 회의에서 열린 제안만 고를 수 있어요.';
  if(input){
    const {theme,visual,sound,name}=input;
    if(!themes.includes(theme)||!look(input)||!Object.hasOwn(sounds,sound)||typeof name!=='string')return '목록에서 골라 주세요.';
    if(changed(b.originals[id],input).length>1)return '테마, 이미지, 음악 중 한 항목만 바꿀 수 있어요.';
    if(!name.trim()||[...name.trim()].length>24||/[\x00-\x1f]/.test(name))return '앨범명은 한 줄로 1~24자까지 입력해 주세요.';
    b.drafts[id]={theme,visual,sound,name:name.trim()};
  }
  b.active=id;
  return null;
}

// 위임 또는 반려 시 매니저가 편집하던 초안은 채택되지 않는다.
export function approvedAlbum(mt:ConceptMeeting){
  if(!mt.board||!mt.chosen)return;
  const {originals,drafts}=mt.board;
  const a=!mt.board.rejected&&mt.how==='push'&&mt.chosen===mt.pushed?drafts[mt.chosen]:undefined;
  return a??originals[mt.chosen];
}

const pairings:Record<string,string[]>={
  bright_summer:['댄스 팝','팝록','UK 개러지','하우스'],
  band_fresh:['팝록','발라드','하우스','R&B'],
  strong_perf:['힙합','드럼 앤 베이스','하우스','댄스 팝'],
  dreamy_retro:['신스팝','UK 개러지','R&B','발라드'],
  dark_story:['얼터너티브','R&B','신스팝','힙합']
};
export const matches=(a:Album)=>pairings[look(a).family]!.includes(a.sound);
