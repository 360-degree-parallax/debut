import {notBefore} from './chat-model';
import {busyForExtras,hasDailyContact,talkDay} from './daily-rhythm';
import type {GameState} from './model';
import type {ChatState,ChatThread,ChatLine} from './chat-model';
import type {Tpl} from './chat';
import {movedAt,open,when} from './story-mark';
import {condOk,type Sent} from './moved-due';

// A scene starts with a completed job, never a stat band or an empty message quota.
// Each route specifies the actual audience of its last line. Private text stays private.
const cast={태:'T02',승:'T01',도:'T03',준:'T20'} as const;
type Key=keyof typeof cast;
type Route=[string,string,Key,string];
type Scene=[string,string,string,Key?,string?,Route?,Route?];
const group='practice_group train_team4 train_joint';
const camera='field_shoot train_variety act_live';
const song='practice_group train_team4 train_joint';
const dorm='rest_dorm rest_out care_dinner rel_meal';
export const stories:Scene[]=[
 ['cough',group,'준오늘 연습 영상 회사에 보내야 되는데|준승재 형 기침 소리 진짜 크게 들어갔어요|승야|도ㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋ|준마지막에 찍은 걸로 보낼게요|승그거 너 음 이탈했잖아|준형 기침한 걸로 보낼게요ㅠㅠ','준','매니저님 저 오늘 연습 영상에서 음 이탈한 거 그렇게 티 났어요?|아무도 얘기 안 하길래 몰랐는데',
 ['들렸어. 근데 바로 다음 음은 잡았잖아.','저 그다음부터 숨도 안 쉬었어요 진짜','준','형 회사에는 기침 들어간 영상 보냈어요. 저 음 나간 데는 같이 좀 봐 주세요'],
 ['난 승재 기침에 놀라서 네 목소리 다시 들었어.','ㅋㅋㅋㅋㅋ저만 놀란 거 아니죠','승','준희야 영상 다시 찍자. 나 방금 약 먹었어']],
 ['mirror',group,'태연습실 거울에 붙인 자리 표시 떼지 마|도형이 떼라고 써 놓으셨는데요|태그 밑에|준내일|도아','태','내일 도하랑 자리 바꿔 볼까 하는데 오늘 뒤에 선 도하 잘 보이셨어요?|도하가 지금 테이프를 반쯤 떼고 기다리네요 ㅎㅎ',
 ['거울 쪽. 도하가 뒤에서 잘 보이더라.','그럼 제가 뒤로 한 칸 갈게요','도','형 저 방금 떼던 거 다시 붙였어요'],
 ['문 쪽. 둘 바꿔서 한 번 더 보자.','그럼 저랑 도하 자리 표시만 바꿀게요','태','도하야 다 떼. 작은 거 하나만 남겨 나 서게']],
 ['laugh',camera,'승오늘 촬영 끝에 웃음소리 들어갔는데 누구야|준저 진짜 입 닫고 있었어요!!|도저도요|태둘 중에 하나겠네','도','웃음소리요? 그거 저예요 ㅎㅎ|승재 형이 카메라 뒤에서 제 춤 따라 하시는 것도 찍혔는데|이거 단톡에 올려도 돼요?',
 ['승재한테 먼저 보여 줘.','아… 그러면 저 지우라고 할 텐데','승','도하야 내가 저렇게까지 해 줬는데 왜 그만큼밖에 안 웃어'],
 ['네가 웃는 데까지만 보여 줘.','그럼 저 혼자 이상한데요. 잠깐만요','도','저 웃기 전에 다들 어디 보나 한번 보세요']],
 ['end',camera,'준오늘 촬영 끝날 때 저 혼자 허리 숙여서 인사했어요?|태너 신발끈 묶는 줄 알았지|승인사치고는 길었어','승','오늘 엔딩 영상에 준희 혼자 인사하는 거 있잖아요|고개 들 때 표정이 진짜 좋은데|인사를 자르면 화면 밑에서 갑자기 애가 솟아요',
 ['앞에 인사부터 살려 봐.','그럼 다 같이 가만히 서 있는 것도 나오는데','준','아 저 인사하는 동안 형들끼리 눈치 보시는 거 다 보여요'],
 ['올라올 때 이름 한번 띄워 볼까?','밑에서 같이요? 잠깐만요','준','저 제 이름을 머리에 이고 나왔는데요']],
 ['keys',group,'준저 연습실 잠그고 열쇠까지 들고 나왔어요|태알아|준어떻게요|태우리가 안에 있어','준','매니저님 저 형들 있는 줄 모르고 연습실 잠갔어요|열쇠 데스크에 갖다주면 되죠?|문 너머로 자꾸 제 이름 부르세요',
 ['문부터 열어 줘.','아 맞다','태','밖에서 안으로 열쇠를 밀어 넣을 생각은 누가 했냐'],
 ['문 열고 열쇠는 어디 둘지 물어봐.','형들이 저보고 열쇠 놓고 안으로 들어오래요','승','열쇠는 받았습니다. 준희도 받았습니다']],
 ['guide',song,'태오늘 합창 녹음 누가 파일 이름에 최종 붙였어|도제가요|태최종이 왜 두 개야|도밑에는 진짜최종이요|승둘 다 지워 봐','도','승재 형이 합창 녹음 보내 달라는데요|최종은 제 목소리가 좋고 진짜최종은 화음이 잘 맞아요|형한텐 뭘로 보낼까요?',
 ['둘 다 보내. 파일 이름에 누구 목소리가 좋은지 써서.','제가 잘한 거라고 써서요?','승','도하야 네가 잘한 거에 나도 나오는데'],
 ['화음 잘 맞은 녹음만 보내자.','네. …제 건 저 혼자 좀 더 들어 볼게요','도','이번에 올린 게 끝이에요. 진짜로요']],
 ['count',group,'승오늘 안무 영상 어디서부터 자를까요|태내가 화면에 들어올 때|승형 손이요 발이요|태그게 달라?','승','태건 형이랑 저랑 안무 맞춘 영상 자르는 중인데요|형 손 나오고 제 발 나오고 형 발 나와요|둘이 박자 맞는지 보려면 어디서부터 남길까요?',
 ['네 발이 화면에 들어올 때부터 보자.','저 먼저 들어간 걸 보셨네요','승','형 제 발 들어올 때부터 잘랐어요. 여기서 같이 보세요'],
 ['태건이 손부터. 네 발도 같이 나와.','아 둘 다요? 그럼 좀 넓게 잡을게요','태','나 손으로 승재한테 들어가라고 하고 있네']],
 ['water',group,'태연습실에 물 세 병 남기고 간 사람|준뚜껑에 제 이름 쓴 건 저요|태세 개 다 네 이름인데|준그럼 제 거 아닌데요','태','연습하다 준희가 자꾸 새 물 따길래 제가 뚜껑에 이름 써 놨거든요|제 글씨인 건 또 알아보네요|남은 세 병 어디 둘까요?',
 ['다음에 준희 자리 앞에 하나만 놔 줘.','이번엔 제가 안 쓸게요','준','이름 없는 거 제가 가져도 돼요?'],
 ['이번엔 네 이름 써 봐.','그럼 저한테 갖다줄걸요','준','태건 형 물 여기 있어요 또 놓고 가셨죠']],
 ['door',dorm,'도숙소에 저희 엄마가 보낸 택배 받으신 분|준저요|도혹시 뜯으신 분|준잠깐만요|승준희야 대답 먼저 해','도','엄마가 숙소로 보낸 간식 상자에 저한테 쓴 편지도 넣으셨대요|준희가 지금 뜯고 있는데|제가 편지 먼저 꺼내도 되겠죠?',
 ['준희한테 봉투만 빼 달라고 해.','아 맞다. 걔 아직 들고 있죠','준','형 편지 겉에 저도 읽으라고 쓰여 있어요'],
 ['어머니한테 누구 앞으로 썼나 물어보자.','저한테 썼냐고 물어봤는데요','도','다들 자기 이름 있는 데만 읽으래요. 저부터요']],
 ['ricebox',dorm,'태숙소 밥솥에 한 공기 남았는데 먹을 사람|준저요|태아까 왜 안 먹었어|준형 안 드셔서요','태','저랑 준희 둘 다 저녁 못 먹었는데 밥이 한 공기 남았어요|저 먹었다고 하면 쟤 바로 먹거든요|근데 저도 좀 배고파서요',
 ['반씩 먹어. 모자라면 나한테 얘기하고.','반이 좀 크네요. 준희가 푸고 있어요','준','형 반이 이쪽이에요 큰 쪽'],
 ['먹을 만큼 각자 푸자.','그럼 제가 먼저 떠야겠네요','태','준희야 네가 내 밥을 먼저 뜨면 어떡해']],
 ['thumb',camera,'준오늘 촬영 때 매니저님이 카메라 옆에서 엄지 드신 거 보셨어요?|도나한테 하신 건데|준아|도준희야?','준','오늘 촬영 때 제가 렌즈 딱 보니까 매니저님이 엄지 드셨잖아요|도하 형 보고 하신 거예요?',
 ['응. 네가 눈 안 피한 거 봤어.','아 저 잠깐만요','준','도하 형 저한테 엄지 드신 거 맞대요'],
 ['도하한테. 넌 그다음에 웃을 때 좋았어.','그때 저 형 보고 웃은 건데요','준','도하 형 다음에도 제 옆에 계셔 주세요']],
 ['crop',camera,'승오늘 단체 사진 맨 왼쪽에 누구 팔이에요|태내 거|승그럼 큰일인데|태왜|승형 오른쪽에도 계세요','승','단체 사진 파노라마로 찍는데 태건 형이 제 뒤로 뛰어가서 두 번 나왔어요|왼쪽엔 손 흔들고 오른쪽엔 웃고 있는데 어느 쪽 남겨요?',
 ['뛰기 전. 다들 그쪽 보잖아.','그쪽이 좀 덜 지치긴 했어요','태','사진에 나 손 흔드는 거 보이냐 저때 이미 뛸 준비 하고 있었어'],
 ['뛰고 난 뒤. 저 표정 살리자.','네. 형한텐 매니저님이 고르셨다고 할게요','태','내가 저렇게까지 웃으면서 갔냐']],
 ['harmony',song,'준오늘 연습 녹음 듣는데 제 파트에 누가 같이 불러요|도그거 나|준형 녹음할 때 옆에 안 계셨잖아요|도집에서 불러서 넣었지','준','도하 형이 제 파트에 화음 넣어 주셨는데요|제 목소리만 따로 들어 보고 싶다고 하면 좀 서운해하실까요?',
 ['화음 뺀 녹음도 도하한테 들려줘.','아 그럼 제가 먼저 보내 볼게요','도','준희야 너 거기에 나 좀 다시 불러도 돼?'],
 ['둘이 한 걸 먼저 들려줘.','그럼 형 들어오시는 데부터요','도','나 이거 녹음한 날보다 지금 내 목소리가 더 잘 들리는데']],
 ['back',group,'도오늘 안무 영상에 맨 뒷줄 저 보여요?|태보여|도형은 거울로 보셨잖아요|승거울 안 봐도 보여','도','오늘 뒷줄에서 안무 할 때 자꾸 앞으로 나오라고 하셨잖아요|영상에 제 발 잘려요?|형들은 얼굴 잘 보인다는 얘기만 해요',
 ['발끝까지 나온 데서 멈춰 봐.','발끝이요? 저 지금 까치발인데','도','형 저 오늘 키 좀 크게 나올 거예요'],
 ['승재가 본 자리부터 다시 보자.','형이 아까부터 제 뒤에 뭐가 있대요','승','도하야 너랑 똑같이 움직이는 거 네 그림자야']],
 ['breath',song,'승오늘 합창 녹음 후렴 전에 숨 크게 쉰 사람|태다 쉬었겠지|승혼자 한 번 더 쉬잖아요','승','합창 녹음에 숨소리 두 번 들어간 거 저네요|지워 봤는데 노래가 너무 갑자기 시작해요|그냥 두면 숨소리만 들리세요?',
 ['숨 남긴 채로 처음부터 들려줘.','저도 처음부터 다시 들을게요','승','후렴 전에 숨소리 두 번 나는 거 저예요. 그냥 끝까지 들어 보세요'],
 ['지운 것도 나한테만 보내 봐.','그건 좀… 이어폰 빼고 들으세요','승','두 개 올렸던 거 하나 내렸어요. 숨 있는 게 나아서']],
 ['sleep',dorm,'준숙소에서 울리는 제 알람 좀 꺼 주세요|태폰 어디 있는데|준제 베개 밑에요|태너 지금 어디야|준옆 베개요','준','태건 형이 낮잠 한 시간만 자고 깨워 달랬는데요|제 알람에 단톡 답만 하시고 또 주무세요|형 전화는 받으실까요?',
 ['내가 형한테 톡할게. 넌 좀 더 자.','아니 저 지금 눈 완전 떴어요','태','둘이 내 옆에서 톡으로 나를 깨우네'],
 ['알람 형한테 갖다 줘 봐.','아 형 이거 보셨어요','태','안 자. 안 자는데 소리가 왜 안 꺼져']],
 ['order',camera,'태촬영 때 자기소개 순서 적어 둔 사람|도저요|태보내 줘|도형이 저한테 보내 주신 거예요','태','오늘 촬영 대본에 제가 제 이름을 빼먹었어요|첫 줄이 준희인데 제가 인사하고 준희 부르는 거였나요?',
 ['네가 먼저. 준희한테 끝인사 맡기자.','아 맞다. 그래서 제가 대본이 한 장 없구나','태','첫 장 나한테 있어. 준희야 네 거 줄게'],
 ['준희 먼저. 넌 옆에서 세 줘.','제 목소리가 먼저 들어가서 헷갈렸네요','준','형 저 혼자 시작한 거 아니죠 형이 셋 해 주셨잖아요']],
 ['tag',camera,'도오늘 찍은 사진에 제 이름이 두 번 달렸어요|승하나는 네 뒤에|도제 뒤에요?|준형 등신대요','도','촬영장 사진에 저랑 제 등신대가 둘 다 태그됐어요|어느 쪽에 이름 남겨요?|뒤에 있는 제가 더 잘 나왔대요',
 ['앞에. 둘이 닮긴 했어.','닮았어요? …잠깐만요 저한테요?','도','뒤에 계신 분은 이름 빼 드렸어요'],
 ['뒤엔 예전 사진이라고 써 줘.','그거 지난주인데… 네','준','도하 형 저도 다음 주에 형처럼 되나요']],
 ['star',group,'준형 연습 영상 목록에 제 이름 옆에 별 뭐예요|승한 번 더 볼 안무|준아 저 어디 틀렸어요?|승아니 나 거기 따라 하려고|준별 어떻게 붙여요'],
 ['window',group,'도연습실 너무 더운데 창문 좀 열어도 돼요?|태열어 놨어|도근데 왜 안 열리지|승너 지금 거울 보고 있어|도형 이거 지워 주세요'],
 ['last',group,'태연습실 마지막으로 나가는 사람 불 좀 꺼 줘|승형이세요|태나 나왔는데|승그럼 안에 누구야|준저 불 끄고 나가도 돼요?'],
 ['file',song,'준형 보내 주신 연습용 음원에 제 목소리만 없는데요|승네가 부를 거니까|준아 반주|태지금까지 누구랑 같이 부른 거야'],
 ['pin',song,'도후렴 연습할 사람 단톡 맨 위에 올린 녹음 들어요|준형이 말씀하셔서 밀렸어요|도그 위에|준한 번 더요|승내가 고정했어 둘 다 그만해'],
 ['timer',camera,'승단체 사진 찍을 때 셋 하고 찍어요 셋에 찍어요?|태찍었어?|승지금 물어보고 있잖아요 형|준근데 형 입 벌리고 있는 게 제일 잘 나왔어요'],
 ['shoes',camera,'준오늘 단체 사진에 저만 공중에 떠 있어요|도너 뛰었잖아|준다 같이 뛰기로 하셨잖아요|태뛰었지|승너 착지할 때'],
 ['bag',camera,'태촬영장에 까만 가방 두고 간 사람|준저요|승저도요|도저도 까만데요|태내 거였어 미안'],
 ['pudding',dorm,'준숙소 냉장고에 푸딩 두 개 사다 놓으신 분|승먹어|준아뇨 형 하나 드시라고요|승내가 너 주려고 사 온 건데|준그러니까요 하나요'],
 ['laundry',dorm,'태숙소 빨래 또 섞였다 흰 티에 이름 써 놔라|준어디에요?|태목 뒤에|도준희야 벗고 써|준알아요'],
 ['menu',dorm,'도저녁 메뉴요? 저는 아무거나요|태그럼 어제 먹은 제육|도제육 말고요|승일단 하나 지웠다|태그럼 그제 먹은 카레'],
 ['quiet',dorm,'준숙소 제 방문 앞에 귤 놓고 가신 분 누구예요?|태너 자길래|준아 형 저 안 잤는데요|태그럼 왜 대답을 안 해|준하나 더 놓고 가실까 봐요'],
];
const prefix='scene:';
export const campaign=(s:GameState)=>!!(s.opening||s.firstWeek08||s.studio);
const role=(k:string)=>cast[k as Key];
const keys=(row:Scene)=>[...new Set([...row[2].split('|').map(x=>role(x[0]!)),...(row[3]?[cast[row[3]]]:[]),...row.slice(5).map(x=>role((x as Route)[2]))])];
const used=(ch:ChatState,k:string)=>ch.used[k]!==undefined;
export function workToday(s:GameState,day=s.day){
 const rows=(s.studio?.receipts??[]).filter(r=>r.day===day).map(r=>({id:r.id,task:r.task,members:r.members,title:r.title}));
 for(const id of s.processed){
   const hit=/^d(\d+):([a-z0-9_]+)\.[^:]*:([^:]*):/i.exec(id);
   if(!hit||Number(hit[1])!==day||rows.some(x=>x.id===id))continue;
   rows.push({id,task:hit[2]!,members:hit[3]?.split('+').filter(Boolean)??[],title:''});
 }
 return rows;
}
const teamTask=(task:string)=>['practice_group','train_team4','rest_dorm','rest_out','care_dinner','field_shoot','rel_meal'].includes(task);
export const partOf=(job:{task:string;members:string[]},who:string)=>job.members.includes(who)||(teamTask(job.task)&&!job.members.length);
function sourceFor(s:GameState,ch:ChatState,row:Scene){
 const people=keys(row);
 if(!people.every(id=>s.members.some(m=>m.id===id)&&ch.closed[id]===undefined))return;
 if(row[3]&&ch.threads.some(t=>t.room===cast[row[3]!]&&t.status==='wait'))return;
 return workToday(s).find(job=>row[1].split(' ').includes(job.task)&&
   !used(ch,'source:'+job.id)&&!s.followups?.list.some(f=>f.sourceEventId===job.id&&(f.dm||f.tier==='must'||f.tier==='option'))&&
   (teamTask(job.task)||job.members.length>=2)&&(!job.members.length||people.every(id=>job.members.includes(id)))&&
   (!row[3]||partOf(job,cast[row[3]])));
}
// 「지난주」를 말하는 글은 팀을 만든 첫 주에는 아직(DEC-237)
const LATER=new Set(['tag']);
export function sceneCandidate(s:GameState,ch:ChatState,privateOnly=false){
 if(!campaign(s)||!talkDay(s)||busyForExtras(s)||hasDailyContact(s)||ch.threads.some(t=>t.tpl.startsWith(prefix)&&t.status==='wait'))return;
 const rows=stories.filter(row=>(!privateOnly||row[3])&&!used(ch,prefix+row[0])&&when(s,'TALK/'+row[0],s.day>=7||!LATER.has(row[0]))&&open(s,'TALK/'+row[0]));
 // Alternate quiet group-only moments with questions.
 const quiet=ch.used['scene:last-question']===ch.used['scene:day']&&used(ch,'scene:day');
 if(quiet&&!privateOnly)rows.sort((a,b)=>Number(!!a[3])-Number(!!b[3]));
 for(const row of rows){
   const src=sourceFor(s,ch,row);
   if(src)return {row,src};
 }
}
function thread(ch:ChatState,room:string,tpl:string,lines:ChatLine[],vars:Record<string,string>,wait=false):ChatThread{
 const at=lines[0]!.at;
 const t:ChatThread={id:tpl+':'+ch.seq++,room,kind:room==='group'?'group':'member',tpl,at,
 members:[...new Set(lines.map(l=>l.from))],lines,turn:wait?0:-1,status:wait?'wait':'read',read:false,chosen:[],vars};
 ch.threads.push(t);
 return t;
}
export function offerScene(s:GameState,ch:ChatState,now:number,privateOnly=false){
 const c=sceneCandidate(s,ch,privateOnly);
 return c?emitScene(s,ch,c.row,c.src,now):[];
}
function emitScene(s:GameState,ch:ChatState,row:Scene,src:ReturnType<typeof workToday>[number],now:number){
 const [id,,groupText,who,question]=row;
 const vars={source:src.id,업무:src.title,scene:id};
 const tpl=prefix+id;
 if(id==='ricebox')now=notBefore(s.day,now,19*60+30); // 「저녁 못 먹었는데」
 ch.used[tpl]=ch.used['source:'+src.id]=ch.used['scene:day']=s.day;
 const out=[thread(ch,'group',tpl,groupText.split('|').map(str=>({at:now,from:role(str[0]!),text:str.slice(1)})),vars)];
 if(who&&question){
   ch.used['scene:last-question']=s.day;
   out.push(thread(ch,cast[who],tpl+':aside',question.split('|').map(text=>({at:now,from:cast[who],text})),{...vars},true));
 }
 return out;
}
export function sceneTpl(t:ChatThread):Tpl|undefined{
 const personal=privateScenes.find(x=>x[0]===t.vars.scene);
 if(personal)return {id:t.tpl,trig:'slot',topic:'practice',open:'',turns:[{replies:[personal[4],personal[5]].map(([label,say],i)=>({id:'r'+i,label,say,tone:'warm'}))}]};
 const row=stories.find(x=>x[0]===t.vars.scene);
 if(!row?.[5]||!row[6])return;
 return {id:t.tpl,trig:'slot',topic:'edit',open:'',turns:[{replies:[row[5],row[6]].map(([label,say],i)=>({id:'r'+i,label,say,tone:'warm'}))}]};
}
export function settleScene(s:GameState,t:ChatThread,at:number){
 if(!t.tpl.startsWith(prefix)||!s.chat)return;
 const row=stories.find(x=>x[0]===t.vars.scene);
 const personal=privateScenes.find(x=>x[0]===t.vars.scene);
 if(personal){
   const next=personal[t.chosen[0]==='r0'?4:5][2];
   (s.chat.sceneNext??=[]).push({room:t.room,day:s.day+1,text:next,source:t.id});
   return;
 }
 const route=t.chosen[0]==='r0'?row?.[5]:row?.[6];
 if(!route)return;
 const [,,who,text]=route;
 const ch=s.chat;
 const latest=ch.threads.filter(x=>x.room==='group').reduce((n,x)=>Math.max(n,x.lines.at(-1)?.at??0),at);
 thread(ch,'group',prefix+t.vars.scene+':result',[{at:latest+1,from:cast[who],text}],{...t.vars,choice:t.chosen[0]!});
}

