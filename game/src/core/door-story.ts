import type {GameState, Incident, TaskOrder} from './model';
import type {IncidentDef} from './incidents';
import type {Take} from './free-eight';

export const DOOR_PAIR='T01|T03';
export type Cut='mirror'|'lock'|'again'|'bag'|'trim'|'edit'|'private';
export interface Door {
  cut?:Cut;
  keepAt?:number;
  talked?:boolean;
  promise?:number;
  post?:string;
  shared?:boolean;
}
export const name='그거 몇 화예요?';
const choices:Record<string,string[][]>={
 door_shoot:[['lock','잠그고 다시 찍어 보자.'],['again','다시 찍자. 이번엔 유리문에 비치게.'],['bag','이번에는 문 열고 들어가 봐.'],['trim','부르는 부분은 빼자.'],['edit','둘이 편집해 줄래?'],['private','우리끼리만 보자.']],
 door_mirror:[['mirror','거울에 비친 쪽을 쓴다.'],['private','우리끼리만 보자.']],
 door_message:[['look','한번 찾아볼게'],['mind','너 그거 신경 쓰여?'],['fast','내가 보기엔 승재가 너무 빨리 뛰어왔어']],
 door_private:[['send','그날 찍은 원본을 보내 준다.']],
};
export function doorDef(id:string):IncidentDef|undefined {
 if(!id.startsWith('door_'))return;
 const list=choices[id];
 if(!list)return;
 return {id,title:name,channel:'system',side:'현장',blocking:true,cooldown:56,deadline:120,text:name,
   options:list.map(([id,label])=>({id:id!,label:label!,reply:null})),
   default:{fixed:id==='door_message'?'mind':id==='door_private'?'send':'private'}};
}
const now=(s:GameState)=>s.day*1440+s.minute;
export function doorCue(s:GameState,o:TaskOrder){
 const active=s.chat?.delivery?.active;
 const waiting=active?.startsWith('link:')?s.chat?.threads.some(t=>'link:'+t.id===active&&t.status==='wait'):active;
 if(waiting||s.chat?.call?.status==='live'||s.chat?.call?.status==='ring'||s.pendingScene||s.incidents.some(i=>i.status==='open'))return;
 const proposal=s.incidents.find(i=>i.story?.door&&i.story.prepared&&i.status==='done');
 if(!proposal)return;
 const d=proposal.story!.door!;
 if(!d.cut&&o.duoSync?.video&&[o.members[0],o.duoSync.with].sort().join('|')===DOOR_PAIR)
   return proposal.chosen==='plan'?'door_shoot':'door_mirror';
 if(d.talked||s.incidents.some(i=>i.day===s.day&&i.id.startsWith('door_')))return;
 if(d.keepAt!==undefined&&s.day>Math.floor(d.keepAt/1440)&&now(s)-d.keepAt<=7*1440)return 'door_private';
 const t=s.filmBook?.takes.find(x=>x.proposal===proposal.uid&&x.source);
 if(t?.at!==undefined&&now(s)>=t.at+47&&now(s)-t.at<=2880&&s.feed?.posts.some(p=>p.id===t.source)&&['lock','again','mirror'].includes(d.cut??''))return 'door_message';
}
export function doorState(s:GameState){
 return s.incidents.find(i=>i.story?.door&&i.status==='done'&&i.story.prepared)?.story?.door;
}
export function resolveDoor(s:GameState,i:Incident,answer:string){
 const d=doorState(s);
 if(!d)return;
 if(i.id==='door_message'||i.id==='door_private'){
   d.talked=true;
   if(answer==='look')d.promise=now(s);
 }else{
   d.cut=answer as Cut;
   if(answer==='private')d.keepAt=now(s);
 }
}
export function doorShare(s:GameState,id:string){
 const d=doorState(s);
 if(!d||d.post!==id||d.shared||d.promise===undefined||now(s)>d.promise+2880||s.day>=56)return;
 return d;
}
export const caption:Record<Cut,string>={
 lock:'연습실 문 좀 열어 주세요\n표승재 남도하 · 00:31\n00:12 남도하가 열쇠를 돌린다.\n00:17 표승재가 뛰어와 문고리를 잡아당긴다.',
 again:'연습실 문 좀 열어 주세요\n표승재 남도하 · 00:31\n00:12 유리문 저편으로 운동화 한 켤레가 보인다. 남도하가 열쇠를 돌린다.\n00:17 표승재가 뛰어온다.',
 mirror:'연습실 문 좀 열어 주세요\n00:08 남도하가 거울을 본다.\n00:11 거울에 표승재가 뛰어오는 게 비친다.\n00:13 딸깍.',
 bag:'분실물 · 00:24\n표승재가 가방을 들고 나온다.\n남도하 “야. 그거 내 건데.”\n표승재 “아닌데.”',
 trim:'잠그고 가라고 했는데 · 00:13\n표승재가 문을 당긴다. 문이 열린다.\n[화면 전환] 남도하 “진짜 잠가요?”',
 edit:'표승재·남도하 편집본 · 00:19\n열린 문 앞에 멈춘 표승재.\n[무음 자막] 남도하.\n복도 끝에서 운동화 끌리는 소리가 난다.',
 private:'비공개 원본',
};
export function doorFans(t:Take){
 switch(t.door){
 case 'bag':return ['그 가방 누구 건데요 결국','승재 가방 안에까지 확인하는 거 너무웃겨'];
 case 'trim':case 'edit':return ['도하 오기 전에 운동화 소리부터 들림','열렸을때 승재 표정 봐'];
 case 'mirror':return ['거울 맨끝에 뛰어오는거 승재죠','아 이거 여덟번째레인','얘 뒤에 애 오는거 다보고 문잠그고감','거울 속에 승재만 따로 잘라봄','8화 36분 12초 근데 플랫폼마다 앞에 지난이야기 길이가 달라요'];
 default:return ['문을 열어주셔야죠','아미친이거여덟번째레인아니야???????','얘 뒤에 애 오는거 다보고 문잠그고감','승재뛰어오는거 왜케좋지 00:17~00:21','8화 36분 12초 근데 플랫폼마다 앞에 지난이야기 길이가 달라요'];
 }
}

