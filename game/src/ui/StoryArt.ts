import { light } from './backgrounds';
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
export const dormLight=(minute:number)=>light('BG10',minute);

// Match the rendered line, since choices can remove earlier lines from a scene.
const cuts=new Map([
  ['d1.call-b|진태건이 옆으로 비켜서자 그 뒤에 서 있던 세 사람이 한눈에 들어왔다.', 'w1-01'],
  // 첫 대면 얼굴: 문을 연 태건 · 이름을 말하는 준희(DEC-392) · 승재와 도하(DEC-389)
  ...['안녕하세요.','와.','쑥스러운 듯 뒷머리를 긁적인 남자가 내 쪽으로 한 손을 내밀었다.','진태건입니다. 잘 부탁드립니다.']
    .map(line=>['d1.call|'+line,'w1-00-taegon'] as [string,string]),
  ...['준희야. 이름.','아! 안준희입니다!']
    .map(line=>['d1.meet|'+line,'w1-00-junhee'] as [string,string]),
  ...['아, 네. 죄송합니다. 표승재입니다.','취소.']
    .map(line=>['d1.meet|'+line,'w1-00-seungjae'] as [string,string]),
  ...['저는 남도하입니다. 잘 부탁드립니다.','아, 네. 도하 씨.']
    .map(line=>['d1.meet|'+line,'w1-00-doha'] as [string,string]),
  ['d7.report|내 것을 같이 봤다.', 'ceo-report'],
  // 3주 여준서의 커버 영상 · 8주 사무실에 온 태건(DEC-366)
  ...['잘생겼다.','……와.','진짜 잘생겼네.','초인종이 울리고 여준서가 문을 열었다. 다행히도 노래를 부르고 있었다.','노래.']
    .map(line=>['w03.side-cover|'+line,'w03-cover'] as [string,string]),
  // 8주 다시 돌려 본 NHF의 데뷔 무대(DEC-423)
  ...['그런데 어쩌지. 너무 잘했다.','나는 일요일에 올라온 NHF의 데뷔 무대를 처음부터 다시 봤다.','두 번째 봐도 잘했다.']
    .map(line=>['w08.side-stage|'+line,'w08-nhf'] as [string,string]),
  ...['매니저님도 그거 보세요?','언제 왔는지 진태건이 내 뒤에 서 있었다. 나는 얼른 댓글창을 닫았다.','어. 얘네 데뷔했더라.','네.','잘하네.','그쵸.']
    .map(line=>['w08.side-stage|'+line,'w08-stage'] as [string,string]),
  // 1화 연습실: 의자 뒤에서 보는 준희 · 자리를 짚는 태건 · 앞으로 나온 도하 · 어땠냐고 묻는 태건(DEC-374)
  ...['와.','…….','여기 진짜 잘 보이네.','그치?']
    .map(line=>['d1.rehearsal|'+line,'w1-02-junhee-chair'] as [string,string]),
  ...['진태건이 거울을 한번 보더니 나머지 애들을 불러 세웠다. 그러고는 제자리에서 옆으로 반 발짝 움직여 봤다.','야, 우리 그냥 다 이쪽으로 좀 옮기자.','얼마나?','그 정도. 승재야, 너도.']
    .map(line=>['d1.rehearsal|'+line,'w1-03-taegon-mark'] as [string,string]),
  ...['안준희가 뒤로 빠지고 남도하가 앞으로 나왔다. 조금 전까지는 그저 머리카락이 눈을 찔러 답답하겠다 싶었던 표승재의 앞머리마저도 고개를 젖히는 순간에는 다 계산된 것처럼 보였다.']
    .map(line=>['d1.night|'+line,'w1-04-doha-center'] as [string,string]),
  ...['매니저님, 저희 어땠어요?','응?','처음 보셨잖아요. 저희 같이 하는 거.','땀에 젖은 앞머리를 걷어 올리며 진태건이 물었다. 그 뒤로 물을 마시던 남도하도, 바닥에 주저앉아 있던 안준희도 이쪽을 보고 있었다.']
    .map(line=>['d1.night|'+line,'w1-06a-taegon-question'] as [string,string]),
  // 1화 밤 거울 앞에서 앞머리를 만지는 승재 · 4주 휴대폰을 내미는 도하(DEC-386)
  ...['거울 앞에서 제 머리나 만지고 있던 표승재까지도.','나 같으면 돈 내고 보러 갈 것 같은데.','잠깐 조용해졌다.']
    .map(line=>['d1.night|'+line,'w1-06b-seungjae-glance'] as [string,string]),
  ...['여기서요.','남도하가 휴대폰을 내밀었다.']
    .map(line=>['w4.intro|'+line,'w04-doha-phone'] as [string,string]),
  // 2주 영상을 돌려 보는 승재(DEC-388) · 5주 사진에서 빼 달라는 대표 · 8주 휴대폰 녹음을 듣는 승재(DEC-387)
  ...['화면 속 표승재가 웃었다.','거울 속의 나도 따라서 웃었다.']
    .map(line=>['w02.monitor|'+line,'w02-seungjae-monitor'] as [string,string]),
  ...['있지?','네.','그거 말고 한 장 더 있을 거야. 배 안 긁는 거.']
    .map(line=>['d5.office|'+line,'w05-ceo-photo'] as [string,string]),
  ...['형, 녹음됐어요?','어. 조용히 좀 해 봐.']
    .map(line=>['w08.side-bell|'+line,'w08-seungjae-record'] as [string,string]),
  // 5주 늦게 가도 되냐는 준희 · 6주 휴대폰을 보던 도하 · 7주 문 안쪽의 준희 · 8주 문틈의 준희(DEC-375)
  ...['매니저님, 저 오늘 좀 늦게 가도 돼요?','얼마나?','한 사람만큼이요.']
    .map(line=>['w05.side-train|'+line,'w05-junhee-late'] as [string,string]),
  ...['내가 휴대폰을 뒤집어 놓자 남도하가 고개를 들었다. 아까부터 저걸 보고 있었구나.','왜? 뭐 더 보낼 거 있어?']
    .map(line=>['d6.ask|'+line,'w06-doha-ask'] as [string,string]),
  ...['어제 아침에도 안준희가 저렇게 문 안쪽에서 손을 흔들었다. 그때는 내가 밖에 있었다.','대관한 연습실에 애들 넷을 먼저 들여보내고 주차를 하고 왔더니, 실장님이 내 앞에서 출입문을 잠갔다.']
    .map(line=>['d7.exit|'+line,'w07-junhee-door'] as [string,string]),
  ...['문이 열리고 안준희가 얼굴을 내밀었다.','매니저님, 바쁘세요?']
    .map(line=>['w08|'+line,'w08-junhee-peek'] as [string,string]),
  // 데뷔 뒤 사건: 안전띠를 매는 도하 · 구멍 난 무릎을 내미는 준희 · 헤드폰을 쓴 승재 · 이어폰을 내미는 승재(DEC-479)
  ...['표승재가 먼저 내리고 남도하가 앞자리로 넘어왔다.','“매니저님, 그때 형이 뭐라고 했어요?”','“뭘. 삼월?”','“네. 아, 얘기 안 했구나.”','남도하가 안전띠를 매다 말고 혼자 웃었다.','“제가 형 생일 선물로 향수 사 준 거 있잖아요. 그거 제가 다 썼어요.”']
    .map(line=>['e.sixPhotob|'+line,'six-photo-b'] as [string,string]),
  ...['“매니저님 저 이거 또 사도 돼요?”','안준희가 제 무릎을 쑥 내밀었다. 바닥에 쓸려서 허옇게 뜬 데를 손가락으로 조금 당기니 구멍이 뻥 뚫렸다.','“어? 아, 이거 아까는 이만하지 않았는데.”']
    .map(line=>['e.sixPractice|'+line,'six-practice'] as [string,string]),
  ...['표승재가 녹음실에 들어간 지 두 시간이 지났다.','“승재야. 너 뭐 녹음해?”','“아, 도하 거요.”','“도하 거를 네가 왜 해?”','“가이드요.”','“그럼 너 이번에 파트 좀 많겠다.”','표승재가 헤드폰을 벗으면서 웃었다.','“저 이번에 별로 없어요.”',
    '녹음 일정은 분명 다음 주부터였는데 벌써 세 번째였다. 어제는 저녁도 못 먹고 들어가더니 오늘도 비슷하게 생겼다.','프로듀서가 표승재 목소리를 꽤 좋아했다. 시키는 대로 곧잘 부르는 데다 수정해 달라고 하면 군말 없이 몇 번이고 다시 불러 줬다.','이번 앨범에 들어가는 다섯 곡 중 네 곡을 표승재가 먼저 불렀다고 했다.']
    .map(line=>['e.sixGuide|'+line,'six-guide'] as [string,string]),
  ...['며칠 뒤 외부 보컬이 부른 가이드를 듣던 표승재가 이어폰 한쪽을 빼서 내 귀에 꽂아 줬다.','“매니저님이 듣기에도 이게 더 나아요? 저 어제 똑같은 데 불러 봤거든요.”']
    .map(line=>['e.sixGuidea|'+line,'six-guide-a'] as [string,string]),
  // 제 사진을 넘겨 보는 승재 · 선곡 회의의 두 사람 · 종이를 챙기는 승재 · 버스 앱을 보는 준희(DEC-490)
  ...['표승재가 내 옆에 쪼그리고 앉았다. 머리에 약을 발라 놔서 고개를 숙이면 안 된다는데 자꾸 내 전화기를 내려다보려고 해서 아예 손에 쥐여 줬다.','“어디서 찍은 건데?”','“차 찌그러진 날이요.”','주차장 천장에서 형광등이 떨어진 날이었다. 관리실에 보낼 사진 찍는 데 남도하가 떨어진 형광등이 자기보다 길다며 옆에 나란히 드러누웠다. 표승재가 걔를 일으키겠다고 한쪽 팔을 잡아당기다 같이 넘어진 것까지 내가 연사로 스물세 장을 찍었다.','“아…… 이거 그때였구나.”','“너 그때 패딩 입었잖아.”','“아, 그러네.”','표승재가 내 전화기를 돌려줬다. 사진은 한 장도 안 가져갔다.']
    .map(line=>['e.sixPhoto|'+line,'six-photo'] as [string,string]),
  ...['진태건이 노트북을 내 쪽으로 밀었다. 파일이 두 개였다. 날짜가 어젯밤인 것과 오늘 새벽인 것.','“어느 거?”','“어제 거요.”','“새벽 건?”','“그건 승재가 저 자고 나서 또 고친 거예요.”','건너편에서 표승재가 몸을 반쯤 일으켰다.','“매니저님, 거기 딱 팔 초만 달라요. 앞에만이라도 좀.”']
    .map(line=>['e.sixSongb|'+line,'six-song-b'] as [string,string]),
  ...['그날 표승재가 내게 자료를 버릴 거냐고 물었다. 달라기에 줬다. 차에 타자마자 뒷장부터 뒤적거리더니 한 장만 반으로 접어 주머니에 넣었다.']
    .map(line=>['e.sixSong|'+line,'six-song-c'] as [string,string]),
  ...['안준희가 버스 앱을 켜더니 한 달에 몇 번이나 집에 갈 수 있냐고 물었다.']
    .map(line=>['e.sixPay2|'+line,'six-pay-2'] as [string,string]),
  // 어제 라이브: 평소처럼 하라고 한 날의 녹화
  ...['“혹시 태건 씨 오늘 목이 안 좋아요?”','작가가 내 옆에 와서 물었다. 모니터 안에서 진태건은 표승재가 하는 말에 고개를 끄덕이고 있었다. 무릎에 얹어 놓은 마이크가 아까부터 그대로였다.','쉬는 시간에 물을 갖다 주면서 목은 괜찮냐고 물었다.']
    .map(line=>['tae.leave|'+line,'tae-live'] as [string,string]),
]);
/** 짧은 사건은 처음부터 끝까지 한 그림(DEC-479) */
const whole:Readonly<Record<string,string>>={
  'e.sixPhotoa':'six-photo-a','e.sixGuideb':'six-guide-b','e.sixGuidec':'six-guide-c',
  'e.sixPracticeb':'six-practice-b','e.sixPhotoc':'six-photo-c','e.sixFan':'six-fan',
  'e.sixPay0b':'six-pay-0','e.sixPay1b':'six-pay-1','e.sixPay3b':'six-pay-3','e.sixPay5b':'six-pay-5',
};
// Keep the previous script key for saved scenes without indexing a second cut.
cuts.set('d1.call-b|태건이 옆으로 비켜서자 그 뒤에 서 있던 세 사람이 한눈에 들어왔다.', 'w1-01');
/** 이벤트 관리자로 고친 줄은 고치기 전 글로 원화를 찾는다 */
export const lineCut=(scene:string,l:{text:string;was?:string})=>dialogueCut(scene,l.was??l.text);
export function dialogueCut(scene:string,text:string){
  if(scene==='w8.pay'&&text==='내 통장에 들어왔다.')return 'w08';
  if(scene==='w10'&&text.startsWith('대표가 견적서에서 개인 사진 네 장'))return 'w10';
  if(Object.prototype.hasOwnProperty.call(whole,scene))return whole[scene];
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