// A manager can only start a private conversation about a real item on this person's timeline.
export function contact(s:GameState,id:string,kind:string){
 if(!campaign(s)||kind==='call'||kind==='status_ask')return 'direct';
 const day=kind==='yesterday'?s.day-1:s.day;
 const job=workToday(s,day).slice().reverse().find(j=>partOf(j,id));
 if(kind==='hi'&&s.opening?.t4?.flags?.['d5.tired.who']===id&&[4,28].includes(s.day))return 'd5.react-tired';
 if(kind==='yesterday'||kind==='praise'){
   if(!job||kind==='praise'&&(job.task.startsWith('rest')||s.studio?.receipts.some(r=>r.id===job.id&&(r.grade==='fail'||r.grade==='botch'))))return;
   return job.id;
 }
 const w=s.studio;
 if(w&&w.week===Math.floor(s.day/7)){
   for(let d=s.day%7;d<7;d++){
     const jobs=w.day===w.week*7+d?w.jobs:[w.calendar[d],w.afternoons?.[d]];
     const item=jobs.flatMap(j=>j?[j,...(j.alongside??[])]:[]).find(j=>partOf(j,id));
     if(item)return 'plan:'+w.week+':'+d+':'+item.task;
   }
 }
 if(kind==='plan')return;
 const prior=s.chat?.threads.slice().reverse().find(t=>t.room===id&&!t.tpl.startsWith('first-')&&t.at<=s.day*1440+s.minute&&Math.floor(t.at/1440)===s.day);
 return job?.id??prior?.id??s.incidents.find(i=>i.status==='open'&&s.inbox.some(m=>m.incident===i.uid&&m.from===id))?.uid;
}

