import type {GameState} from './model';

// Only optional contacts share a daily slot. Never consume or dismiss a required choice.
export function hasDailyContact(s:GameState){
 const ch=s.chat,day=s.day;
 return s.seen?.hold===day||ch?.life?.pushDay===day||ch?.used['scene:day']===day||
   !!ch?.threads.some(t=>Math.floor(t.at/1440)===day&&
    (t.tpl.startsWith('scene:')||t.tpl.startsWith('fu:')||t.vars?.source?.startsWith('intro:')));
}
/**
 * DEC-237: 활동에서 이어지는 톡 · 짧은 장면이 나오는 날. 2주차부터, 그리고 1주차 수~일.
 * 1주차 월요일(첫 출근 밤 대본)과 화요일(승재 첫 연락 21:47)은 대본만.
 */
export const talkDay=(s:GameState)=>s.day>=7||!!s.firstWeek08?.free&&s.day>=2;

// New relationship scenes leave a quiet day after an optional backstage read.
// Existing continuations and scheduled promises retain priority.
export function restAfterBroadcast(s:GameState){
 const seen=Object.entries(s.afterBroadcast?.seen??{}).filter(([id])=>!id.includes(':')).map(([,day])=>day);
 if(!seen.length)return false;
 const week=Math.floor(s.day/7);
 const recent=(day:number)=>Math.floor(day/7)===week;
 return seen.some(d=>s.day-d<=1)||seen.some(recent)&&
   (!!s.duo?.some(e=>recent(e.day))||!!s.studio?.stories?.some(e=>recent(e.day)));
}
export function busyForExtras(s:GameState,kind:'regular'|'callback'='regular'){
 const call=s.chat?.call;
 return !!s.pendingScene||!!(call&&(call.status==='ring'||call.status==='live'||call.status==='later'))||
   s.incidents.some(i=>i.status==='open'&&(i.blocking||(i.day===s.day &&
     !(kind==='callback' && s.inbox.some(m=>m.incident===i.uid && m.channel==='mail')))))||
   s.studio?.checkIn?.day===s.day||s.studio?.stories?.some(e=>e.day===s.day)===true;
}

// Render an optional observation from the actual day's work. No state change, alert or reward.
const moments={
 practice:[
  ['거울 닦는 순서','다들 집에 간 줄 알았는데 거울 한쪽에서 수건 두 장이 마주쳤다. 둘 다 자기가 마지막인 줄 알았단다.'],
  ['연습실 불 끄기 전','스피커를 끄고 나니 운동화가 바닥에 끌리는 소리만 남았다. 누가 먼저랄 것도 없이 마지막 여덟 박자를 한 번 더 맞췄다.'],
  ['바닥의 테이프','센터 자리에 붙여 둔 테이프가 양말에 딸려 왔다. 신발장 앞에서 오늘 제일 멀리 이동한 센터를 찾았다.'],
  ['오늘의 마지막 녹음','연습 녹음 끝에 “저녁 뭐 먹지”가 겹쳐 들렸다. 오늘 제일 잘 맞은 화음이었다.'],
 ],
 solo:[
  ['연습실 예약표','개인 연습 마친 사람이 다음 사람 이름 옆에 작게 적어 놨다. “에어컨 리모컨 피아노 위에 있어요.”'],
  ['휴대폰 받침대','개인 연습 영상을 찍느라 물병 두 개 사이에 폰을 끼워 뒀다. 한 모금 마실 때마다 화면이 조금씩 기울었다.'],
  ['문밖의 박수','개인 연습이 끝나자 문밖에서 박수 소리가 났다. 물 마시러 가던 발이 언제부터 멈춰 있었는지는 아무도 말해 주지 않았다.'],
 ],
 camera:[
  ['촬영장 분실물','촬영장에서 두고 간 머리핀이 우르르 나왔다. 주인을 찾으려고 단체 사진을 확대하니 전부 같은 머리에 꽂혀 있었다.'],
  ['단체 사진 한 장','촬영 끝에 찍은 사진을 확대하니 맨 뒤 거울에 내 모습도 있었다. 양손에 가방을 들고 나도 같이 웃고 있었다.'],
  ['퇴근길의 인사','촬영이 끝나고 차 문을 닫자 다들 한꺼번에 손을 흔들었다. 창문이 너무 어두워서 결국 다시 열고 인사했다.'],
 ],
 rest:[
  ['소파 옆 쪽지','낮잠 자는 사람 옆에 “다섯 시에 깨워 주세요”가 놓여 있었다. 다섯 시에 보니 누가 여섯 시로 고쳐 놨다.'],
  ['냉장고 문','쉬는 날 냉장고에 붙은 장보기 목록이 한 줄 늘었다. “우유” 밑에 작은 글씨로 “우유 사러 갈 사람”.'],
  ['빨래 끝','건조기에서 나온 수건을 하나씩 개다 보니 다들 말이 없어졌다. 마지막 한 장은 아무도 개지 않고 무릎에 덮었다.'],
 ],
};
export function quietMoment(s:GameState){
 if(s.phase!=='night'||!talkDay(s)||s.day%7>=5||busyForExtras(s)||hasDailyContact(s))return;
 const task=s.studio?.receipts.filter(r=>r.day===s.day).at(-1)?.task;
 if(!task)return;
 const key=task==='train_solo'?'solo':/^(practice_group|train_team4|train_joint)$/.test(task)?'practice':
  /^(field_shoot|act_variety|train_variety)$/.test(task)?'camera':task==='rest_dorm'?'rest':undefined;
 if(!key)return;
 const pool=moments[key];
 const [title,text]=pool[(Math.floor(s.day/7)+s.day%7)%pool.length]!;
 return {title,text};
}

// UX1: only *new, unsolicited* stops compete. Existing obligations, browsing
// and the original effects of the job never pass through this selector.
const promptOrder=['field','production','pair','individual'] as const;
type PromptKind=typeof promptOrder[number];
export interface OptionalPrompt {kind:PromptKind; id:string; day:number}
const weekKey=(day:number)=>'ux1:prompt:'+Math.floor(day/7)+':';

export function nextPrompt(s:GameState,candidates:readonly OptionalPrompt[]){
  if(busyForExtras(s)||s.processed.some(key=>key.startsWith(weekKey(s.day))))return;
  for(const kind of promptOrder){
    const first=candidates.find(p=>p.day===s.day&&p.kind===kind&&p.id);
    if(first)return first;
  }
}

// Commit only when the choice actually resolves. Never charge for a preview
// or a cancelled assignment. One weekly key also enforces the daily limit.
export function recordPrompt(s:GameState,prompt:OptionalPrompt){
  const prefix=weekKey(s.day);
  if(prompt.day!==s.day||!prompt.id||s.processed.some(k=>k.startsWith(prefix)))return false;
  s.processed.push(prefix+prompt.day+':'+prompt.kind+':'+prompt.id);
  return true;
}
