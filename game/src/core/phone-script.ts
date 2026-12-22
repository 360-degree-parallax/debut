import type {GameState} from './model';
import type {ChatCall} from './chat-model';
import type {CallDef, Reply} from './chat';

// A caller's opening, two answers and the message left if nobody picks up.
type Take = [string[],string,string,string];
type Cast = Record<'T01'|'T02'|'T03'|'T20',Take>;
type Scene = {cast:Cast; ask:[string,string]; next?:[string,string]};
const scenes:Record<string,Scene>={
 call_good_news:{
  ask:['뭐 하다 들었는데?','누구한테 제일 먼저 얘기했어?'],
  cast:{
   T01:[['매니저님. 오늘 거 몇 번째 거 받으셨어요?','아니, 선생님이 저 잘했다고 하셔서요.','두 번째면 좋겠는데.','그건 제가 고른 거라.'],'처음으로 제가 한 걸로 그냥 갔거든요.','아직요. 몇 번째 건지 모르잖아요.','영상 두 개 중에 몇 번째 거 받으셨어요?'],
   T02:[['오늘 애들 칭찬 많이 들었어요.','다들 가고 저 신발 신는데 따로 부르시더라고요.','누구 데려오면 되냐고 했더니…','너요, 하시던데요.'],'저요? 애들 뒤에서 같이 했죠. 보이셨나 봐요.','지금 하고 있어요. 애들 있는 데선 좀 그래서.','애들 다 잘했다고 하셨어요. 저도요.'],
   T03:[['오늘처럼만 하래요.','제가 맨날 듣고 싶었던 말이거든요?','근데 매니저님.','저 오늘 어떻게 했죠?'],'끝나고 인사하다가요. 설마 그거였나.','네. 저 오늘 보셨잖아요. 같이 좀 기억해 보게요.','오늘처럼만 하라는데 혹시 오늘 거 찍어 두셨어요?'],
   T20:[['매니저님 저 오늘 처음으로… 아 잠깐만요.','형 지금 얘기하면 어떡해요! 제가 할 건데.','…형한테 톡 왔어요?','저 칭찬받은 거요.'],'어디서부터 다시 할까요 했더니 그냥 두래요. 지금 거 쓰자고요!','아뇨 형이 옆에서 들었어요. 저보다 더 좋아해요.','형이 뭐 보내도 잠깐만 읽지 마세요 제가 얘기할래요']
  }
 },
 call_cant_sleep:{
  ask:['아침에 내가 먼저 톡할까?','알람 소리 한번 들려줘 봐.'],
  cast:{
   T01:[['매니저님 폰도 무음 해 놓으면 알람 울려요?','네. 해 봤어요.','세 번이요.','근데 그건 제가 깨어 있을 때잖아요.'],'첫 알람 울리고 조금만 있다가요. 한 번은 혼자 일어나 보게요.','…들리죠? 이게 안 들릴 리가 없는데.','무음이어도 울리네요. 안 주무시면 아침에 톡 하나만요.'],
   T02:[['내일 애들 깨우는 건 제가 할게요.','아뇨. 그건 늘 하던 거고요.','제가 마지막으로 일어나는 꿈을 꿔서…','그 뒤로 잠이 좀 안 오네요.'],'저만요? 아… 그럼 부탁드려도 될까요.','아, 이거 애들도 다 아는데. 벌써 한 명 일어났어요.','아침에 저한테만 먼저 전화 한 번 부탁드려도 될까요?'],
   T03:[['잠이 안 오면 눈만 감고 있으라고 하셨잖아요.','저 지금 눈 감고 있거든요.','…여보세요?','아. 제가 소리를 줄였네요. 내일 알람 줄인다는 게.'],'깨워 주시는 거예요? 그럼 저 이제 진짜 눈 감을게요.','잠깐만요. 이거 내일… 아, 오늘이네.','알람 맞추다 잠이 다 깨서요. 매니저님은 주무세요.'],
   T20:[['아 저 안 잤어요!','…제가 걸었구나.','내일 늦으면 안 되니까 알람 세 개 해 놨는데요.','첫 번째 거 울리려면 얼마나 남았나 자꾸 봐요.'],'네! 제가 읽었다고 그냥 가시면 안 돼요. 저 읽고도 자요.','이거요? …아 형 죄송해요! 아니 지금 일어나시는 거 아니에요.','아침에 제가 톡 읽고 답 안 하면 한 번만 더 불러 주세요'],
  },
 },
 call_after_fight:{
  ask:['둘이 얘기할 자리 잡아 줄까?','지금은 네가 먼저 말 걸어 봐.'],
  cast:{
   T01:[['{상대}한테 제가 아까 알아서 하면 되겠다고 했거든요.','그 다음부터 진짜 저한테 아무것도 안 물어봐요.','…네. 제가 그렇게 말하긴 했는데.'],'둘이만요. 매니저님까지 계시면 제가 또 잘한 척할 것 같아요.','아까부터 썼다 지웠다 하고 있어요. 그냥 가서 말할게요.','{상대}한테 제가 말을 좀… 아직 같이 계세요?'],
   T02:[['{상대} 지금 매니저님이랑 있어요?','제가 먼저 가라고 했는데요.','가면서 저한테 수고하셨습니다, 그러고 가더라고요.','…아까 제가 목소리가 좀 컸죠.'],'네. 제가 먼저 가 있을게요. 이번엔 끝까지 좀 들어야죠.','그러려고 나왔는데… 저기 있네요. 안 갔네.','{상대} 아직 회사에 있으면 제가 내려간다고 전해 주세요.'],
   T03:[['저 {상대} 흉내 냈잖아요.','다들 웃어서 한 번 더 했는데.','…다들 아니었어요.'],'제가 먼저 얘기할게요. 저 웃으면서 들어가면 좀 잡아 주세요.','네. 아까 미안하다고 했는데 그것도 흉내인 줄 알아서… 다시 할게요.','{상대} 아까 안 웃었죠. 저만 이제 알았나 봐요.'],
   T20:[['{상대}이 저한테 해 보라고 하셨거든요.','그래서 저도 형한테 한번 해 보시라고…','아니 그게 진짜 궁금해서요.','제가 말한 대로 해 보니까 좀 그렇네요.'],'네. 형한테 제가 부른다고 해 주세요. …아 제가 부를게요.','지금요? …형. 아까 제가요… 아 전화부터 끊을게요.','{상대}이랑 말하다가 제가 좀… 형 아직 거기 계세요?'],
  },
  next:['어제 {상대}하고 얘기했어요. 둘 다 먼저 와서 기다렸어요.','어제 {상대}한테 먼저 말 걸었어요. 얘기하다 보니까 제 얘기만 또 했더라고요.'],
 },
 call_night_talk:{
  ask:['들어갈 때까지 같이 걸을까?','지금 뭐 들려?'],
  cast:{
   T01:[['저 지금 숙소 앞인데요.','불 몇 개 켜졌나 세고 있어요.','하나 남았거든요.','…저거 제 방이네요.'],'그럼 저 한 바퀴만 더요. 길 건너서 보면 또 다르거든요.','현관 열리는 소리요. …저 찾으러 나왔나 봐요.','숙소 앞에서 전화했어요. 지금은 들어왔어요.'],
   T02:[['애들 다 들어왔어요.','네, 문 잠갔죠.','…잠깐만요. 안에서 잠갔네.','저 아직 밖인데.'],'네. 편의점까지만요. 저도 뭐 하나 사서 가게요.','비밀번호요. 누가 저 들어오라고 안에서 계속 눌러 봐요.','애들 다 들어왔어요. 저도 곧 들어갈게요.'],
   T03:[['제가 들어가면 무슨 일 있냐고 물어볼 것 같아서요.','아무 일 없다고 해 봤는데…','어때요?','…방금 한 거요. 아무 일 없다고.'],'네. 저 말 좀 안 해도 되죠?','누가 웃어요. …저도 조금 웃기네요.','숙소 앞이에요. 전화할 데가 여기밖에 생각이 안 나서요.'],
   T20:[['저 숙소 다 왔어요.','네. 근데 잠깐 여기 앉았다가요.','저 지금 들어가면 형들이 왜 그러냐고…','…아 형 아니에요. 저 통화하는데요.'],'잠깐만요. 형이 신발 신고 나온대요. 셋이 가도 돼요?','형이 옆에 앉았어요. …아뇨. 아무 말도 안 해요.','형이 마중 나왔어요. 같이 들어가요 지금'],
  }
 },
 call_homesick:{
  ask:['집에서 뭐래?','다시 걸어 볼까?'],
  cast:{
   T01:[['집에서 제 방 사진을 보냈는데요.','책상이 없어요.','아니, 치워도 된다고 제가 그랬어요.','…버리기 전에 한 번은 더 물어볼 줄 알았죠.'],'어디 뒀냐니까 작은방이래요. …남의 방 다 됐네.','잠깐만요. 사진 한 장 더 왔어요. 책상 밑에 제 이름 그대로 있네요.','집 사진 왔는데 어디가 바뀐 건지 한참 봤어요.'],
   T02:[['집에서 뭐 보내 준대서 됐다고 했어요.','애들까지 먹이려면 양이 좀…','몇 명이냐고도 안 물어보더라고요.','벌써 다 알던데요.'],'네 명 거 보냈다고요. 저 못 먹는 건 따로 써 놨대요.','네. 이번엔 제가 뭐 먹고 싶은지 먼저 얘기 좀 하려고요.','집에서 택배 오면 제가 받을게요. 이름은 제 건데 다 같이 먹는 거예요.'],
   T03:[['엄마가 제 목소리 들으려고 TV를 틀어 놓는대요.','제가 전화하면 볼륨을 줄이시는데…','저도 모르게 조용히 하라고 했어요.','…TV에 나오는 저한테요.'],'둘이 말투가 다르대요. 어느 쪽이 더 좋냐고는 못 물어봤어요.','네. 지금쯤 저 다 나왔을 거예요.','오늘 엄마랑 통화하는데 제 목소리가 두 번 들려서요.'],
   T20:[['집에 전화했는데 동생이 안 받길래요.','아 저한테 다시 걸었어요. 근데…','목소리가 저랑 똑같아졌어요.','언제 저렇게 컸지.'],'엄마가 전화 받자마자 너 지금 집 아니냐고요. 저한테요!','네! 아 근데 이번엔 제가 먼저 형이라고 해야겠어요.','동생 목소리 한번 들려드리고 싶었어요 진짜 저랑 똑같아요'],
  }
 },
};