type Four=[string,string,string,string];
const order=['T01','T02','T03','T20'];
const firstWords:Record<string,Four>={
 hi:['괜찮아요|아까도 물어보시려다가 마셨죠','저요? 잠깐만요 애들 거부터…|아 저요','괜찮다고 하면 또 물어보실 거죠|그러면 조금만 있다가요','좋아요!|저 혹시 뭐 티 났어요?'],
 praise:['어디요?|아니 제가 생각하는 데랑 같은가 해서요','애들한테 보여 줘도 돼요?|제 이름 있는 데만 가리고요','보고 계셨어요?|저 그쪽 안 보려고 되게 애썼는데','저요??|이거 엄마한테 보내도 돼요?'],
 yesterday:['어제 일정 끝나고 적어 둔 메모 봤어요|제가 먼저 물어보려고 별까지 쳐 놨는데','먼저 물어봐 주셔서요|제가 먼저 말씀드리면 또 길어질까 봐','어제요?|집에 가면서 대답은 다 해 놨는데 또 까먹었어요','아 저 어제 집 가서도 해 봤는데요|거기선 또 돼요'],
 plan:['제 거 보고 있어요|이거 애들한테도 똑같이 간 거죠?','제가 애들한테 돌릴게요|아 저한테만 주신 거예요?','미리요?|저 지금 봐도 되는 거죠','네!|잠깐만요 저 지금 다른 요일 보고 있었어요'],
};
const guarded:Record<string,Four>={
 hi:['저는 따로 없어요.','제가 확인하고 말씀드릴게요.','지금은 괜찮아요.','저 이따 말씀드려도 돼요?'],
 praise:['어느 부분 말씀하시는 거예요?','제가 한 건 별로 없는데요.','저한테 보내신 거 맞죠?','아 네… 저도 다시 볼게요.'],
 yesterday:['어제 얘기는 여기까지 할게요.','그건 제가 알아볼게요.','어제요? 기억은 나요.','저 지금 옆에 형들 있어서요.'],
 plan:['제 이름 있는 데만 봤어요.','시간 확인했어요.','제 것만 보면 되는 거죠?','네 저 날짜 적어 뒀어요.'],
};
const tired:Record<string,Four>={
 hi:['한쪽 눈만 뜨고 있어요','지금부터 저도 좀 누우려고요','저 답 좀 늦어도 돼요?','아 저 방금 폰 얼굴에 떨어뜨렸어요'],
 praise:['거기 몇 번 했는지는 안 보이죠','아… 저 지금 이거 보니까 좀 낫네요','저 이거 내일 한 번만 더 읽을게요','이거 지우지 마세요|저 자고 일어나서 또 보게요'],
 yesterday:['어제 일정 얘기 조금만 있다가 해도 돼요?','저 어제 집에 어떻게 왔는지도 잘…','어제 일이었어요 그게?','저 어제 얘기하다 잠든 거 아니죠?'],
 plan:['알람부터 맞췄어요','제가 아침에 다시 보고 애들 깨울게요','내일 아침의 저한테도 보내 놨어요','잠시만요 저 날짜 잘 봤나 한 번만 더요'],
};
export function firstWordsFor(s:GameState,id:string,kind:string,mood:'good'|'flat'|'cool'){
 const i=order.indexOf(id);
 if(!campaign(s)||i<0)return;
 return (mood==='cool'?guarded:mood==='flat'?tired:firstWords)[kind]?.[i];
}
const after:Record<string,Four>={
 practice_good:['오늘 연습 끝나고 어려웠던 박자 다시 맞춰 봤어요|두 번 연속 됐어요', '오늘 연습 때 애들 안 보고 혼자 박자 맞췄어요|제가 먼저 말하려다 말았는데', '오늘 연습 잘했다고 한 번만 더 해 보라셨으면 큰일 날 뻔했어요|제가 어떻게 했죠?', '오늘 연습 때 칭찬받은 부분 형들 앞에서 또 했어요|이번엔 형들이 먼저 박수 쳐 줬어요'],
 practice_fail:['오늘 연습에서 놓친 박자요|처음엔 맞았거든요 그 부분 찾고 있어요', '오늘 연습 때 자꾸 같은 데서 틀려서 저만 남았어요|애들은 제가 먼저 보냈고요', '오늘 연습 망치고 딱 한 번만 더 하자고 몇 번이나 했어요 저?', '연습하다 틀렸는데 제가 웃어 버렸잖아요|웃긴 게 아닌데 자꾸 웃음이 나와서요'],
 joint_good:['오늘 둘이 박자 맞춘 영상 봤어요|저 옆에 한 번도 안 봐요', '오늘 둘이 연습할 때 제가 맞춰 준 줄 아시는데|오늘은 제가 따라갔어요', '오늘 둘이 박자 딱 맞았다고 하셨잖아요|저 늦었는데 옆에서 기다려 줬어요', '오늘 둘이 호흡 좋았다고요?|저희 서로 자기가 틀린 줄 알고 미안하다고 하고 있었어요'],
 joint_friction:['오늘 둘이 연습한 영상 한번 봐 주세요|따로 하면 박자 맞거든요', '오늘 같이 연습하다 제가 먼저 들어가 놓고 왜 늦냐고 했나 봐요', '같이 연습할 때 자기한테 맞추라길래 맞췄는데|그게 어제만 그러라는 거였나', '오늘 둘이 연습할 때 먼저 하라고 들었거든요|먼저 집에 가란 말이었나 봐요'],
 public_good:['오늘 {일정} 영상에 댓글 달리는 거 보셨어요?|맨 끝에 제 얘기도 있어요', '오늘 {일정} 반응 좋다는 글 애들한테 보내도 돼요?|저도 좀 자랑하게요', '오늘 {일정}에서 저 보고 다들 웃으시던데|저는 거기서 왜 웃으시는지 아직도 모르겠어요', '매니저님 오늘 {일정} 끝나고 저 칭찬하는 댓글 보셨어요?|캡처하려는데 손에 땀나서 자꾸 다른 데 눌러요'],
 public_fail:['오늘 {일정} 영상에서 지적받은 부분만 다시 보고 있어요|제 실수 여기서부터 보였어요?', '오늘 {일정} 때 제 실수 얘기하는 글에 다른 애들 이름까지 나와서요|제가 먼저 설명해도 돼요?', '오늘 {일정} 때 실수하고 웃어넘긴 게 더 티 났나 봐요|댓글에 다 그 얘기예요', '오늘 {일정} 끝나고 저한테 뭐라고 한 댓글에 답글 써 놨는데요|아직 안 보냈어요'],
 public_botch:['제 이름 검색하면 오늘 {일정} 때 실수한 얘기가 제일 먼저 떠요?', '오늘 {일정} 때문에 올라온 글은 제가 애들한테 보여 줄게요|어디까지 얘기해도 될까요', '저 오늘 {일정} 얘기 올라온 글에 반박 댓글 쓰다가요|보내기 전에 매니저님 생각나서', '형들이 오늘 {일정} 끝나고 제 이름 올라온 글 보지 말랬는데|저 이미 봤어요'],
};
const activity:Record<string,string>={pr_fan:'팬 방송',act_live:'생방송',act_showcase:'쇼케이스',act_variety:'예능',act_fansign:'팬사인회',act_prerec:'사전 녹화',field_shoot:'촬영',field_escort:'현장 이동'};

