import {appointments} from '../core/fandom-promise';
import type {GameState} from '../core/model';
import {pairKey} from '../core/model';
import {pairType, stage} from '../core/relations';
import {points} from '../core/points';
import type {Rules} from '../core/config';
import {SKILL_LABEL} from '../core/labels';
import {draft,firstJoint,issue,weekNo} from '../core/studio';
import {placeJoint} from '../core/first-week08';
import {homeLine} from '../core/common-text';

export const cast=['T01','T02','T03','T20'] as const;
type Actor=typeof cast[number];
export type Line=[Actor,string];
/** 데이터베이스에서 그 인물에게 적은 말(data/home-lines.json)이 먼저. 없으면 첫 팀의 말, 그것도 없으면 말하지 않는다 */
export function homeRemark(s:GameState,id:string,R:Rules):string|undefined{
 const rel=s.rel.mgr[id],level=rel?stage(rel,R):0;
 return homeLine(id,level)??remarks[id as Actor]?.[Math.min(level,2)];
}
type Exchange=[Actor,Actor,...[string,string][]];
// 평소 / 함께 맞출 때 / 경쟁 / 골든 듀오. 순서는 첫 화자 기준.
const pairs:Exchange[]=[
 ['T01','T02',['형, 몇 시까지 돼?','나 버스 끊기기 전까지.'],['형, 앞에 좀 잘라?','내가 넘어지는 데까지만.'],['형 거부터 볼까?','둘이 나란히 틀어 봐.'],['형, 중간에 손 바꾸자.','그럼 내가 왼쪽으로 갈게.']],
 ['T03','T01',['형, 나 눈 감았어?','잠깐. 넘겨 볼게.'],['형, 이쪽 얼굴 어때?','거기서 턱만 좀 내려 봐.'],['형도 한 장 찍어 봐.','너랑 똑같은 데 서서?'],['형, 나 돌 때 찍어 줘.','응. 네가 렌즈 볼 때.']],
 ['T20','T01',['형, 저 좀 지나갈게요.','응. 줄 밟지 마.'],['형, 반주만 좀 줄여 줘요.','지금은 네 목소리 들려?'],['형 몇 번 만에 됐어요?','너 하는 거 보고 알려 줄게.'],['형, 앞에 제가 할래요.','그럼 네 끝 음에 들어갈게.']],
 ['T03','T02',['형, 창문 좀 열까요?','응. 거기 손잡이 위로.'],['형, 제 뒤에 서 보세요.','거울로 나 보여?'],['형, 한 발로 몇 초 돼요?','시계 켜 봐.'],['형, 저 먼저 돌게요.','자리가 좀 좁지? 내가 뺄게.']],
 ['T20','T02',['형, 이거 형 거예요?','뚜껑에 점 찍어 놨는데.'],['형, 옆에서 좀 해 주세요.','천천히 갈까?'],['형, 누가 먼저 틀리나 해요.','너 방금 발 바꿨잖아.'],['형, 저 안 보고 해 볼게요.','그럼 내가 뒤로 갈게.']],
 ['T20','T03',['형, 내 물 봤어?','네가 들고 있는 건?'],['형, 나 좀 가려 줘.','신발 끈 또 풀렸어?'],['형, 이번엔 안 웃을 수 있어?','너부터 나 보면서 해 봐.'],['형, 나 여기서 숙일게.','응. 네 등 뒤로 넘어갈게.']],
];
const remarks:Record<Actor,string[]>={
 T01:['이거 연결해도 돼요?','소리도 한번 들어 보실래요?','이어폰 한쪽 빼 드릴까요?'],
 T02:['몇 시까지 쓰면 돼요?','커피 사러 가는데요.','매니저님 것도 얼음 빼요?'],
 T03:['저 오늘 몇 시에 끝나요?','여기 서면 발도 보여요?','저 방금 누구 따라 했게요?'],
 T20:['가방 여기 둬도 돼요?','저 앞에서 한번 해 볼게요.','제 옆에 앉으실래요?']
};
export function solo(s:GameState,id:Actor,R:Rules):Line{
 return [id,homeRemark(s,id,R)!];
}
export function exchange(s:GameState,index:number,R:Rules):Line[]{
 const [a,b,...versions]=pairs[index]!;
 const rel=s.rel.pairs[pairKey(a,b)];
 const type=rel&&pairType(rel,s,R);
 const [ask,reply]=versions[type==='골든 듀오'?3:type==='라이벌'?2:type==='소울메이트'?1:0]!;
 return [[a,ask],[b,reply]];
}
// 전날 기록만. 개인 선택은 당사자가 꺼내고 사적인 LINK 내용은 공유하지 않는다.
export function yesterday(s:GameState):Line[]{
 const w=s.firstWeek08;
 if(s.day===1&&!w?.day2&&w?.practiceAnswer)
   return [['T20',w.practiceAnswer==='yes'?'어제 영상 좀 같이 봐요.':'오늘은 오른발도 봐 주세요.']];
 if(s.day===2&&w?.reference)
   return [['T01',w.reference==='full'?'발끝까지 들어오게요?':'얼굴 이만하면 돼요?']];
 if(s.day===3&&w?.video)return [['T01','어제 넷이 나온 거 틀까요?']];
 // 끝난 약속만, 미루거나 취소한 경우에는 결과물을 전제하지 않는다.
 const kept=appointments(s).filter(p=>p.day===s.day-1&&p.result==='keep').at(-1);
 if(kept?.code==='photo')return [['T02','어제 같이 찍은 사진 주세요.']];
 if(kept?.code==='timer')return [['T20','어제 승재 형 나온 거 주세요.']];
 if(kept?.code==='duet')return [['T01','어제 그 두 줄, 또 들으실래요?']];
 const last=s.studio?.receipts.filter(r=>r.day===s.day-1).at(-1);
 if(last?.task==='train_solo'&&last.approach==='vocal'&&last.members.includes('T20'))
   return [['T20','어제 부른 데부터 할까요?']];
 if(last?.task==='practice_group'||last?.task==='train_team4')
   return [['T02','어제 섰던 대로 서자.'],['T20','형, 그럼 저 뒤예요?']];
 return [];
}
export function conversation(s:GameState,R:Rules,intro=yesterday(s)):Line[]{
 const lines=[...intro];
 const order:Actor[]=['T03','T01','T20','T02'];
 // 이미 관계가 생긴 두 사람을 먼저 보여 주고, 같은 유형 안에서는 요일마다 순서를 바꾼다.
 const priority=(i:number)=>{
   const [a,b]=pairs[i]!;
   const rel=s.rel.pairs[pairKey(a,b)];
   return rel&&pairType(rel,s,R)!=='비즈니스'?1:0;
 };
 const sequence=pairs.map((_,i)=>(i+s.day)%pairs.length).sort((a,b)=>priority(b)-priority(a));
 for(let i=0;i<pairs.length;i++){
   if(i<order.length)lines.push(solo(s,order[(s.day+i)%order.length]!,R));
   lines.push(...exchange(s,sequence[i]!,R));
 }
 return lines;
}
export function readiness(s:GameState,R:Rules){
 const w=s.studio?.week===weekNo(s)?s.studio:undefined;
 const mean=(values:number[])=>values.reduce((a,b)=>a+b,0)/Math.max(1,values.length);
 const rows=(['vocal','dance','rap'] as const).map(k=>{
   const v=mean(s.members.map(m=>m.skills[k]));
   const base=mean(s.members.map(m=>w?.baseline?.[m.id]?.[k]??m.skills[k]));
   return {label:SKILL_LABEL[k],value:String(points(v,R)),percent:v,gain:points(v,R)-points(base,R)};
 });
 const days=new Set(w?.receipts.filter(r=>['practice_group','train_team4'].includes(r.task)).map(r=>r.day));
 return [...rows,{label:'합동 연습',value:days.size+'일',percent:days.size/7*100,gain:0}];
}
export function firstPlan(s:GameState,R:Rules){
 if(!s.firstWeek08||s.day!==0||s.phase!=='morning')return;
 const joint=firstJoint(s,R)?.job;
 if(!joint)return;
 const w=draft(s,R);
 if(w.jobs.length>1||w.jobs.some(j=>j.card!==joint.card))return;
 const next=placeJoint(s,placeJoint(s,w,joint,'am'),joint,'pm');
 if(next.jobs.length===2&&!issue(s,next,R))return next;
}