// Omit the other person's name only in legacy saves where the pair is gone.
const fallback:Record<string,string>={
 call_night_talk:'숙소 앞이에요. 잠깐 목소리 듣고 싶어서요.',
 call_cant_sleep:'내일 일정 때문에 잠이 안 와서요. 아침에 연락드릴게요.',
 call_good_news:'오늘 선생님한테 칭찬받았어요. 제일 먼저 알려 드리려고요.',
 call_after_fight:'{상대}한테 제가 말을 좀 세게 했어요. 잠깐 통화될 때 알려 주세요.',
 call_homesick:'집에 전화하고 나니까 좀 이상해서요. 다음에 얘기해요.',
 call_fan_worry:'숙소 앞에 모르는 사람이 계속 있어요. 지금 전화 부탁드려요.',
 call_urgent:'연습실 화장실이에요. 숨이 잘 안 쉬어져요. 바로 전화 주세요.',
};
const order=['T02','T01','T03','T20'];
export function callPartner(s:GameState,c:ChatCall){
 const other=s.members.find(m=>m.id===c.other);
 if(!other)return '그 친구';
 const senior=order.includes(other.id)&&order.indexOf(other.id)<order.indexOf(c.member);
 if(!order.includes(other.id)||!order.includes(c.member))return other.name;
 return other.name.slice(1)+(senior?' 형':'');
}
export function phoneScript(c:ChatCall,base:CallDef):CallDef{
 if(c.script==='call_after_fight'&&!order.includes(c.member)){
   return {...base,missed:fallback[c.script]!,choices:[base.choices[0]!,
     {label:'네가 먼저 얘기해 볼래?',say:'네. 제가 먼저 가 볼게요.',skill:'mind',rel:{c:1},eff:{me:1}}]};
 }
 if(c.script==='call_urgent'||c.script==='call_fan_worry'){
   const urgent=c.script==='call_urgent';
   const start:Record<string,string>=urgent?{
     T01:'연습실 화장실이요. 들어와서 오른쪽 두 번째 칸.',
     T02:'연습실 화장실에 있어요. 제가 문은 열어 놨어요.',
     T03:'아까 저 숨찬 거요. 아직… 연습실 화장실이에요.',
     T20:'매니저님 저 좀… 저 연습실 화장실인데요.',
   }:{
     T01:'숙소 앞이요. 아까 나갈 때도 저 자리에 있었거든요.',
     T02:'애들은 아직 안 왔죠? 숙소 앞에 모르는 사람이 서 있어서요.',
     T03:'기다리면 된대요. 누구 기다리시냐니까 그냥… 저희 숙소 앞에서요.',
     T20:'형이 먼저 들어가라고 했는데요. 저희 숙소 앞에 누가 자꾸…',
   };
   const first=start[c.member];
   const lines=first?[first,...(urgent?['숨이 잘 안 쉬어져요.','…매니저님?']:['처음 보는 사람이에요.','저 지금 어디로 갈까요?'])]:base.lines;
   const choices=urgent?base.choices.map((r,i)=>({...r,eff:i===0?r.eff:{me:2},rel:{r:2},tone:'warm' as const})):[
     {label:'일단 사람 있는 데로 가. 연결해 둘게.',say:'네. 근처에 편의점 보여요.',rel:{r:2}},
     {label:'지금 경비실에 연락할게. 어디 있어?',say:'큰길 쪽이에요. 여기서 기다릴게요.',rel:{r:2}},
   ];
   return {...base,lines,choices,missed:fallback[c.script]!};
 }
 const scene=scenes[c.script];
 const take=scene?.cast[c.member as keyof Cast];
 if(!take||!scene)return {...base,missed:fallback[c.script]??base.missed};
 const [lines,a,b,missed]=take;
 const prompts:Record<string,[string,string]>={
   T01:['그거 네가 직접 고른 거야?','애들한테도 말했어?'],
   T02:['너 어디 있었는데?','너 칭찬받은 건 누구한테 얘기했어?'],
   T03:['언제 그런 말씀을 하셨어?','이거 나한테만 물어보는 거야?'],
   T20:['선생님이 뭐라고 하셨는데?','형한테도 얘기했어?'],
 };
 const labels=c.script==='call_good_news'?prompts[c.member]!:scene.ask;
 const choices:Reply[]=base.choices.map((r,i)=>({...r,label:labels[i]!,say:i===0?a:b}));
 if(c.script==='call_after_fight'){
   choices[0]={...choices[0]!,skill:'mediate',rel:{r:2}};
   choices[1]={label:labels[1],say:b,skill:'mind',rel:{c:1},eff:{me:1}};
 }
 if(c.script==='call_good_news'){
   choices[1]={label:labels[1],say:b,rel:{c:2},eff:{mo:1}};
 }
 if(c.script==='call_cant_sleep')choices[1]={label:labels[1],say:b,rel:{c:1}};
 if(c.script==='call_night_talk'&&c.cursor===1){
   choices.push({id:'listen',label:'응. 나 듣고 있어.',rel:{c:1},skill:'mind',say:{
     T01:'…그럼 잠깐만요. 저 불 하나만 꺼지면 들어갈게요.',
     T02:'저 실은 아직 밖이에요. 잠깐만 이러고 있어도 돼요?',
     T03:'…네. 저 방금 그 말 좀 듣고 싶었어요.',
     T20:'…형이 옆에 와서 앉았어요. 같이 있어도 돼요?',
   }[c.member]!});
 }
 return {...base,lines,choices,missed};
}
export function callNext(c:ChatCall,i:number){
 if(c.script==='call_cant_sleep'&&i===0&&order.includes(c.member)){
   const morning:Record<string,string>={
     T01:'네. 제가 조금 빨랐어요.',
     T02:'저 일어났어요. …근데 애들이 저 깨우러 다 와 있네요.',
     T03:'먼저 톡하신다고 하셔서요. 제가 먼저 하면 안 될 것 같아서 기다렸어요.',
     T20:'네! 잠깐만요 저 세수하고 다시 보낼게요. 진짜로 일어났어요',
   };
   return ['일어났어?',morning[c.member]!];
 }
 if(c.script==='call_after_fight'&&c.other){
   const next=scenes[c.script]!.next!;
   return [null,i===0?next[0]:next[1]] as const;
 }
}
export function phoneReady(s:GameState,member:string,id:string){
 if(id==='call_urgent')return true;
 if(s.chat?.threads.some(t=>t.kind==='call'&&t.tpl===id&&s.day-Math.floor(t.at/1440)<(t.room===member?14:4)))return false;
 if(id==='call_good_news')return !!s.studio?.receipts.some(r=>r.day===s.day&&
   (r.grade==='great'||r.grade==='success')&&/^(train_|practice_)/.test(r.task)&&(r.task==='practice_group'||r.members.includes(member)));
 if(id==='call_cant_sleep'){
   const d=s.day%7+1;
   return d<7&&[s.studio?.calendar[d],s.studio?.afternoons?.[d]].some(j=>j&&!j.task.startsWith('rest')&&(j.task==='practice_group'||j.members.includes(member)));
 }
 return true;
}