const variety:Four=[
 '오늘 예능 연습 녹화본에서 제 대답 끝나고도 계속 웃으시던데요|제가 그때 뭐 더 했어요?',
 '예능 연습 때 애들이 제 얘기에 웃어 주니까 말이 안 끊기네요|저 좀 길었죠?',
 '오늘 예능 연습에서 제일 웃겼다는 말 있잖아요|그거 질문 못 들어서 되물은 건데요',
 '저 오늘 예능 연습 때 형들 다 웃겼어요|근데 제가 먼저 웃은 부분도 보셨어요?',
];
export function resultWords(id:string,kind:string,task?:string){
 const index=order.indexOf(id);
 if(task==='train_variety'&&kind==='practice_good')return variety[index];
 const line=after[kind]?.[index], topic=activity[task??''];
 return line?.replace('{일정}',topic??'일정');
}

// Week two. A private question only exists after the corresponding group exchange.
type Aside=[Key,number,string,string,string,string,string];
type Intro=[string,string,Aside,Aside];
const secondWeek:Intro[]=[
 ['g_p1_nickname','준저 대화명 바꿨어요|승안준희에서 안준희로?|준이제 뒤에 점 없어요|도그거 누르면 뭐 나오는 줄 알고 계속 눌렀는데',
 ['준',2,'매니저님 폰에도 제 대화명 끝에 점 찍혀 있어요?|그거 있으면 저희 엄마가 만들어 주신 계정인데','없어. 너 그 계정 몇 개야?','이제 하나요! 방금 엄마 거 나갔어요','어머니도 이 방 보셔?','아뇨 저 나갈 때 엄마도 같이 나가셨어요|아 잠시만요'],
 ['승',2,'준희 대화명 끝에 찍힌 점 있잖아요|저도 누른 건 얘기 안 하려고요','넌 몇 번 눌렀는데?','두 번이요. 길게도 한 번','그거 나도 눌렀어.','…전 한 번밖에 안 눌렀는데요']],
 ['g_p1_practice_video','승오늘 연습 영상 맨 앞에 거울 닦는 분 누구예요?|태나야 잘라|승아뇨 형 그거 좀 알려 주세요|태뭘|승전 닦으면 더 더러워져요',
 ['태',2,'승재가 연습 영상 앞부분 보내 달라는데요|거긴 저 거울 닦는 것밖에 없거든요','거기만 잘라서 줘.','연습하는 덴 안 보내도 되냐니까 그건 자기도 있대요','뒤에 애들 비치나 먼저 봐 줘.','아 제가 뒤로 한 걸음씩 가면서 다 가리네요'],
 ['승',3,'태건 형이 연습 영상에서 거울 닦는 부분 잘라 내신대요|원본 있으면 저 좀 주실래요?','태건이한테 앞부분 달라고 해 봐.','했어요. 앞이라고 세 번 썼어요','거울에 누가 더 나왔어?','저요. 형 뒤에서 똑같이 닦고 있는데 제 쪽만 뿌예요']],
 ['g_playlist','도연습실에서 마지막에 나온 노래 제목 아시는 분|준저요|도제목이 뭔데|준제가 부른 건데요|도그래서 못 찾았구나',
 ['도',2,'준희가 부른 노래 제목 못 찾겠다고 한 거요|못 불러서 그렇다는 말로 들려요?','제목 찾다 말았다고 해 줘.','제목이 없대요. 제가 지어도 되냐고 물어봤어요','좋아서 찾았다고 해 봐.','보내자마자 전화 와서 마저 불러 줬어요'],
 ['준',3,'도하 형이 연습실에서 제가 부른 노래 다시 불러 달래요|제가 어느 데까지 불렀어요?','네가 멈춘 데서 도하가 따라 하던데.','아 그럼 형한테 뒤에 이어 달라고 해 볼게요','처음부터 불러 봐. 내가 들어 볼게.','형이 먼저 들으신대요 잠시만요']],
 ['g_chores','태연습실에 있는 빗자루 내일 내가 사 올게|준왜요?|태누가 마이크로 썼더라|도준희야 일단 왜요를 지워',
 ['태',3,'연습실 빗자루 새로 사려는데요|준희가 쓰던 빗자루를 자기 달래요','마이크로 쓰겠대?','아니래요. 자기가 청소하겠다고. 오늘부터요','그럼 준희한테 맡기자.','손잡이에 자기 이름부터 쓰네요'],
 ['준',4,'저 아까 연습실 빗자루 들고 노래할 때요|매니저님 혹시 찍으셨어요?','빗자루 들고 노래하는 거?','네! 아 아니 그거 지워 주세요','청소하는 거 찍어 줄까?','그거랑 아까 거랑 이어 붙이면 안 돼요?']],
 ['g_who_ate','준숙소 냉장고에 제가 넣어 둔 빵 보셨어요?|도냉장고에 이름 적혀 있는 거?|준네!|도이름 써 놨어|준형 이름인데요',
 ['도',3,'냉장고에 제 이름 쓴 빵 준희 주려고 산 건데요|이름을 잘못 쓴 건 맞는데…','준희 이름 옆에 써 줘.','나눠 먹자고 왔어요. 제가 반 받았어요','선물이라고 밑에 써 봐.','저한테 주는 선물인 줄 알았대요'],
 ['준',0,'저 도하 형 빵을 제 건 줄 알고 먹었어요|제 빵은 냉장고 안쪽에 있었는데|그럼 형 거는 어떡해요 저 한 입 먹었는데','네 빵이랑 바꾸자.','형이 둘 다 열어 보시더니 원래 반씩 먹는 거래요','도하한테 어디까지 먹었나 보여 줘.','형이 왜 껍질부터 먹냐고 하세요']],
 ['g_p1_laundry','승숙소에서 빨래 돌렸더니 흰 티 하나 줄었는데|태빨면 좀 줄어|승아뇨 세 장에서 두 장으로요|준…형 저 오늘 좀 하얗죠',
 ['승',4,'준희가 제 흰 티 입었는데 저한텐 소매 짧거든요|준희가 입으니까 딱 맞는데 줘 버릴까요?','준희한테 네 거라고는 해 줘.','지금 저한테 어디서 샀냐고 물어봐요','한번 바꿔 입어 봐.','준희 건 제 거랑 같은 건데요. 왜 제 것만 작죠'],
 ['태',4,'준희가 흰 티 사다 달라는데요|승재 거랑 똑같은 걸로 두 장이요','하나는 승재 주려고?','네. 자기가 입었던 거니까 새 걸로 주겠다고요','사이즈 둘이 같아?','같았는데 둘 다 하나 크게 사 오라네요']],
];
export function introFor(s:GameState){
 if(!campaign(s)||s.company.debutDay!=null||s.opening?.step||!Object.values(cast).every(id=>s.members.some(m=>m.id===id)))return;
 // 툴에서 옮긴 것은 표의 날 대신 옮긴 때를 본다. 한 번 보낸 것은 빼고, 같은 날이면 옮긴 것이 먼저.
 const due=secondWeek.filter((x,i)=>(when(s,'WEEK2/'+x[0],s.day-7===i)||!!movedAt('WEEK2/'+x[0])&&s.chat?.used[x[0]]===s.day)&&open(s,'WEEK2/'+x[0])&&
   (!movedAt('WEEK2/'+x[0])||(s.chat?.used[x[0]]??s.day)===s.day));
 return due.find(x=>movedAt('WEEK2/'+x[0]))??due[0];
}
export function introGroup(s:GameState,ch:ChatState,at:number){
 const intro=introFor(s);
 if(!intro||used(ch,intro[0])||busyForExtras(s)||hasDailyContact(s))return;
 const [id,lines]=intro;
 ch.used[id]=s.day;
 return thread(ch,'group',id,lines.split('|').map(x=>({at,from:role(x[0]!),text:x.slice(1)})),{source:'intro:'+id});
}
export function returnAsides(s:GameState){
 const intro=introFor(s);
 if(!intro)return [];
 return [intro[2],intro[3]].map(([key,index,text,a,ra,b,rb])=>({who:cast[key],index,text,source:'intro:'+intro[0],
   replies:[{id:'a',label:a,say:ra},{id:'b',label:b,say:rb}]}));
}