export const intro=[
 '승 매니저님 혹시 여덟번째레인 보셨어요?\n나 보다 말았는데 왜?\n승 몇 화까지요?\n나 글쎄 도하 나오는 데까지는 봤어\n승 도하 1화부터 나와요\n나 그럼 1화까지인가 보다',
 '승 혹시 뒤에 수영장 문 잠그고 가는 거 기억 안 나세요?\n나 누가?\n승 도하요\n승 아 잠시만요\n승 [동영상 00:42] 여기요 28초부터 보시면 돼요',
 '언젠가 자기들끼리 그 드라마 얘기를 하는데 나만 알아듣는 게 하나도 없었다.\n그날 저녁에 바로 틀어 놨는데 눈을 떴을 때는 웬 아저씨가 병원 복도에서 오열하고 있었다. 남도하는 어디 가고.\n28초부터 틀었다. 남도하가 수영장 문을 잠그고 있었다.',
 '나 봤어\n승 저거 저희가 한번 찍어 보면 어떨까요\n나 수영장에서?\n승 아뇨 연습실에서요\n승 저희 문도 저렇게 잠그는 거라',
 '나 도하랑 얘기해 봤어?\n승 도하가 하자고 한 건데요?\n승 제가 찍어 주기로 했어요\n승 근데 저도 나오래요\n나 너도 나오면 좋지 않아?\n승 그러면 누가 찍어요?',
];
export const rewind=[
 '나 도하가 너한테 뭐 해 달라는데?\n승 저기 뒤에 오는 애요\n나 뒤에 누가 와?\n승 ㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋ\n승 매니저님 끝까지 안 보셨죠',
 '28초부터 보라고 해서 28초부터 봤고, 남도하가 문을 잠그고 가길래 거기서 껐다.\n남도하가 사라지고 한참 있다 웬 남자애가 헐레벌떡 뛰어왔다. 문고리를 당겨 보고, 유리창에 얼굴을 갖다 대 보고, 다시 왔던 길로 뛰어갔다.',
 '나 저 남자애?\n승 네\n나 대사가 없네\n승 네 저도 그 얘기 했어요\n승 근데 쟤가 남자 주인공이래요',
];
export const firstTake=`남도하가 연습실 문에 붙은 종이를 뗐다.
사용 후 냉난방기 전원을 반드시 꺼 주시기 바랍니다.
친절하게 그 밑에 영어로도 적혀 있었다.
나 그거 떼도 돼?
도 다 하고 다시 붙여 놓을게요.
승 야, 잠깐만. 떼기 전에 어디 붙어 있었는지 찍어 놔.
표승재가 남도하한테서 종이를 받아다가 도로 붙이고 사진을 찍었다.
나 너희 이거 얼마나 걸릴 것 같아?
도 저 그때 한 번에 했는데.
승 그때도 네가 찍었어?
도 아뇨.
승 그럼 그때 찍으신 분이 잘 찍으신 거잖아.
남도하가 대꾸하려다가 나를 쳐다봤다. 나도 그때 찍으신 분이 상당히 신경 쓰이기 시작했다.
도 그냥 제가 나가면 찍으시면 돼요.
나 응.
도 저 나가기 전부터요.
나 어.
도 지금 누르셨어요?
나 아, 지금부터?
남도하가 다시 들어갔다. 나는 녹화 버튼을 눌렀다.
한 손으로 가방을 고쳐 메고 열쇠를 돌려 문을 잠갔다. 표승재가 보내 준 영상에서 본 것과 똑같았다. 가만 보니 이쪽이 머리가 더 짧았다.
남도하가 복도 끝을 돌아 사라졌다. 그리고 좀 있다가 표승재가 뛰어왔다.
문고리를 잡아당겼다.
문이 열렸다.
표승재가 열린 문을 잡고 복도 끝을 돌아봤다.
승 남도하.
멀리서 운동화 끌리는 소리가 났다.
도 왜요?
승 너 문 안 잠갔어?
도 진짜 잠가요?`;
export const lockTake=`이번에는 남도하가 문을 잠그고 두어 번 잡아당겨 보기까지 했다.
도 어때요?
나 잘 나온 것 같은데?
남도하가 내 휴대폰을 받아 처음부터 돌려 봤다. 한 번 더 봤다. 이번에는 화면을 키워서 봤다.
도 매니저님, 저 여기 좀 봐 주세요. 문 잠그고 나서.
남도하가 유리문에다 손가락을 댔다.
도 저 그때는 여기로 뒤에 오는 애를 봤거든요.
나 아, 그래?
도 네. 보고도 그냥 가는 거예요.
나는 문을 잠그고 가는 남도하를 벌써 대여섯 번은 본 것 같았다. 뒤에 오는 애를 보고도 갔다는 건 처음 알았다.
도 이번에도 보이세요?`;
export const playback=`영상을 본 남도하가 웃었다. 표승재는 처음부터 다시 틀어 달라고 했다.
승 아, 저 이거 싫은데.
나 왜?
문이 열리고 나서 표승재가 복도 끝을 쳐다보는 부분이었다.
승 저 이때 도하 부르는 거 너무…….
옆에서 남도하가 소리를 키웠다.
남도하.
승 아, 틀지 마.
남도하.
도 형 맨날 이렇게 부르시는데요?
승 그러니까.
표승재가 휴대폰을 가져갔다. 맨날 저렇게 부르는 거면 평소에 남도하가 얼마나 대답을 안 하는 건가 하는 생각을 잠깐 했다.`;
export const bagTake=`승 들어가서요?
나 들어가서 뭐 놓고 온 거 찾아.
도 아, 형. 그럼 가방.
남도하가 자기 가방을 벗어 연습실 안에다 던져 놨다.
승 네가 들고 나가야 되잖아.
도 그러네.
이번에는 내 가방이 들어갔다.
표승재가 뛰어와 가방을 들고 나왔다. 그걸로 끝인 줄 알았더니 복도에서 마주친 남도하가 돌아서서 표승재를 불렀다.
도 야. 그거 내 건데.
표승재가 가방을 내려다봤다.
승 아닌데.
나는 이제 녹화를 꺼도 되는지 몰라 계속 들고 있었다.`;
export const messages=[
 '도 매니저님 저거 보셨어요?\n도 [PULSE 답글] 얘 뒤에 애 오는거 다보고 문잠그고감\n나 응 아까 봤어\n도 저분은 아시네요',
 '나 그러게 난 네가 얘기해 줘서 알았는데\n도 근데 저분은 원래 드라마 보셨대요\n도 밑에 보니까\n도 드라마 안 보신 분 중에는요?\n나 뭐가?\n도 저거 보인다는 분 또 계셨어요?',
];
export const endings:Record<string,string>={
 plan:'승 진짜요?\n승 그럼 혹시 오늘 몇 시까지 계세요?\n나 몇 시에 찍으려고?\n승 매니저님 퇴근하시고요\n나 승재야 내가 찍어 주려면 퇴근을 못 하지\n승 아 맞다\n승 그럼 저희가 맞출게요',
 pass_up:'승 그럼 문 열릴 때 제 얼굴이 안 나와요\n승 [사진 2장] 첫 번째가 제가 찍을 때고 두 번째가 삼각대예요\n나 두 번째 사진에 너 보이는데?\n승 어디요?\n나 거울\n승 아 그러네\n승 이걸로 한번 해볼게요',
 later:'승 그럼 저희끼리 한번 해 보고 다시 연락드릴게요',
 look:'나는 다시 게시물을 열었다. 아까 읽은 답글을 두 번씩 읽고 있었다.\n일단 표승재가 뛰어오는 부분이 상당히 인기가 많다는 건 알 수 있었다.\n나 아직은 못 찾았어 나오면 보내 줄게\n도 아뇨 굳이 찾으실 필요는 없어요\n도 저 지금 보고 있어서',
 mind:'도 네?\n도 아뇨 그냥\n도 그때 감독님도 잘 안 보인다고 하셨거든요\n도 저는 된 줄 알았는데',
 fast:'도 그래요?\n도 저도 그렇게 생각했어요\n도 근데 형한테 아까 세 번이나 다시 와 달라고 해서\n도 마지막엔 그냥 했어요',
 send:'나 응 왜?\n승 문 열리는 거요 그거 저도 하나만 보내 주세요\n나 너 그거 싫다며\n승 올리는 게 싫다고요\n나 [동영상 00:19 전송]\n승 감사합니다\n승 아 근데 이거 말고\n승 제가 도하 부르는 데까지 있는 거요',
};
