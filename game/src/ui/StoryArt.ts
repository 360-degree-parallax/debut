import type { GameState } from '../core/model';

// Static illustrations never select a different sender or infer an event from the caption.
export const storyPath=(key:string)=>'art/story/'+key+'.webp';
/** 관계 장면 원화(public/art/bond, 관계 장면 B01~B18) */
export const bondPath=(key:string)=>'art/bond/'+key+'.webp';
const members=['T01','T02','T03','T20'];
export const linkHeader=(id:string,photo:string,arc?:boolean)=>
  members.includes(id) && !arc && (!photo || photo.startsWith('plain-')) ? storyPath('header-'+id) : undefined;

const articles=['eval1_done','first_video','rival_debut','concept_reveal'];
export function scoopArt(id:string) {
  const key=/^feed:news:([a-z0-9_]+):d\d+$/.exec(id)?.[1];
  return key && articles.includes(key) ? storyPath(key) : undefined;
}

export const general=new Map([
  ['mo_lyric','가사 노트와 연필'],
  ['pr_combi_photo','벤치에 나란히 놓인 간식 봉투'],['lf_lunch','오늘 점심 도시락'],['lf_room_clean','청소를 마친 현관'],
]);
export const hobbies=new Map([
  ['T01',['영상 편집','필름 카메라']],['T02',['새벽 러닝','요리']],
  ['T03',['사진 찍히기 연습','바다 수영']],['T20',['청소','일기']],
]);
export function storyAttachment(tpl:string|undefined,from:string,hobby?:string) {
  if(!tpl)return;
  const alt=general.get(tpl);
  if(alt)return {src:storyPath(tpl),alt};
  if(tpl==='lf_hobby_photo' && hobby){
    const index=hobbies.get(from)?.indexOf(hobby)??-1;
    if(index>=0)return {src:storyPath(from+'-'+index),alt:hobby};
  }
}

export const firstTeam=(ids:string[])=>ids.length===4 && members.every(id=>ids.includes(id));
export function depositArt(id:string,kind:'paid'|'settle'){
  return members.includes(id)?storyPath(kind+'-'+id):undefined;
}
export const dormLight=(minute:number)=>storyPath(minute<360||minute>=1200?'dorm-night':minute>=1020?'dorm-pm':'dorm-am');

// Match the rendered line, since choices can remove earlier lines from a scene.
const cuts=new Map([
  ['d1.call-b|진태건이 옆으로 비켜서자 그 뒤에 서 있던 세 사람이 한눈에 들어왔다.', 'w1-01'],
  ['d7.report|내 것을 같이 봤다.', 'ceo-report'],
  // 3주 여준서의 커버 영상 · 8주 사무실에 온 태건(DEC-366)
  ...['잘생겼다.','……와.','진짜 잘생겼네.','초인종이 울리고 여준서가 문을 열었다. 다행히도 노래를 부르고 있었다.','노래.']
    .map(line=>['w03.side-cover|'+line,'w03-cover'] as [string,string]),
  ...['매니저님도 그거 보세요?','언제 왔는지 진태건이 내 뒤에 서 있었다. 나는 얼른 댓글창을 닫았다.','어. 얘네 데뷔했더라.','네.','잘하네.','그쵸.']
    .map(line=>['w08.side-stage|'+line,'w08-stage'] as [string,string]),
]);
// Keep the previous script key for saved scenes without indexing a second cut.
cuts.set('d1.call-b|태건이 옆으로 비켜서자 그 뒤에 서 있던 세 사람이 한눈에 들어왔다.', 'w1-01');
export function dialogueCut(scene:string,text:string){
  if(scene==='w08'&&text==='내 통장에 들어왔다.')return 'w08';
  if(scene==='w10'&&text.startsWith('대표가 견적서에서 개인 사진 네 장'))return 'w10';
  return cuts.get((scene==='b.mirror'?'d1.rehearsal':scene)+'|'+text);
}

export function birthdayPhoto(s:GameState,msg?:GameState['inbox'][number]){
  if(msg?.channel!=='group'||!msg.id.endsWith('#reply')||!members.includes(msg.from))return;
  const inc=s.incidents.find(i=>i.uid+'#reply'===msg.id);
  if(inc?.id==='birthday'&&inc.status==='done'&&inc.chosen==='party'&&inc.members[0]===msg.from)
    return {src:storyPath('bday-'+msg.from),alt:'깜짝 생일 파티'};
}

export function evaluationCut(ids:string[],debut:boolean,pass:boolean,clearPass:boolean){
  if(!firstTeam(ids))return;
  if(debut)return pass?undefined:'delay';
  return pass?(clearPass?'monthly-great':'monthly-close-pass'):'monthly-retry';
}
// DAY 3 재촬영, 첫 합동 연습 사진첩, HOME에서 공유하는 승인 원화.
export const PRACTICE_GROUP_VN_ART=storyPath('w1-10-vn');
export const lineupArt=(ids:string[],key:'w1-10'|'w1-11'|'debut')=>
  firstTeam(ids)?(key==='w1-10'?PRACTICE_GROUP_VN_ART:storyPath(key)):undefined;

const jobs=new Map([['co_report','prop-notes'],['field_escort','prop-card'],['song_rehearsal','prop-cue']]);
export function taskStill(task?:string){
  const key=task && jobs.get(task);
  return key?storyPath(key):undefined;
}