// No audience for these. The next message stays in the same private room.
type Personal=[string,Key,string,string,[string,string,string],[string,string,string]];
const privateScenes:Personal[]=[
 ['mic','준','train_solo','오늘 개인 연습 녹음 들어 보셨어요?|제가 노래 시작하기 전에 하나 둘 하는 소리 나요|저도 모르게 작게 셌나 봐요',
 ['그거 남겨 놔. 네가 어디서 들어가는지 들려.','아 그럼 셋도 할걸','다시 들으니까 셋은 발로 하고 있었어요'],
 ['그 앞부터 다시 들어 볼래?','어 잠깐만요','그거 저 아니고 문 밖에서 태건 형이 해 주신 거래요']],
 ['angle','승','train_solo','오늘 혼자 춘 영상에 제 왼쪽 어깨만 내려가 보이는데요|매니저님 계신 쪽에서도 그랬어요?',
 ['네 자리에서 한번 볼게.','거기 발밑에 선 있어요','선이 비뚤어진 거였어요|저 오늘 그 선에 맞춰서 계속 내려간 거예요'],
 ['거울 등지고 해 봤어?','잠시만요','거울 보지 말라고 하신 거요|안 보니까 혼자 웃고 있더라고요 저']],
 ['late','태','train_solo','오늘 개인 연습 끝나고 혼자 남아서 춤 한번 더 췄는데요|거울로는 제가 뭘 틀리는지 잘 안 보여요|다음엔 옆에서 좀 봐 주실 수 있어요?',
 ['내가 있어도 돼?','그 얘기 하려고 했어요','오늘 개인 연습 보러 오실 때 앉으시라고 의자 빼 놨어요|옆에 앉아 계시게요'],
 ['누구 불러 줄까?','아뇨 누구보고 오라고 하기엔 좀','문 열어 놓으니까 한 명씩 와서 보고 가네요 이게 좋네요']],
 ['again','도','train_solo','오늘 표정 연습할 때 처음 웃은 대로 다시 해 보라고 하셨잖아요|저 처음에 뭐 보고 웃었어요?',
 ['처음엔 너 나 들어오는 줄도 몰랐어.','아 그럼 한번 나가셨다가…','근데 문 닫고 가시는지 자꾸 확인하게 돼요'],
 ['그때 뭐 생각했어?','끝나면 뭐 먹지…','어제 떡볶이 생각한 데까지는 기억났어요']],
 ['solo-eye','준','train_solo','오늘 혼자 노래할 때 마지막 음 어디서 끊을지 제가 정했거든요|근데 노래 끊자마자 매니저님 보죠?',
 ['응. 그래서 나도 바로 고개 끄덕였어.','아 그거 진짜였어요?','어제 노래 연습 영상 끝에 인사까지 남겼어요 고개 끄덕이는 거 보이게'],
 ['다음엔 내가 뒤로 가 있을까?','그럼 저 뒤돌아볼걸요','저 어제 집에 가서도 거기서 딱 끊었어요 이번엔 안 보고요']],
 ['mark','승','train_solo','오늘 연습한 가사지에 숨 쉴 자리 동그라미 쳐 주셨잖아요|후렴에 두 개인데 하나는 제가 그린 건가요?',
 ['네가 표시한 데부터 보내 줘.','모양이 똑같아서요','가사지에 제가 그린 동그라미 찾았어요 뒷장까지 눌려 있어요'],
 ['겹친 데만 일단 보자.','거긴 저도 알아요','어제 가사지에 둘 다 동그라미 친 자리가 하나 더 있어요']],
 ['older','태','train_solo','오늘 개인 연습 영상 틀어 보니까 제가 춤추다 말고 자꾸 뒤를 봐요|평소엔 이쯤에서 뒤에 애들이 웃거든요',
 ['누가 제일 먼저 웃어?','그게… 제가 웃나 봐요','준희한테 물어봤더니 형 웃으면 저도 웃죠 이러네요'],
 ['끝나고 애들한테 보여 줄까?','제 거요? 뒤에만 좀 잘라 주세요','뒤에 제가 혼자 잘했다 그러는 걸 애들이 다 따라 하네요']],
 ['old','도','train_solo','오늘 발성 연습 때 예전처럼 불렀더니 바로 좋다고 하셨어요|그럼 새로 배운 발성은 어디서 써 봐요?',
 ['오늘 해 본 걸로 하나만 더 보자.','그거 제가 별로라고 했던 거죠','새 발성으로 부른 녹음 어제부터 계속 듣는데요|별로라고 한 거 취소해도 돼요?'],
 ['예전 거랑 나란히 놓고 골라 볼래?','순서 섞어도 돼요?','제가 먼저 못 맞혔어요 매니저님은요?']],
 ['pair','준','train_joint','오늘 둘이 노래 연습하다가 서로 먼저 부르라고 양보했어요|반주만 두 번 끝났어요|다음엔 누가 먼저 불러요?',
 ['네가 먼저 해. 먼저 하라는 말 말고.','아 저 또 그 말 할 뻔했어요','먼저 해 놨어요 형한테 보내기까지 했어요'],
 ['둘이 같이 시작할 신호를 만들자.','눈으로 해도 돼요?','눈 마주칠 때마다 웃어서 어깨로 바꿨어요']],
 ['pair-cut','승','train_joint','오늘 둘이 화음 맞춘 녹음에 제 목소리 빠진 줄 알았어요|둘이 끝음을 똑같이 끊으니까 구별이 안 돼요',
 ['어떻게 찾았어?','맨 끝을 좀 키워 봤어요','숨 들이마실 때 제가 먼저라서 그걸로 찾아요'],
 ['혼자 한 거랑 비교해 볼까?','제 거 먼저 보낼게요','어제 화음 넣은 녹음이 저 혼자 부른 것보다 더 저 같아요']],
 ['break','태','train_joint','오늘 둘이 안무 맞추다가 중간에 쉰 거요|제가 숨이 차서 쉬자고 했어요|저랑 맞춰 준 애가 혼날까 봐요',
 ['다음엔 네가 힘들다고 말해도 돼.','네. 그게 잘…','저 어제 힘들었다고 얘기했어요|안다고 하네요'],
 ['먼저 쉬자고 해 줘서 고맙다.','그렇게 들렸어요?','둘이 쉬는 시간까지 맞출 필요는 없는데 어제는 그게 좋았어요']],
 ['copy','도','train_joint','오늘 둘이 안무 맞출 때 제가 옆에서 고개 까딱하는 것까지 따라 했어요|원래 안무에 없는데 티 났어요?',
 ['먼저 한 사람이 누군지 모르겠던데.','그럼 그거 물어보러 갔다 올게요','둘 다 상대가 먼저 했대요|이거 매니저님만 아세요'],
 ['넌 그다음에 한 번 더 하잖아.','한 번 더요?','그거 제가 옆에 잘했나 보려고 한 거였어요']],
 ['alone','도','train_variety','오늘 예능 연습에서 제 차례에 아무 말도 못 했잖아요|집에 오니까 딱 한마디 생각났는데 지금 해 봐도 돼요?',
 ['나한테 해 봐.','아 잠깐만요 제가 지금 먼저 웃겨서','어제 예능 연습 때 생각난 농담이요 글로 쓰니까 안 웃겨서 지웠어요 직접 해 드릴게요'],
 ['아까 누구 웃기고 싶었어?','…한 분 계세요','그분이 어제 집 가면서 웃으셨대요 제 얘기였으면 좋겠다']],
];
export function personalFor(s:GameState,ch:ChatState){
 if(!campaign(s)||!talkDay(s)||busyForExtras(s)||hasDailyContact(s)||ch.threads.some(t=>t.status==='wait'&&t.tpl.startsWith(prefix)))return;
 for(const job of workToday(s).reverse()){
   if(used(ch,'source:'+job.id)||s.followups?.list.some(f=>f.sourceEventId===job.id&&(f.dm||f.tier==='must'||f.tier==='option')))continue;
   for(const row of privateScenes){
     const who=cast[row[1]];
     if(row[2]!==job.task||!job.members.includes(who)||!s.members.some(m=>m.id===who)||used(ch,'scene:'+row[0])||!open(s,'TALK/'+row[0])||
        ch.closed[who]!==undefined||ch.threads.some(t=>t.room===who&&t.status==='wait'))continue;
     return {job,row,who};
   }
 }
}
export function offerPersonal(s:GameState,ch:ChatState,at:number){
 const active=personalFor(s,ch);
 return active&&emitPersonal(s,ch,active,at);
}
function emitPersonal(s:GameState,ch:ChatState,{job,row,who}:{job:ReturnType<typeof workToday>[number];row:Personal;who:string},at:number){
 const tpl=prefix+row[0];
 ch.used[tpl]=ch.used['source:'+job.id]=ch.used['scene:day']=s.day;
 return thread(ch,who,tpl,row[3].split('|').map(text=>({at,from:who,text})),{scene:row[0],source:job.id,업무:job.title},true);
}

export function resumeScenes(s:GameState,ch:ChatState,at:number){
 for(const x of ch.sceneNext??[]){
   if(x.day!==s.day||ch.closed[x.room]!==undefined||!s.members.some(m=>m.id===x.room))continue;
   thread(ch,x.room,'scene:next',x.text.split('|').map(text=>({at,from:x.room,text})),{source:x.source});
 }
 if(ch.sceneNext)ch.sceneNext=ch.sceneNext.filter(x=>x.day>s.day);
}

export function introNote(s:GameState,ch:ChatState,t:ChatThread,stamp:(id:string)=>number){
 const note:Record<string,[Key,string]>={
   g_p1_practice_video:['승','태건 형이 연습 영상에서 저 거울 닦는 부분 잘라 주셨거든요|저 거울에 비친 형 쪽만 열심히 닦고 있어요'],
   g_chores:['태','연습실 빗자루는 제가 사 갈게요|준희가 자기가 부러뜨린 줄 아는데 그거 제가 어제부터 테이프 감아 놨어요'],
 };
 const n=note[t.tpl];
 if(!n||ch.count>=ch.quota)return;
 const who=cast[n[0]];
 if(ch.closed[who]!==undefined||ch.threads.some(x=>x.room===who&&x.status==='wait'))return;
 const at=Math.max(t.at,stamp(who));
 return thread(ch,who,'scene:note:'+t.tpl,n[1].split('|').map(text=>({at,from:who,text})),{source:t.id});
}
export function arcSource(s:GameState,id:string,key:string){
 const jobs=workToday(s).filter(j=>partOf(j,id));
 if(key==='arc_misread')return jobs.find(j=>j.task==='train_joint'||j.task==='practice_group')?.id;
 if(key==='arc_body')return jobs.find(j=>j.task.startsWith('train_')||j.task==='practice_group')?.id;
 if(key==='arc_quit')return s.followups?.list.find(f=>f.target===id&&f.day===s.day&&!f.resolved&&(f.actualGrade==='botch'||f.actualGrade==='fail'))?.sourceEventId;
 if(key==='arc_money')return jobs.find(j=>j.task==='ext_meeting')?.id;
 return;
}

// Follow-up option IDs and effects are owned by followups.json. Only the spoken response varies.
const answers:Record<string,Four>={
 'practice_good:praise':['끝에요?|아 잠깐만요|저 거기 한번 더 한거 있어요','다행이네요 ㅎㅎ 그 앞에서 제가 한 번 놓쳤거든요','마지막이요? 그때 저 매니저님 쪽 본 거 아세요?','헐 진짜요??|저 잘못 들은 줄 알았어요ㅠㅠ|이거 캡처해도 돼요?'],
 'practice_good:next':['시작하는 데 표시해 놨어요','그럼 제가 앞에 조금만 더 해 놓고 있을게요','내일도요? 저 오늘 어떻게 했는지 적어 놔야겠다','저 먼저 해 봐도 돼요? 딱 거기만'],
 'practice_fail:comfort':['네|근데 오늘 거|지우진 마세요','제가 먼저 그만하자고 할 걸 그랬죠','네|오늘은요','네 알겠습니다|저 물건만 챙기고 갈게요'],
 'practice_fail:cause':['흔들린 데요? 거기보다 조금 앞이에요','제가 시작을 빨리 해 놓고 자꾸 따라오라고 해서요','처음부터요|…아 거짓말 같죠 진짠데','저 한 번 놓치니까 뒤에 거까지 다 생각이 안 나서요'],
 'practice_fail:retry':['네. 앞부분은 혼자 해 올게요','그러면 앞에 제가 좀 일찍 와 있을게요','한 번 더요?|그럼 저 웃지 말고 다시 해 볼게요','저 이번엔 제가 먼저 해 볼게요'],
 'joint_friction:mediate':['그럼 제 얘기 끝까지 한 번만 들어 주세요','제가 먼저 얘기 꺼낼게요. 애들 앞에서는 좀 그래서…','셋이요?|그럼 저도 빼지 말고 불러 주세요','네 저도 갈게요|아 저까지 셋이구나'],
 'joint_friction:each':['둘이 다른 데 얘기할 것 같긴 해요','그럼 제 얘기를 나중에 들어 주실래요','따로요? 그럼 제가 얘기한 거 아직 말하지 마세요','저 아까 한 말부터 다시 해도 돼요?'],
 'joint_good:praise':['봤죠. 제가 안 보는 척을 좀 해서','제가 보려고 한 건 아닌데 저보다 먼저 옆에서 맞춰 주더라고요','저만 옆에 본 줄 알았는데|들켰네 둘 다','헐 진짜요??|저희 눈 마주치면 웃어서 코 봤어요ㅋㅋㅋㅋ'],
 'joint_good:next':['둘이 같이 한 데부터 따로 뽑아 둘게요','제가 까먹기 전에 바로 물어볼게요','둘 다 기억하고 있을 때 해야 되는데…','지금도 할 수 있어요 잠깐만요 옆에 있어요'],
 'public_good:praise':['맨 끝도 보셨어요?|아 마지막 인사 말고|바로 전이요','애들이 넘겨 준 데서부터 갑자기 편했어요','끝까지 보셨어요?|저 그거 여쭤보려고…','헐 저 끝에 손 막 이렇게 한 것도요???'],
 'public_good:next':['앞에 조금만 더 보고요','그럼 애들한테 어디서부터인지 먼저 얘기해 둘게요','다음에도요? 저 거기 그냥 나온 건데','다음에도 된다고 해 주신 거죠?'],
 'public_fail:review':['저 잠깐 딴 데 본 데요','애들한테 넘겨야 되는데 제가 계속하고 있던 데요','제가 괜찮다고 한 데요|거기가 제일 이상하죠','저 웃으면 안 됐죠 거기서'],
 'public_fail:cover':['그럼 제가 먼저 얘기 안 할게요','제가 애들한테 먼저 얘기해 놔도 돼요?','같이요?|저는 혼자 오라고 하실 줄 알고…','제가 먼저 미안하다고 얘기해도 돼요?'],
 'public_botch:review':['같이 보실 때 저도 옆에 있을게요','네. 애들 보기 전에 저 좀 먼저 불러 주세요','내일이요? 그럼 오늘은 안 볼게요|한 번만 더 보고…','네 저 혼자 안 볼게요'],
 'public_botch:cover':['올리진 않았어요. 써 놓기만 했어요','네. 제가 먼저 안 움직일게요','안 보냈어요|저 그거 말하려고 연락한 거예요','네! 저 보낸 거 없어요'],
 line:['네. 저도 여기까지만 볼게요','그럼 나머지는 제가 챙겨 놓을게요','…네. 나중에요','넵 저도 이제 끌게요'],
};
export function answerWords(t:ChatThread,kind:string,option:string){
 if(!t.vars.ownVoice)return;
 return answers[option==='line'?'line':kind+':'+option]?.[order.indexOf(t.room)];
}

const waiting=(ch:ChatState,room:string)=>ch.threads.some(t=>t.room===room&&t.status==='wait');
/** 옮긴 장면을 오늘 꼭 보낸다(하루 한 장면 · 몫 · 같은 일의 다른 후보는 건너뜀) */
export function talkForce(s:GameState,ev:string):Sent{
 const id=ev.slice(5),ch=s.chat;
 if(!ch)return false;
 if(used(ch,prefix+id))return 'sent';
 if(!campaign(s)||!talkDay(s)||!condOk(s,ev))return false;
 const here=(x:string)=>s.members.some(m=>m.id===x)&&ch.closed[x]===undefined;
 const now=s.day*1440+s.minute;
 const row=stories.find(x=>x[0]===id);
 if(row){
   const people=keys(row);
   const src=people.every(here)?workToday(s).find(job=>row[1].split(' ').includes(job.task)&&(teamTask(job.task)||job.members.length>=2)&&
     (!job.members.length||people.every(x=>job.members.includes(x)))&&(!row[3]||partOf(job,cast[row[3]]))):undefined;
   if(!src)return false;
   if(s.pendingScene||waiting(ch,'group')||row[3]&&waiting(ch,cast[row[3]]))return 'wait';
   emitScene(s,ch,row,src,now);
   return 'sent';
 }
 const mine=privateScenes.find(x=>x[0]===id);
 if(!mine)return false;
 const who=cast[mine[1]];
 const job=here(who)?workToday(s).find(j=>j.task===mine[2]&&j.members.includes(who)):undefined;
 if(!job)return false;
 if(s.pendingScene||waiting(ch,who))return 'wait';
 emitPersonal(s,ch,{job,row:mine,who},now);
 return 'sent';
}
/** 옮긴 둘째 주 단톡을 오늘 꼭 보낸다 */
export function introForce(s:GameState,ev:string):Sent{
 const ch=s.chat,row=secondWeek.find(x=>x[0]===ev.slice(6));
 if(!ch||!row)return false;
 if(used(ch,row[0]))return 'sent';
 if(!campaign(s)||s.company.debutDay!=null||s.opening?.step||!condOk(s,ev)||
   !Object.values(cast).every(x=>s.members.some(m=>m.id===x)&&ch.closed[x]===undefined))return false;
 if(s.pendingScene||waiting(ch,'group'))return 'wait';
 ch.used[row[0]]=s.day;
 thread(ch,'group',row[0],row[1].split('|').map(x=>({at:s.day*1440+s.minute,from:role(x[0]!),text:x.slice(1)})),{source:'intro:'+row[0]});
 return 'sent';
}
